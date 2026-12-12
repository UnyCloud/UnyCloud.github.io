/* p04 调试接口、符号与 SVD：符号查询与 SVD 计算器。
   所有符号、地址和寄存器都是假想项目 Q-Demo 的教学数据；不访问文件、不联网、不接触硬件。 */
(function () {
  'use strict';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function hex(n, w) {
    var s = Math.max(0, n >>> 0).toString(16).toUpperCase();
    w = w || 8;
    while (s.length < w) s = '0' + s;
    return w === 8 ? '0x' + s.slice(0, 4) + '_' + s.slice(4) : '0x' + s;
  }
  function parseNum(t) {
    t = String(t == null ? '' : t).replace(/[_,\s]/g, '');
    if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t, 16);
    if (/^\d+$/.test(t)) return parseInt(t, 10);
    return NaN;
  }

  /* ---------- 符号表（假想） ---------- */
  var SYMS = {
    CM0: [
      { n: 'Reset_Handler', a: 0x10000101, s: 0x40, t: 'F' },
      { n: 'main', a: 0x10000141, s: 0x60, t: 'F' },
      { n: 'Default_Handler', a: 0x100001A1, s: 0x08, t: 'F' },
      { n: 'sys_init', a: 0x100001B1, s: 0x80, t: 'F' },
      { n: 'ipc_send', a: 0x10000231, s: 0x70, t: 'F' },
      { n: 'g_mode', a: 0x08000800, s: 4, t: 'O' },
      { n: 'g_timeout_us', a: 0x08000804, s: 4, t: 'O' },
      { n: 'g_counter', a: 0x08000810, s: 4, t: 'O' },
      { n: 'g_last', a: 0x08000814, s: 4, t: 'O' },
      { n: 'g_rx_buf', a: 0x08000840, s: 0x40, t: 'O' },
      { n: 'g_ipc_flag', a: 0x08000A50, s: 4, t: 'O' },
      { n: 'g_shared_flag', a: 0x0806E000, s: 4, t: 'O' }
    ],
    CM4: [
      { n: 'Reset_Handler', a: 0x10018101, s: 0x40, t: 'F' },
      { n: 'main', a: 0x10018241, s: 0x90, t: 'F' },
      { n: 'app_task', a: 0x10018301, s: 0x120, t: 'F' },
      { n: 'g_tick', a: 0x08008000, s: 4, t: 'O' },
      { n: 'g_frame_cnt', a: 0x08008004, s: 4, t: 'O' },
      { n: 'g_cfg', a: 0x08008010, s: 0x20, t: 'O' },
      { n: 'g_shared_flag', a: 0x0806E000, s: 4, t: 'O' }
    ]
  };
  var CORE_NAME = { CM0: 'CM0+', CM4: 'CM4' };
  var REGIONS = [
    { k: 'rom', s: 0x00000000, e: 0x00008000, d: 'ROM（原厂引导代码）' },
    { k: 'rsv', s: 0x08000000, e: 0x08000800, d: 'SRAM 前 2 KB（原厂保留）' },
    { k: 'CM0f', s: 0x10000000, e: 0x10018000, d: 'CM0+ 的 Flash 区间', core: 'CM0' },
    { k: 'CM0r', s: 0x08000800, e: 0x08005000, d: 'CM0+ 的 SRAM 区间', core: 'CM0' },
    { k: 'CM4f', s: 0x10018000, e: 0x10098000, d: 'CM4 的 Flash 区间', core: 'CM4' },
    { k: 'CM4r', s: 0x08008000, e: 0x08048000, d: 'CM4 的 SRAM 区间', core: 'CM4' },
    { k: 'shr', s: 0x0806E000, e: 0x0806E800, d: '两核共享区' },
    { k: 'per', s: 0x40000000, e: 0x60000000, d: '外设寄存器区间' }
  ];
  function regionOf(a) {
    for (var i = 0; i < REGIONS.length; i++) if (a >= REGIONS[i].s && a < REGIONS[i].e) return REGIONS[i];
    return null;
  }
  function inTable(core, a) {
    var t = SYMS[core];
    for (var i = 0; i < t.length; i++) {
      var s = t[i], st = s.t === 'F' ? (s.a & ~1) >>> 0 : s.a;
      if (a >= st && a < st + s.s) return { sym: s, off: a - st, start: st };
    }
    return null;
  }

  function lookupSymbol(core, input, width) {
    var out = [];
    function add(l, m) { out.push({ lvl: l, msg: m }); }
    var a = parseNum(input);
    if (isNaN(a) || a < 0 || a > 0xFFFFFFFF) { add('err', '地址无法解析：' + input); return out; }
    var other = core === 'CM0' ? 'CM4' : 'CM0';
    var r = regionOf(a);
    var isFlash = r && (r.k === 'CM0f' || r.k === 'CM4f');
    var q = a;
    if (isFlash && (a & 1)) {
      q = (a & ~1) >>> 0;
      add('info', '最低位为 1 是 Thumb 标志，不是地址的一部分；按字节地址 ' + hex(q) + ' 查找');
    }
    r = regionOf(q);
    add('info', '地址 ' + hex(q) + (r ? ' 位于：' + r.d : ' 不在已知区间内'));
    var hit = inTable(core, q);
    if (hit) {
      add('ok', '在 ' + CORE_NAME[core] + ' 符号文件中：' + hit.sym.n + '（' + (hit.sym.t === 'F' ? '函数' : '数据') + '，起点 ' + hex(hit.start) + '，大小 ' + hit.sym.s + ' 字节）+ 偏移 0x' + hit.off.toString(16).toUpperCase());
    } else if (r && (r.k === 'CM0f' || r.k === 'CM0r' || r.k === 'CM4f' || r.k === 'CM4r')) {
      if (r.core === core) {
        add('warn', '落在 ' + CORE_NAME[core] + ' 自己的映像区间内，但没有任何符号覆盖它（可能是填充、匿名数据，或这份符号文件与板上内容不是同一构建）');
      } else {
        add('err', '这个地址属于 ' + CORE_NAME[r.core] + ' 的映像区间，而你加载的是 ' + CORE_NAME[core] + ' 符号文件，所以解析不出名字。应换成 ' + CORE_NAME[r.core] + ' 的符号文件，并检查连接的访问端口');
        var h2 = inTable(other, q);
        if (h2) add('ok', '在 ' + CORE_NAME[other] + ' 符号文件中：' + h2.sym.n + '（起点 ' + hex(h2.start) + '）+ 偏移 0x' + h2.off.toString(16).toUpperCase());
        else add('warn', '换成 ' + CORE_NAME[other] + ' 符号文件后也没有符号覆盖它');
      }
    } else if (r && r.k === 'shr') {
      add('warn', '共享区：两颗核的符号表里都可能有这个对象，要核对两边对它的类型和大小声明是否一致');
      var h3 = inTable(other, q);
      if (h3) add('info', '另一颗核（' + CORE_NAME[other] + '）也把它命名为 ' + h3.sym.n + '，大小 ' + h3.sym.s + ' 字节');
    } else if (r && r.k === 'rsv') {
      add('err', '这是 SRAM 前 2 KB 原厂保留区，项目符号不应该出现在这里');
    } else if (r && r.k === 'rom') {
      add('info', 'ROM 区没有项目符号；这里是原厂引导代码');
    } else if (r && r.k === 'per') {
      add('info', '符号表不描述外设寄存器，请改用下面的 SVD 计算器（并注意外设寄存器只能 32 位访问）');
    } else {
      add('warn', '不在 Q-Demo 已知的任何区间内，无法解析');
    }
    if (r && r.k === 'per' && width && Number(width) !== 32) {
      add('err', '你选的访问宽度是 ' + width + ' 位：这颗芯片的外设寄存器（MMIO）只能用 32 位访问，其他宽度可能读到错的值或引发总线错误；请改用 32 位访问再自己取字节');
    }
    return out;
  }

  /* ---------- SVD（假想） ---------- */
  var TMR_REGS = {
    CTRL: { off: 0x00, size: 32, acc: 'read-write', fields: [
      { n: 'EN', lo: 0, w: 1 },
      { n: 'MODE', lo: 1, w: 2, en: { 0: 'ONESHOT（单次）', 1: 'CONT（连续）', 2: 'PWM', 3: '（保留）' } },
      { n: 'PRESC', lo: 8, w: 4 }] },
    INTR: { off: 0x08, size: 32, acc: 'read-write', rw1c: true, fields: [{ n: 'OVF', lo: 0, w: 1 }, { n: 'CMP', lo: 1, w: 1 }] },
    CNT: { off: 0x0C, size: 32, acc: 'read-only', fields: [] },
    'CH.CFG': { off: 0x100, step: 0x40, dim: 4, sub: 0x00, size: 32, acc: 'read-write', fields: [] },
    'CH.PERIOD': { off: 0x100, step: 0x40, dim: 4, sub: 0x04, size: 32, acc: 'read-write', fields: [] }
  };
  var PERIPHS = {
    TMR: { base: 0x40100000, regs: TMR_REGS, note: '' },
    TMR1: { base: 0x40101000, regs: TMR_REGS, note: '派生自 TMR（derivedFrom），结构相同，只是基址不同' },
    UARTX: { base: 0x40110000, note: '', regs: {
      DATA: { off: 0x00, size: 8, acc: 'read-write', fields: [], dataReg: true },
      STAT: { off: 0x04, size: 32, acc: 'read-only', fields: [{ n: 'TXE', lo: 0, w: 1 }, { n: 'RXNE', lo: 1, w: 1 }] } } }
  };
  function bits(v, lo, w) { return Math.floor(v / Math.pow(2, lo)) % Math.pow(2, w); }

  function svdCalc(perId, regId, ch, valStr) {
    var out = [];
    function add(l, m) { out.push({ lvl: l, msg: m }); }
    var p = PERIPHS[perId];
    if (!p || !p.regs[regId]) { add('err', '没有这个外设或寄存器'); return out; }
    var r = p.regs[regId], addr = p.base, formula = hex(p.base);
    if (r.dim) {
      var c = Number(ch);
      if (isNaN(c) || c < 0 || c >= r.dim) { add('err', '簇序号应在 0 到 ' + (r.dim - 1) + ' 之间'); return out; }
      addr = p.base + r.off + c * r.step + r.sub;
      formula += ' + ' + hex(r.off, 4) + ' + ' + c + ' × ' + hex(r.step, 4) + ' + ' + hex(r.sub, 4);
    } else {
      addr = p.base + r.off; formula += ' + ' + hex(r.off, 4);
    }
    add('ok', '地址 = ' + formula + ' = ' + hex(addr));
    if (p.note) add('info', p.note);
    add('info', 'SVD 声明：位宽 ' + r.size + '，访问类型 ' + r.acc + (r.rw1c ? '（写 1 清零）' : ''));
    if (r.size < 32) add('err', 'SVD 声明位宽为 ' + r.size + '，但这颗芯片的外设寄存器只能 32 位访问：请用 32 位读取 ' + hex(addr) + '，再自己取低 ' + r.size + ' 位');
    if (r.dataReg) add('warn', '这是数据寄存器，读一次可能取走一个数据（读副作用）；先查 D2 对该寄存器的描述，不要放进自动刷新的窗口');
    if (r.rw1c) add('warn', '写 1 清零类寄存器：不要用“读—改—写”去改它，否则会误清其他标志');
    if (r.acc === 'read-only') add('info', '只读寄存器，写入无效或不允许');
    var v = parseNum(valStr);
    if (valStr && String(valStr).trim() !== '') {
      if (isNaN(v) || v < 0 || v > 0xFFFFFFFF) { add('err', '寄存器值无法解析：' + valStr); }
      else if (r.fields.length) {
        var cov = 0;
        r.fields.forEach(function (f) {
          var fv = bits(v, f.lo, f.w);
          cov += (Math.pow(2, f.w) - 1) * Math.pow(2, f.lo);
          add('info', '  ' + f.n + ' [' + (f.w > 1 ? (f.lo + f.w - 1) + ':' + f.lo : f.lo) + '] = ' + fv + (f.en && f.en[fv] !== undefined ? ' → ' + f.en[fv] : ''));
        });
        var rest = ((v >>> 0) & (~cov >>> 0)) >>> 0; /* 未被位域覆盖的位 */
        if (rest) add('warn', '值 ' + hex(v) + ' 在 SVD 没有描述的位上有 1：' + hex(rest) + '（保留位或 SVD 不完整，对照 D2）');
      } else {
        add('info', '这个寄存器在 SVD 片段里没有描述位域，值为 ' + hex(v));
      }
    }
    return out;
  }

  function render(items) {
    var h = '';
    items.forEach(function (it) {
      var mark = it.lvl === 'ok' ? '<span class="ok">✓</span> ' : (it.lvl === 'err' ? '<span class="bad">✗</span> ' : (it.lvl === 'warn' ? '! ' : '  '));
      h += mark + esc(it.msg) + '\n';
    });
    return h;
  }

  /* ---------- 练习预设 ---------- */
  var EXERCISES = [
    { name: '（不载入）' },
    { name: '练习 1：CM4 的 PC 用了 CM0+ 符号文件', sym: { core: 'CM0', addr: '0x1001_8268', width: '32' } },
    { name: '练习 2（a）：TMR1 的 CH3.CFG 地址', svd: { per: 'TMR1', reg: 'CH.CFG', ch: '3', val: '' } },
    { name: '练习 2（b）：TMR.CTRL = 0x0000_0502', svd: { per: 'TMR', reg: 'CTRL', ch: '0', val: '0x00000502' } },
    { name: '练习 3：UARTX.DATA 的访问宽度', svd: { per: 'UARTX', reg: 'DATA', ch: '0', val: '' } },
    { name: '练习 4：复位入口 0x1001_8181 对 CM4 符号表', sym: { core: 'CM4', addr: '0x1001_8181', width: '32' } }
  ];

  function fillSel(sel, opts) {
    sel.innerHTML = '';
    opts.forEach(function (o) { var e = document.createElement('option'); e.value = o.v; e.textContent = o.t; sel.appendChild(e); });
  }
  function init() {
    var core = document.getElementById('p4-core');
    if (!core) return;
    var addr = document.getElementById('p4-addr'), width = document.getElementById('p4-width');
    var symOut = document.getElementById('p4-symout');
    var per = document.getElementById('p4-per'), reg = document.getElementById('p4-reg'), ch = document.getElementById('p4-ch');
    var val = document.getElementById('p4-val'), svdOut = document.getElementById('p4-svdout');
    var ex = document.getElementById('p4-ex');
    fillSel(per, Object.keys(PERIPHS).map(function (k) { return { v: k, t: k }; }));
    fillSel(ch, [0, 1, 2, 3].map(function (i) { return { v: String(i), t: 'CH' + i }; }));
    function fillRegs() {
      var p = PERIPHS[per.value];
      fillSel(reg, Object.keys(p.regs).map(function (k) { return { v: k, t: k }; }));
      syncCh();
    }
    function syncCh() {
      var r = PERIPHS[per.value].regs[reg.value];
      ch.disabled = !(r && r.dim);
    }
    function runSym() { symOut.innerHTML = render(lookupSymbol(core.value, addr.value, width.value)); }
    function runSvd() { svdOut.innerHTML = render(svdCalc(per.value, reg.value, ch.value, val.value)); }
    fillSel(ex, EXERCISES.map(function (e, i) { return { v: String(i), t: e.name }; }));
    per.addEventListener('change', fillRegs);
    reg.addEventListener('change', syncCh);
    document.getElementById('p4-find').addEventListener('click', runSym);
    document.getElementById('p4-calc').addEventListener('click', runSvd);
    ex.addEventListener('change', function () {
      var e = EXERCISES[+ex.value];
      if (e.sym) { core.value = e.sym.core; addr.value = e.sym.addr; width.value = e.sym.width; runSym(); }
      if (e.svd) { per.value = e.svd.per; fillRegs(); reg.value = e.svd.reg; syncCh(); ch.value = e.svd.ch; val.value = e.svd.val; runSvd(); }
    });
    fillRegs();
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { lookupSymbol: lookupSymbol, svdCalc: svdCalc, render: render, EXERCISES: EXERCISES };
  }
})();
