/* b06 CAN 配置一致性检查器：位时序、消息 RAM、过滤覆盖、硬件对象编号。纯纸面计算，数值为假想示例。 */
(function () {
  'use strict';
  var PRESETS = {
    ok:      { clk: 20, rate: 250, prop: 3, s1: 9, s2: 3, sjw: 3, phase: 'n', a0: '0x0000', f0: 4, q0: 12, r0: 2, t0: 5, a2: '0x0140', f2: 1, q2: 6, t2: 2, gfc: '0x2B', ids: '0x2E5,0x5F3,0x7DF,0x7B2,0x123', objs: '3,4,5,6,7' },
    ican:    { clk: 20, rate: 4000, prop: 0, s1: 3, s2: 1, sjw: 1, phase: 'd' },
    frac:    { clk: 20, rate: 250, prop: 3, s1: 8, s2: 3, sjw: 3, phase: 'n' },
    sjw:     { clk: 20, rate: 250, prop: 3, s1: 9, s2: 3, sjw: 4, phase: 'n' },
    overlap: { a2: '0x0100' },
    gfc:     { gfc: '0x00' },
    gap:     { objs: '3,4,6,7,8' }
  };
  // HB-1 CANB 的 11 位过滤元素，按消息 RAM 中的顺序；第一个匹配者生效
  var FILTERS = [
    { code: 0x2E5, mask: 0x7FF, obj: 4, dest: '专用 Rx 缓冲 0' },
    { code: 0x7B2, mask: 0x7FF, obj: 5, dest: '专用 Rx 缓冲 1' },
    { code: 0x5F0, mask: 0x7F0, obj: 3, dest: 'Rx FIFO 0' },
    { code: 0x7DF, mask: 0x7FF, obj: 3, dest: 'Rx FIFO 0' }
  ];
  var FIELDS = ['clk', 'rate', 'prop', 's1', 's2', 'sjw', 'phase', 'a0', 'f0', 'q0', 'r0', 't0', 'a2', 'f2', 'q2', 't2', 'gfc', 'ids', 'objs'];

  function $(id) { return document.getElementById('b06-' + id); }
  function num(id) { return Number($(id).value); }
  function hexIn(id) { var v = String($(id).value).trim(); return /^0x/i.test(v) ? parseInt(v, 16) : Number(v); }
  function hex(v, w) { var s = (v >>> 0).toString(16).toUpperCase(); while (s.length < (w || 4)) s = '0' + s; return '0x' + s; }
  function pct(x) { return (x * 100).toFixed(2) + ' %'; }

  function load() {
    var p = PRESETS[$('preset').value], base = PRESETS.ok;
    FIELDS.forEach(function (k) {
      var v = (p[k] !== undefined) ? p[k] : base[k];
      $(k).value = v;
    });
    $('out').textContent = '已载入预设，点“检查”。';
  }

  function checkTiming(out) {
    var clk = num('clk'), rate = num('rate'), prop = num('prop'), s1 = num('s1'), s2 = num('s2'), sjw = num('sjw');
    var data = $('phase').value === 'd';
    var lim = data ? { pres: 32, t1lo: 1, t1: 32, t2lo: 1, t2: 16, sjw: 16, reg: 'DBTP' } : { pres: 512, t1lo: 2, t1: 256, t2lo: 2, t2: 128, sjw: 128, reg: 'NBTP' };
    var mtq = clk * 1e6 / (rate * 1e3), total = 1 + prop + s1 + s2, pres = mtq / total, bad = 0;
    out.push('【位时序 · ' + (data ? '数据相位' : '名义相位') + '】');
    out.push('每位 mtq = ' + clk + ' MHz / ' + rate + ' kbit/s = ' + (Math.round(mtq * 1000) / 1000) + '；每位 tq = 1 + ' + prop + ' + ' + s1 + ' + ' + s2 + ' = ' + total);
    if (Math.abs(mtq - Math.round(mtq)) > 1e-9 || Math.abs(pres - Math.round(pres)) > 1e-9) {
      out.push(['bad', '✗ 预分频 = ' + (Math.round(pres * 1000) / 1000) + '，不是整数：时钟不能被“速率 × 每位 tq”整除，实际速率会偏离。']); bad++;
    } else {
      out.push(['ok', '✓ 预分频 = ' + pres + '，tq = ' + (1000 / clk * pres).toFixed(1) + ' ns']);
      if (pres > lim.pres) { out.push(['bad', '✗ 预分频超出硬件范围 1–' + lim.pres]); bad++; }
    }
    var t1 = prop + s1;
    if (t1 < lim.t1lo || t1 > lim.t1) { out.push(['bad', '✗ PropSeg + Seg1 = ' + t1 + '，硬件范围 ' + lim.t1lo + '–' + lim.t1 + ' tq']); bad++; }
    if (s2 < lim.t2lo || s2 > lim.t2) { out.push(['bad', '✗ Seg2 = ' + s2 + '，硬件范围 ' + lim.t2lo + '–' + lim.t2 + ' tq']); bad++; }
    if (sjw < 1 || sjw > lim.sjw) { out.push(['bad', '✗ SJW = ' + sjw + '，硬件范围 1–' + lim.sjw + ' tq']); bad++; }
    if (sjw > s2) { out.push(['bad', '✗ SJW（' + sjw + '）大于 Seg2（' + s2 + '）：重同步时可能越过采样点后的整个相位段。']); bad++; }
    var sp = (1 + t1) / total;
    out.push('采样点 = (1 + ' + t1 + ') / ' + total + ' = ' + pct(sp));
    if (sp < 0.7 || sp > 0.9) out.push(['bad', '⚠ 采样点不在 70–90 % 的常见区间，请对照网络规范。']);
    var tol = Math.min(sjw / (20 * total), Math.min(s1, s2) / (2 * (13 * total - s2)));
    out.push('振荡器容限（名义公式）≈ ' + pct(tol) + (data ? '（数据相位还有更严格的条件，此处仅作参考）' : ''));
    if (data && total < 8) out.push(['bad', '⚠ 每位只有 ' + total + ' tq：合法，但采样点只能以 ' + Math.round(100 / total) + ' % 步进、SJW 余量很小；可考虑提高 clk_can。']);
    if (!bad && Math.abs(pres - Math.round(pres)) < 1e-9) {
      var reg = data ? (((pres - 1) << 16) | ((t1 - 1) << 8) | ((s2 - 1) << 4) | (sjw - 1)) : (((sjw - 1) << 25) | ((pres - 1) << 16) | ((t1 - 1) << 8) | (s2 - 1));
      out.push(['ok', '✓ ' + lim.reg + ' = ' + hex(reg, 8) + (data ? '（TDC 关）' : '') + '；AUTOSAR：BaudRate ' + rate + '，PropSeg ' + prop + '，Seg1 ' + s1 + '，Seg2 ' + s2 + '，SJW ' + sjw]);
    }
    return bad;
  }

  function checkRam(out) {
    var bad = 0;
    var c0 = { name: 'CANB', a: hexIn('a0'), f: num('f0'), q: num('q0'), r: num('r0'), t: num('t0') };
    var c2 = { name: 'ICAN', a: hexIn('a2'), f: num('f2'), q: num('q2'), r: 0, t: num('t2') };
    c0.w = c0.f + 4 * (c0.q + c0.r + c0.t);
    c2.w = c2.f + 18 * (c2.q + c2.t);
    out.push('【消息 RAM · CAN1 组 32 KB】');
    [c0, c2].forEach(function (c) {
      c.e = c.a + c.w * 4;
      out.push(c.name + '：' + c.w + ' 字 = ' + (c.w * 4) + ' 字节，[' + hex(c.a) + ', ' + hex(c.e) + ')');
      if (c.a % 4) { out.push(['bad', '✗ ' + c.name + ' 起点不是 4 的倍数（只有 bit15:2 有效）']); bad++; }
      if (c.e > 0x8000) { out.push(['bad', '✗ ' + c.name + ' 越过 32 KB（0x8000）：越界访问会让通道进入 INIT']); bad++; }
      if (c.f > 128 || c.q > 64 || c.r > 64 || c.t > 32) { out.push(['bad', '✗ ' + c.name + ' 元素数超上限（过滤 128、FIFO 64、专用 Rx 64、Tx 32）']); bad++; }
    });
    if (c0.a < c2.e && c2.a < c0.e) { out.push(['bad', '✗ 两个通道的区段重叠：控制器不检查，单独测试都正常，一起满负荷才出错。']); bad++; }
    else out.push(['ok', '✓ 无重叠，两路合计 ' + ((c0.w + c2.w) * 4) + ' 字节，占 ' + pct((c0.w + c2.w) * 4 / 32768)]);
    return bad;
  }

  function checkFilters(out) {
    var bad = 0, gfc = hexIn('gfc'), anfs = (gfc >> 4) & 3;
    out.push('【过滤覆盖】GFC = ' + hex(gfc, 2) + '，ANFS = ' + anfs + '（' + (anfs === 0 ? '名单外收进 FIFO 0' : anfs === 1 ? '名单外收进 FIFO 1' : '名单外拒收') + '）');
    String($('ids').value).split(',').forEach(function (s) {
      s = s.trim(); if (!s) return;
      var id = /^0x/i.test(s) ? parseInt(s, 16) : Number(s), hit = null;
      for (var i = 0; i < FILTERS.length; i++) if ((id & FILTERS[i].mask) === (FILTERS[i].code & FILTERS[i].mask)) { hit = FILTERS[i]; break; }
      if (hit) out.push(hex(id, 3) + ' → 过滤元素 ' + FILTERS.indexOf(hit) + ' → ' + hit.dest + '（对象 ' + hit.obj + '）');
      else if (anfs >= 2) out.push(['ok', hex(id, 3) + ' → 不在名单，拒收 ✓']);
      else { out.push(['bad', '✗ ' + hex(id, 3) + ' → 不在名单却被收进 FIFO ' + anfs + '：报文多时会挤占需要的报文']); bad++; }
    });
    return bad;
  }

  function checkObjects(out) {
    var bad = 0, list = String($('objs').value).split(',').map(function (s) { return Number(s.trim()); }).filter(function (v) { return !isNaN(v); });
    var sorted = list.slice().sort(function (a, b) { return a - b; });
    out.push('【硬件对象编号】CANB：' + sorted.join(', ') + '（CANA 已占 0–2，ICAN 接在后面）');
    var okSeq = sorted.length === 5 && sorted.every(function (v, i) { return v === 3 + i; });
    if (okSeq) out.push(['ok', '✓ 从 3 起连续、无重复；ICAN 应从 ' + (sorted[4] + 1) + ' 开始']);
    else { out.push(['bad', '✗ CanObjectId 须在整个驱动内从 0 起连续、无空洞（Can SWS 第 125 页）；CANB 应为 3–7']); bad++; }
    return bad;
  }

  function run() {
    var out = [], bad = 0;
    bad += checkTiming(out); out.push('');
    bad += checkRam(out); out.push('');
    bad += checkFilters(out); out.push('');
    bad += checkObjects(out); out.push('');
    out.push(bad ? ['bad', '共 ' + bad + ' 处错误。'] : ['ok', '全部检查通过（警告项请对照网络规范自行判断）。']);
    var box = $('out'); box.textContent = '';
    out.forEach(function (l) {
      var line = document.createElement('div');
      if (Array.isArray(l)) { line.className = l[0]; line.textContent = l[1]; } else line.textContent = l || ' ';
      box.appendChild(line);
    });
  }

  function init() {
    if (!$('lab') && !document.getElementById('b06-lab')) return;
    $('load').addEventListener('click', load);
    $('run').addEventListener('click', run);
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
