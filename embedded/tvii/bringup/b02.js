/* b02 双核内存划分与 IPC 冲突检查器：纸面模型，只做规则判断，不访问任何硬件。 */
(function () {
  'use strict';
  var FLASH_LO = 0x10000000, FLASH_HI = 0x10410000;   /* Code Flash 4160 KB（D1 第 21–22 页） */
  var SRAM_LO = 0x08000000, SRAM_HI = 0x08080000;     /* SRAM 512 KB */
  var SRAM_USER_LO = 0x08000800;                       /* 前 2 KB 保留 */
  var SRAM_USER_HI = 0x0807E800;                       /* 末 6 KB 留空（D3 第 255 页） */

  var ROWS = [
    { id: 'CM0P_IMG', label: 'CM0+ 镜像（Flash）', kind: 'flash', owner: 'CM0+' },
    { id: 'CM4_IMG', label: 'CM4 镜像（Flash）', kind: 'flash', owner: 'CM4' },
    { id: 'CM0P_RAM', label: 'CM0+ 私有 SRAM', kind: 'ram', owner: 'CM0+' },
    { id: 'SHARED', label: '共享区 SRAM', kind: 'ram', owner: 'shared' },
    { id: 'CM4_RAM', label: 'CM4 私有 SRAM', kind: 'ram', owner: 'CM4' }
  ];

  var BASE = {
    regions: {
      CM0P_IMG: ['0x10000000', '0x20000', '—'],
      CM4_IMG: ['0x10020000', '0x100000', '—'],
      CM0P_RAM: ['0x08000800', '0x7000', 'CM0+'],
      SHARED: ['0x08007800', '0x800', 'CM0+'],
      CM4_RAM: ['0x08008000', '0x76800', 'CM4']
    },
    vtor: '0x10020000', sp: '0x0807E800', ch: '4', sreq: '3', srsp: '4', irq0: '3', irq4: '5'
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var PRESETS = { ok: clone(BASE) };
  PRESETS.overlap = clone(BASE); PRESETS.overlap.regions.CM4_RAM = ['0x08007C00', '0x76C00', 'CM4'];
  PRESETS.align = clone(BASE); PRESETS.align.regions.CM0P_IMG = ['0x10000000', '0x1F200', '—']; PRESETS.align.regions.CM4_IMG = ['0x1001F200', '0x100000', '—']; PRESETS.align.vtor = '0x1001F200';
  PRESETS.ipc = clone(BASE); PRESETS.ipc.ch = '1'; PRESETS.ipc.sreq = '0'; PRESETS.ipc.srsp = '0'; PRESETS.ipc.irq0 = '1';
  PRESETS.edge = clone(BASE); PRESETS.edge.regions.CM4_RAM = ['0x08008000', '0x78000', 'CM4']; PRESETS.edge.sp = '0x08080000';

  function $(id) { return document.getElementById(id); }
  function hex(n) { var s = (n >>> 0).toString(16).toUpperCase(); while (s.length < 8) s = '0' + s; return '0x' + s.slice(0, 4) + '_' + s.slice(4); }
  function parse(v) {
    var s = String(v).trim().replace(/_/g, '');
    if (!/^(0x[0-9a-f]+|\d+)$/i.test(s)) return NaN;
    return Number(s) >>> 0;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function buildTable() {
    var tb = $('b02-regions').tBodies[0];
    tb.innerHTML = '';
    ROWS.forEach(function (r) {
      var tr = document.createElement('tr');
      var initCell = r.kind === 'flash' ? '<td>—（不需初始化）</td>' :
        '<td><select id="b02-i-' + r.id + '" aria-label="' + r.label + ' 初始化者"><option>CM0+</option><option>CM4</option><option>两核都初始化</option><option>无</option></select></td>';
      tr.innerHTML = '<th scope="row">' + r.label + '</th>' +
        '<td><input id="b02-s-' + r.id + '" size="11" aria-label="' + r.label + ' 起点"></td>' +
        '<td><input id="b02-l-' + r.id + '" size="9" aria-label="' + r.label + ' 长度"></td>' + initCell;
      tb.appendChild(tr);
    });
  }

  function load(name) {
    var p = PRESETS[name] || PRESETS.ok;
    ROWS.forEach(function (r) {
      var v = p.regions[r.id];
      $('b02-s-' + r.id).value = v[0];
      $('b02-l-' + r.id).value = v[1];
      if (r.kind === 'ram') $('b02-i-' + r.id).value = v[2];
    });
    ['vtor', 'sp', 'ch', 'sreq', 'srsp', 'irq0', 'irq4'].forEach(function (k) { $('b02-' + k).value = p[k]; });
    $('b02-out').textContent = '已载入“' + $('b02-preset').options[$('b02-preset').selectedIndex].text + '”。点“检查”。';
  }

  function check() {
    var errs = [], warns = [], info = [];
    var reg = {};
    ROWS.forEach(function (r) {
      var s = parse($('b02-s-' + r.id).value), l = parse($('b02-l-' + r.id).value);
      var init = r.kind === 'ram' ? $('b02-i-' + r.id).value : '—';
      reg[r.id] = { r: r, s: s, l: l, e: s + l, init: init };
      if (isNaN(s) || isNaN(l) || l === 0) { errs.push(r.label + '：起点或长度不是有效数字。'); return; }
      if (r.kind === 'flash') {
        if (s < FLASH_LO || s + l > FLASH_HI) errs.push(r.label + '：' + hex(s) + '–' + hex(s + l - 1) + ' 超出 Code Flash（0x1000_0000–0x1040_FFFF）。');
      } else {
        if (s < SRAM_LO || s + l > SRAM_HI) errs.push(r.label + '：超出 SRAM（0x0800_0000–0x0807_FFFF）。');
        else {
          if (s < SRAM_USER_LO) errs.push(r.label + '：起点 ' + hex(s) + ' 落在 SRAM 前 2 KB 保留区。');
          if (s + l > SRAM_USER_HI) errs.push(r.label + '：止于 ' + hex(s + l - 1) + '，进入 SRAM 末 6 KB（0x0807_E800 起），原厂固件可能改写。');
        }
      }
    });
    if (errs.length === 0) {
      var ids = Object.keys(reg);
      for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) {
        var a = reg[ids[i]], b = reg[ids[j]];
        if (a.r.kind !== b.r.kind) continue;
        if (a.s < b.e && b.s < a.e) {
          var lo = Math.max(a.s, b.s), hi = Math.min(a.e, b.e) - 1;
          errs.push(a.r.label + ' 与 ' + b.r.label + ' 重叠：' + hex(lo) + '–' + hex(hi) + '（' + (hi - lo + 1) + ' 字节）。链接器不会报这个错。');
        }
      }
    }
    var c0 = reg.CM0P_IMG, c4 = reg.CM4_IMG;
    if (!isNaN(c0.s) && c0.s !== FLASH_LO) warns.push('CM0+ 镜像不在 0x1000_0000：只有 TOC2 另行指定入口时才可行（s01）。');
    if (!isNaN(c0.s) && (c0.s & 0xFF)) errs.push('CM0+ 向量表（镜像起点）不满足 256 B 对齐（D2 第 729 页）。');
    var vtor = parse($('b02-vtor').value);
    if (isNaN(vtor)) errs.push('CM4 向量表地址不是有效数字。');
    else {
      if (vtor & 0x3FF) errs.push('CM4 向量表 ' + hex(vtor) + ' 不是 1024 B 对齐：硬件只保存位 31:10，实际生效 ' + hex(vtor & 0xFFFFFC00) + '，CM4 会取到错误的 SP 和 PC。');
      if (!isNaN(c4.s) && vtor !== c4.s) warns.push('CM4 向量表不在 CM4 镜像起点（' + hex(c4.s) + '）：确认两份链接脚本和 CM0+ 启动代码用的是同一个常量。');
      if (!isNaN(c4.s) && (vtor < c4.s || vtor >= c4.e)) errs.push('CM4 向量表不在 CM4 镜像区内。');
    }
    var sp = parse($('b02-sp').value), r4 = reg.CM4_RAM;
    if (isNaN(sp)) errs.push('CM4 初始 SP 不是有效数字。');
    else {
      if (sp & 7) errs.push('CM4 初始 SP ' + hex(sp) + ' 不是 8 字节对齐。');
      if (!(sp > r4.s && sp <= r4.e)) errs.push('CM4 初始 SP ' + hex(sp) + ' 不在 CM4 私有 SRAM（' + hex(r4.s) + '–' + hex(r4.e) + '）的栈顶范围内。');
      if (sp > SRAM_USER_HI) errs.push('CM4 栈顶高于 0x0807_E800：栈的开头就落进末 6 KB。');
    }
    var sh = reg.SHARED;
    if (sh.init === '两核都初始化') errs.push('共享区被两个核初始化：后启动的核会擦掉先启动的核写入的头部和就绪标志。');
    else if (sh.init === '无') errs.push('共享区没有初始化者：上电后头部是随机值，魔数检查失去意义。');
    else if (sh.init === 'CM4') warns.push('共享区由 CM4 初始化：CM0+ 在放行 CM4 之前不能使用共享区，且 CM4 必须在 CM0+ 读之前完成。本篇推荐由 CM0+ 初始化。');
    if (reg.CM0P_RAM.init !== 'CM0+') errs.push('CM0+ 私有区应只由 CM0+ 初始化（当前：' + reg.CM0P_RAM.init + '）。');
    if (r4.init !== 'CM4') errs.push('CM4 私有区应只由 CM4 初始化（当前：' + r4.init + '）。');
    if (!isNaN(sh.s) && (sh.s < 0x08000000 || sh.e > 0x08008000)) info.push('共享区不在首个 32 KB 块内：若 DeepSleep 时关闭了其他 SRAM 宏，共享状态会丢失（D1 第 21 页注释）。');

    function int(id) { var v = $('b02-' + id).value.trim(); return /^\d+$/.test(v) ? Number(v) : NaN; }
    var ch = int('ch'), sq = int('sreq'), sr = int('srsp'), i0 = int('irq0'), i4 = int('irq4');
    if (isNaN(ch) || ch > 7) errs.push('IPC 通道必须是 0–7 的整数，且用户只能用 3–7。');
    else if (ch < 3) errs.push('IPC 通道 ' + ch + ' 保留给 ' + ['CM0+', 'CM4', 'DAP'][ch] + ' 的系统调用（D3 第 664 页），用户只能用 3–7。');
    [['请求中断结构', sq], ['完成中断结构', sr]].forEach(function (p) {
      if (isNaN(p[1]) || p[1] > 7) errs.push(p[0] + '必须是 0–7 的整数。');
      else if (p[1] === 0) errs.push(p[0] + ' 0 已被引导代码映射到 CM0+ IRQ0，用于系统调用（D3 第 664 页）。');
    });
    if (!isNaN(sq) && sq === sr) warns.push('请求和完成用同一个中断结构 ' + sq + '：对应的系统中断要在两个核上同时使能，靠 MASK 区分，容易互相误清。');
    if (isNaN(i0) || i0 > 7) errs.push('CM0+ CPU 中断必须是 0–7。');
    else if (i0 < 2) errs.push('CM0+ CPU 中断 ' + i0 + ' 用于系统调用（IRQ0/IRQ1），不能再接 IPC 请求。');
    if (isNaN(i4) || i4 > 7) errs.push('CM4 CPU 中断必须是 0–7。');

    if (!isNaN(ch) && ch <= 7 && !isNaN(sq) && sq <= 7 && !isNaN(sr) && sr <= 7 && !isNaN(i0) && !isNaN(i4)) {
      var cb = 0x40220000 + 0x20 * ch;
      info.push('通道 ' + ch + '：ACQUIRE ' + hex(cb) + '，RELEASE ' + hex(cb + 4) + '，NOTIFY ' + hex(cb + 8) + '，DATA0 ' + hex(cb + 12) + '，LOCK_STATUS ' + hex(cb + 0x1C) + '。');
      info.push('CM4 发请求：向 NOTIFY 写 ' + hex(1 << sq) + '；CM0+ 完成：向 RELEASE 写 ' + hex(1 << sr) + '。');
      info.push('中断结构 ' + sq + ' 的 MASK（' + hex(0x40221000 + 0x20 * sq + 8) + '）写 ' + hex((1 << (16 + ch)) >>> 0) + '；中断结构 ' + sr + ' 的 MASK（' + hex(0x40221000 + 0x20 * sr + 8) + '）写 ' + hex(1 << ch) + '。');
      info.push('CPUSS_CM0_SYSTEM_INT_CTL' + sq + '（' + hex(0x40208000 + 4 * sq) + '）= ' + hex((0x80000000 | i0) >>> 0) + '；CPUSS_CM4_SYSTEM_INT_CTL' + sr + '（' + hex(0x4020A000 + 4 * sr) + '）= ' + hex((0x80000000 | i4) >>> 0) + '。');
    }
    var out = $('b02-out');
    var html = '';
    if (!errs.length) html += '<span class="ok">✔ 没有发现错误。</span>\n'; else html += '<span class="bad">✘ ' + errs.length + ' 个错误：</span>\n' + errs.map(function (e) { return '  · ' + esc(e); }).join('\n') + '\n';
    if (warns.length) html += '提醒 ' + warns.length + ' 条：\n' + warns.map(function (e) { return '  · ' + esc(e); }).join('\n') + '\n';
    if (info.length) html += '推导出的寄存器写入（假想示例，只读核对用）：\n' + info.map(function (e) { return '  · ' + esc(e); }).join('\n');
    out.innerHTML = html;
    return { errors: errs, warnings: warns, info: info };
  }

  function init() {
    if (!$('b02-lab')) return;
    buildTable();
    load('ok');
    $('b02-out').textContent = '选择预设后点“载入”，再点“检查”。也可以直接修改表格中的数值。';
    $('b02-load').addEventListener('click', function () { load($('b02-preset').value); });
    $('b02-run').addEventListener('click', check);
  }
  if (typeof window !== 'undefined') window.b02Lab = { load: load, check: check, init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
