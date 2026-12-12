/* p03 存储和镜像基础：布局核对器与 HEX 解码器。
   纯教学用，所有数字都是假想值；不访问文件、不联网、不接触任何硬件。 */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function hex(n, w) {
    var s = Math.max(0, n).toString(16).toUpperCase();
    w = w || 8;
    while (s.length < w) s = '0' + s;
    if (w === 8) return '0x' + s.slice(0, 4) + '_' + s.slice(4);
    return '0x' + s;
  }
  function parseNum(tok) {
    if (tok === undefined || tok === null) return NaN;
    var t = String(tok).replace(/[_,]/g, '').trim();
    var m;
    if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t, 16);
    if (/^\d+$/.test(t)) return parseInt(t, 10);
    m = /^(\d+)\s*k(b)?$/i.exec(t);
    if (m) return parseInt(m[1], 10) * 1024;
    return NaN;
  }
  function lines(text) {
    return String(text || '').split(/\r?\n/).map(function (l) {
      return l.replace(/#.*$/, '').trim();
    }).filter(function (l) { return l.length > 0; });
  }

  /* ---------- 布局核对 ---------- */
  function parseRegions(text) {
    var out = [], errs = [];
    lines(text).forEach(function (l, i) {
      var f = l.split(/\s+/);
      var start = parseNum(f[1]), len = parseNum(f[2]);
      var kind = (f[3] || '').toLowerCase();
      if (f.length < 4 || isNaN(start) || isNaN(len) || len <= 0 || ['nv', 'ram', 'rsv'].indexOf(kind) < 0) {
        errs.push('存储区第 ' + (i + 1) + ' 行无法解析：' + l);
        return;
      }
      out.push({ name: f[0], start: start, len: len, end: start + len, kind: kind });
    });
    return { list: out, errs: errs };
  }
  function parseSegs(text) {
    var out = [], errs = [];
    lines(text).forEach(function (l, i) {
      var f = l.split(/\s+/);
      var vma = parseNum(f[1]), size = parseNum(f[3]), align = parseNum(f[4]);
      var lmaTok = f[2], lma;
      if (lmaTok === '=') lma = '=';
      else if (lmaTok === '-') lma = '-';
      else lma = parseNum(lmaTok);
      if (f.length < 5 || isNaN(vma) || isNaN(size) || isNaN(align) || (typeof lma === 'number' && isNaN(lma))) {
        errs.push('段表第 ' + (i + 1) + ' 行无法解析：' + l);
        return;
      }
      out.push({ name: f[0], vma: vma, vend: vma + size, lma: lma, size: size, align: align });
    });
    return { list: out, errs: errs };
  }
  function overlap(a0, a1, b0, b1) {
    var s = Math.max(a0, b0), e = Math.min(a1, b1);
    return e > s ? e - s : 0;
  }
  function isPow2(n) { return n > 0 && (n & (n - 1)) === 0; }

  function checkLayout(regionText, segText, core) {
    var items = [];
    function add(lvl, msg) { items.push({ lvl: lvl, msg: msg }); }
    var pr = parseRegions(regionText), ps = parseSegs(segText);
    pr.errs.concat(ps.errs).forEach(function (e) { add('err', e); });
    var R = pr.list, S = ps.list.filter(function (s) { return s.size > 0; });
    ps.list.forEach(function (s) { if (s.size <= 0) add('warn', s.name + ' 的大小为 0，已跳过'); });
    if (!R.length || !S.length) {
      add('err', '需要至少一个存储区和一个段');
      return { items: items, summary: summarize(items), image: null };
    }
    var rsv = R.filter(function (r) { return r.kind === 'rsv'; });
    function holder(a, b) {
      for (var i = 0; i < R.length; i++) {
        if (R[i].kind !== 'rsv' && R[i].start <= a && b <= R[i].end) return R[i];
      }
      return null;
    }

    /* 1 运行区间落在存储区内，且不碰保留区 */
    S.forEach(function (s) {
      var h = holder(s.vma, s.vend);
      var touched = rsv.filter(function (r) { return overlap(s.vma, s.vend, r.start, r.end) > 0; });
      if (touched.length) {
        add('err', s.name + ' 的运行区间 [' + hex(s.vma) + ', ' + hex(s.vend) + ') 碰到保留区 ' + touched[0].name + '，不能使用');
      } else if (!h) {
        add('err', s.name + ' 的运行区间 [' + hex(s.vma) + ', ' + hex(s.vend) + ') 没有完整落入任何存储区（越界或跨区）');
      } else {
        add('ok', s.name + ' 运行于 ' + h.name + '（' + (h.kind === 'nv' ? '非易失' : 'RAM') + '）');
      }
      s._h = h;
    });

    /* 2 运行区间两两不重叠 */
    for (var i = 0; i < S.length; i++) {
      for (var j = i + 1; j < S.length; j++) {
        var o = overlap(S[i].vma, S[i].vend, S[j].vma, S[j].vend);
        if (o > 0) add('err', '运行区间重叠：' + S[i].name + ' 与 ' + S[j].name + ' 交叠 ' + o + ' 字节（' + hex(Math.max(S[i].vma, S[j].vma)) + ' 起）');
      }
    }

    /* 3 装载区间 */
    var loads = [];
    S.forEach(function (s) {
      var ld = null, inplace = false;
      if (s.lma === '-') {
        if (s._h && s._h.kind === 'nv') add('err', s.name + ' 运行在非易失存储里却没有装载内容');
        return;
      }
      if (s.lma === '=') { ld = s.vma; inplace = true; } else { ld = s.lma; }
      var lh = holder(ld, ld + s.size);
      if (!lh) add('err', s.name + ' 的装载区间 [' + hex(ld) + ', ' + hex(ld + s.size) + ') 没有完整落入任何存储区');
      else if (lh.kind !== 'nv') add('err', s.name + ' 的装载区间落在 ' + lh.name + '（RAM），初值没有存放在非易失存储里');
      else add('ok', s.name + ' 的装载内容存放于 ' + lh.name);
      if (!inplace && s._h && s._h.kind === 'nv') add('warn', s.name + ' 运行在非易失存储，又给了不同的装载地址，请确认是否真的要搬迁');
      loads.push({ seg: s, start: ld, end: ld + s.size, inplace: inplace });
    });
    for (var a = 0; a < loads.length; a++) {
      for (var b = a + 1; b < loads.length; b++) {
        if (loads[a].inplace && loads[b].inplace) continue; /* 已在第 2 项报告 */
        var o2 = overlap(loads[a].start, loads[a].end, loads[b].start, loads[b].end);
        if (o2 > 0) add('err', '装载区间重叠：' + loads[a].seg.name + ' 与 ' + loads[b].seg.name + ' 交叠 ' + o2 + ' 字节（' + hex(Math.max(loads[a].start, loads[b].start)) + ' 起），初值会被覆盖');
      }
    }

    /* 4 对齐 */
    S.forEach(function (s) {
      if (!isPow2(s.align)) { add('warn', s.name + ' 的对齐值 ' + s.align + ' 不是 2 的幂'); return; }
      if (s.vma % s.align !== 0) add('err', s.name + ' 的运行地址 ' + hex(s.vma) + ' 不满足 ' + s.align + ' 字节对齐');
      if (typeof s.lma === 'number' && s.lma % s.align !== 0) add('err', s.name + ' 的装载地址 ' + hex(s.lma) + ' 不满足 ' + s.align + ' 字节对齐');
      if (typeof s.lma === 'number' && s.size % 4 !== 0) add('warn', s.name + ' 的大小 ' + s.size + ' 不是 4 的倍数，按字拷贝时会漏掉尾部');
    });

    /* 5 向量表 */
    var req = core === 'CM4' ? 1024 : 256;
    var minLoad = loads.length ? Math.min.apply(null, loads.map(function (l) { return l.start; })) : null;
    var foundVec = false;
    S.forEach(function (s) {
      if (!/isr|vect|vtbl|vtable|ivt/i.test(s.name)) return;
      foundVec = true;
      if (s.vma % req !== 0) add('err', '向量表 ' + s.name + ' 起点 ' + hex(s.vma) + ' 不满足 ' + (core === 'CM4' ? 'CM4' : 'CM0+') + ' 要求的 ' + req + ' 字节对齐');
      else add('ok', '向量表 ' + s.name + ' 满足 ' + req + ' 字节对齐');
      if (s.align < req) add('warn', '向量表段声明的对齐 ' + s.align + ' 小于要求的 ' + req);
      var l0 = loads.filter(function (l) { return l.seg === s; })[0];
      if (l0 && minLoad !== null && l0.start !== minLoad) add('warn', '向量表不在镜像最低地址处（镜像从 ' + hex(minLoad) + ' 开始）');
    });
    if (!foundVec) add('warn', '没有找到名称含 isr / vect / vtable 的段，未检查向量表对齐');

    /* 6 栈 */
    var foundStack = false;
    S.forEach(function (s) {
      if (!/stack/i.test(s.name)) return;
      foundStack = true;
      if (s.vend % 8 !== 0) add('err', '栈顶 ' + hex(s.vend) + ' 不是 8 字节对齐');
      else if (s._h) add('ok', '栈顶 ' + hex(s.vend) + ' 8 字节对齐，并在 ' + s._h.name + ' 之内');
      else add('warn', '栈顶 ' + hex(s.vend) + ' 虽然 8 字节对齐，但栈区间已越出存储区（见上）');
    });
    if (!foundStack) add('warn', '没有找到名称含 stack 的段，未检查栈顶');

    /* 7 镜像统计 */
    var image = null;
    var nvLoads = loads.filter(function (l) { var h = holder(l.start, l.end); return h && h.kind === 'nv'; })
      .sort(function (x, y) { return x.start - y.start; });
    if (nvLoads.length) {
      var lo = nvLoads[0].start, hi = 0, covered = 0, gaps = [], cur = null;
      nvLoads.forEach(function (l) {
        if (l.end > hi) hi = l.end;
        if (!cur) { cur = { s: l.start, e: l.end }; return; }
        if (l.start <= cur.e) { if (l.end > cur.e) cur.e = l.end; }
        else { covered += cur.e - cur.s; gaps.push({ s: cur.e, e: l.start }); cur = { s: l.start, e: l.end }; }
      });
      covered += cur.e - cur.s;
      var page = 512, p0 = Math.floor(lo / page), p1 = Math.ceil(hi / page);
      image = { lo: lo, hi: hi, span: hi - lo, covered: covered, gaps: gaps, pages: p1 - p0, padded: (p1 - p0) * page };
    }
    return { items: items, summary: summarize(items), image: image, intervals: S, loads: loads };
  }
  function summarize(items) {
    var e = 0, w = 0, k = 0;
    items.forEach(function (it) { if (it.lvl === 'err') e++; else if (it.lvl === 'warn') w++; else k++; });
    return { err: e, warn: w, ok: k };
  }
  function renderLayout(res) {
    var h = '<strong>结果：' + res.summary.err + ' 个错误，' + res.summary.warn + ' 个警告，' + res.summary.ok + ' 项通过。</strong>\n';
    res.items.forEach(function (it) {
      var mark = it.lvl === 'ok' ? '<span class="ok">✓</span>' : (it.lvl === 'err' ? '<span class="bad">✗</span>' : '!');
      h += mark + ' ' + esc(it.msg) + '\n';
    });
    if (res.image) {
      var im = res.image;
      h += '\n镜像统计（有装载内容、落在非易失存储里的段）：\n';
      h += '  起点 ' + hex(im.lo) + '，终点 ' + hex(im.hi) + '（不含），跨度 ' + im.span + ' 字节（' + hex(im.span, 4) + '）\n';
      h += '  有内容的字节 ' + im.covered + '，空洞 ' + (im.span - im.covered) + ' 字节' + (im.gaps.length ? '：' + im.gaps.map(function (g) { return '[' + hex(g.s) + ', ' + hex(g.e) + ')'; }).join('，') : '') + '\n';
      h += '  按 512 B 编程页对齐后需要 ' + im.pages + ' 页，共 ' + im.padded + ' 字节\n';
      h += '  （空洞是否被填充、填成什么，取决于导出工具，要另行确认）';
    }
    return h;
  }

  var REGIONS_OK = [
    'FLASH_M0  0x1000_0000 0x1_8000  nv',
    'FLASH_M4  0x1001_8000 0x8_0000  nv',
    'RSV_SRAM  0x0800_0000 0x800     rsv   # 前 2 KB 原厂保留',
    'SRAM_M0   0x0800_0800 0x4800    ram',
    'SRAM_M4   0x0800_8000 0x4_0000  ram',
    'SHARED    0x0806_E000 0x800     ram'
  ].join('\n');
  var SEGS_OK = [
    '.isr_table 0x1000_0000 =           0xC0   256',
    '.text      0x1000_0100 =           0x4C20 4',
    '.rodata    0x1000_4D20 =           0x380  4',
    '.data      0x0800_0800 0x1000_50A0 0x40   8',
    '.bss       0x0800_0840 -           0x210  8',
    '.noinit    0x0800_0A50 -           0x20   8',
    '.stack     0x0800_4000 -           0x1000 8'
  ];
  function segsWith(mod) {
    return SEGS_OK.map(function (l) {
      var name = l.split(/\s+/)[0];
      return mod[name] !== undefined ? mod[name] : l;
    }).concat(mod.__add || []).join('\n');
  }
  var PRESETS = [
    { name: '0 正确的 Q-Demo 布局', regions: REGIONS_OK, segs: SEGS_OK.join('\n') },
    { name: '1 测试缓冲与 .data 重叠', regions: REGIONS_OK, segs: segsWith({ __add: ['.testbuf   0x0800_0808 -           0x10   4'] }) },
    { name: '2 .data 装载区与 .rodata 重叠', regions: REGIONS_OK, segs: segsWith({ '.data': '.data      0x0800_0800 0x1000_5080 0x40   8' }) },
    { name: '3 向量表没有按 256 字节对齐', regions: REGIONS_OK, segs: segsWith({ '.isr_table': '.isr_table 0x1000_0040 =           0xC0   256' }) },
    { name: '4 栈越出 SRAM 区域', regions: REGIONS_OK, segs: segsWith({ '.stack': '.stack     0x0800_4800 -           0x1000 8' }) },
    { name: '5 .data 放进了 SRAM 保留区', regions: REGIONS_OK, segs: segsWith({ '.data': '.data      0x0800_0400 0x1000_50A0 0x40   8' }) }
  ];

  /* ---------- HEX 解码 ---------- */
  function decodeHex(text) {
    var out = [], warns = [], ranges = [];
    var base = 0, hasExt = false, eof = false, startAddr = null, n = 0;
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var l = raw.trim();
      if (!l) return;
      n++;
      var rec = { n: n, raw: l, ok: true, msg: '' };
      if (l[0] !== ':' || !/^:([0-9a-fA-F]{2})+$/.test(l)) { rec.ok = false; rec.msg = '不是合法的记录（必须以冒号开头，后面是成对的十六进制数）'; out.push(rec); return; }
      var b = [];
      for (var i = 1; i < l.length; i += 2) b.push(parseInt(l.substr(i, 2), 16));
      var len = b[0];
      if (b.length !== len + 5) { rec.ok = false; rec.msg = '长度字段是 ' + len + '，但记录实际有 ' + (b.length - 5) + ' 个数据字节'; out.push(rec); return; }
      var sum = 0; b.forEach(function (x) { sum = (sum + x) & 255; });
      rec.addr = (b[1] << 8) | b[2]; rec.type = b[3]; rec.data = b.slice(4, 4 + len); rec.chk = b[4 + len];
      if (sum !== 0) {
        var want = 0; for (var k = 0; k < b.length - 1; k++) want = (want + b[k]) & 255; want = (-want) & 255;
        rec.ok = false;
        rec.msg = '校验错误：应为 ' + (want < 16 ? '0' : '') + want.toString(16).toUpperCase() + '，实为 ' + (rec.chk < 16 ? '0' : '') + rec.chk.toString(16).toUpperCase();
        out.push(rec); return;
      }
      var d = rec.data;
      if (rec.type === 0) {
        if (!hasExt) rec.warn = '之前没有扩展地址记录，只能得到低 16 位地址';
        rec.abs = base + rec.addr; rec.msg = '数据 ' + hex(rec.abs) + '–' + hex(rec.abs + len - 1) + '（' + len + ' B）';
        if (len >= 4) rec.msg += '，首字（小端）' + hex((d[0] | (d[1] << 8) | (d[2] << 16) | (d[3] << 24)) >>> 0);
        ranges.push({ s: rec.abs, e: rec.abs + len, d: d });
      } else if (rec.type === 1) { eof = true; rec.msg = '文件结束'; }
      else if (rec.type === 2 && len === 2) { base = ((d[0] << 8) | d[1]) * 16; hasExt = true; rec.msg = '扩展段地址，基址 ' + hex(base); }
      else if (rec.type === 4 && len === 2) { base = ((d[0] << 8) | d[1]) * 65536; hasExt = true; rec.msg = '扩展线性地址，基址 ' + hex(base) + '（高 16 位按大端书写）'; }
      else if (rec.type === 5 && len === 4) { startAddr = ((d[0] << 24) | (d[1] << 16) | (d[2] << 8) | d[3]) >>> 0; rec.msg = '起始线性地址 ' + hex(startAddr) + '（四字节按大端书写）'; }
      else { rec.msg = '类型 ' + rec.type + '（本工具不展开）'; }
      out.push(rec);
    });
    if (!eof) warns.push({ lvl: 'warn', msg: '没有结束记录（类型 01）' });
    out.forEach(function (r) { if (r.warn) warns.push({ lvl: 'warn', msg: '第 ' + r.n + ' 行：' + r.warn }); });
    /* 合并区间 */
    var sorted = ranges.slice().sort(function (x, y) { return x.s - y.s; });
    var merged = [], overlapN = 0;
    sorted.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r.s < last.e) overlapN++;
      if (last && r.s <= last.e) { if (r.e > last.e) last.e = r.e; }
      else merged.push({ s: r.s, e: r.e });
    });
    if (overlapN) warns.push({ lvl: 'err', msg: '有 ' + overlapN + ' 处数据记录的地址区间互相覆盖' });
    var total = ranges.reduce(function (a, r) { return a + (r.e - r.s); }, 0);
    /* 窗口检查 */
    merged.forEach(function (r) {
      var inCode = r.s >= 0x10000000 && r.e <= 0x10410000;
      var inWork = r.s >= 0x14000000 && r.e <= 0x14020000;
      if (!inCode && !inWork) warns.push({ lvl: 'warn', msg: '区间 [' + hex(r.s) + ', ' + hex(r.e) + ') 不在 Code Flash（0x1000_0000 起 4160 KB）或 Work Flash（0x1400_0000 起 128 KB）窗口内；若这是给 Flash 的镜像，目标地址就不对' });
    });
    /* 头两个字与起始地址 */
    var head = null;
    if (sorted.length) {
      var first = sorted[0];
      if (first.d.length >= 8) {
        var w0 = (first.d[0] | (first.d[1] << 8) | (first.d[2] << 16) | (first.d[3] << 24)) >>> 0;
        var w1 = (first.d[4] | (first.d[5] << 8) | (first.d[6] << 16) | (first.d[7] << 24)) >>> 0;
        head = { at: first.s, w0: w0, w1: w1 };
        if (startAddr !== null && ((w1 & ~1) >>> 0) !== ((startAddr & ~1) >>> 0)) {
          warns.push({ lvl: 'err', msg: '起始地址记录 ' + hex(startAddr) + ' 与最低地址处第二个字 ' + hex(w1) + ' 不一致（最低位的 Thumb 标志不同是正常的）' });
        }
      }
    }
    return { recs: out, warns: warns, merged: merged, total: total, head: head, startAddr: startAddr };
  }
  function renderHex(res) {
    var bad = res.recs.filter(function (r) { return !r.ok; }).length;
    var errs = res.warns.filter(function (w) { return w.lvl === 'err'; }).length + bad;
    var h = '<strong>' + res.recs.length + ' 条记录，' + bad + ' 条无效，' + (res.warns.length) + ' 条提示。</strong>\n';
    res.recs.forEach(function (r) {
      h += (r.ok ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>') + ' 行 ' + r.n + '：' + esc(r.msg) + '\n';
    });
    if (res.merged.length) {
      h += '\n数据区间（合并后）：' + res.merged.map(function (r) { return '[' + hex(r.s) + ', ' + hex(r.e) + ')'; }).join('，') + '；共 ' + res.total + ' 字节\n';
    }
    if (res.head) h += '最低地址 ' + hex(res.head.at) + ' 处头两个字（若这是向量表）：栈顶 ' + hex(res.head.w0) + '，复位入口 ' + hex(res.head.w1) + '\n';
    res.warns.forEach(function (w) { h += (w.lvl === 'err' ? '<span class="bad">✗</span>' : '!') + ' ' + esc(w.msg) + '\n'; });
    if (!errs && !res.warns.length) h += '<span class="ok">没有发现问题。</span>';
    return h;
  }
  var HEX_OK = [
    ':020000041000EA',
    ':0800000000500008010100108E',
    ':1050A0000100000050C300000000000000000000EC',
    ':1050B00064000000FFFFFFFF000000000000000090',
    ':1050C00000000000000000000000000000000000E0',
    ':1050D00000000000000000000000000000000000D0',
    ':0400000510000101E5',
    ':00000001FF'
  ];
  function hexWith(i, v) { var c = HEX_OK.slice(); c[i] = v; return c.join('\n'); }
  var HEX_PRESETS = [
    { name: '0 正常', text: HEX_OK.join('\n') },
    { name: '1 一行校验错误', text: hexWith(2, ':1050A0000100000050C300000000000000000000ED') },
    { name: '2 缺少扩展地址记录', text: HEX_OK.filter(function (_, i) { return i !== 0; }).join('\n') },
    { name: '3 起始地址与向量表不一致', text: hexWith(6, ':0400000510000221C4') },
    { name: '4 高 16 位写成 0x0800', text: hexWith(0, ':020000040800F2') }
  ];

  /* ---------- 页面绑定 ---------- */
  function fill(sel, list) {
    sel.innerHTML = '';
    list.forEach(function (p, i) {
      var o = document.createElement('option'); o.value = String(i); o.textContent = p.name; sel.appendChild(o);
    });
  }
  function init() {
    var presetSel = document.getElementById('p3-preset');
    if (presetSel) {
      var regs = document.getElementById('p3-regions'), segs = document.getElementById('p3-segs');
      var core = document.getElementById('p3-core'), out = document.getElementById('p3-out');
      fill(presetSel, PRESETS);
      var load = function () { var p = PRESETS[+presetSel.value]; regs.value = p.regions; segs.value = p.segs; out.innerHTML = '已载入预设，点“核对”。'; };
      var run = function () { out.innerHTML = renderLayout(checkLayout(regs.value, segs.value, core.value)); };
      presetSel.addEventListener('change', load);
      document.getElementById('p3-run').addEventListener('click', run);
      core.addEventListener('change', run);
      load();
    }
    var hexSel = document.getElementById('p3-hexpreset');
    if (hexSel) {
      var ta = document.getElementById('p3-hex'), ho = document.getElementById('p3-hexout');
      fill(hexSel, HEX_PRESETS);
      var hload = function () { ta.value = HEX_PRESETS[+hexSel.value].text; ho.innerHTML = '已载入预设，点“解码”。'; };
      hexSel.addEventListener('change', hload);
      document.getElementById('p3-hexrun').addEventListener('click', function () { ho.innerHTML = renderHex(decodeHex(ta.value)); });
      hload();
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseNum: parseNum, checkLayout: checkLayout, decodeHex: decodeHex, PRESETS: PRESETS, HEX_PRESETS: HEX_PRESETS, renderLayout: renderLayout, renderHex: renderHex };
  }
})();
