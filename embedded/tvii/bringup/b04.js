/* b04 时钟配置向导：按 D1 表 48/49/53 与 D2 字段范围做纸面检查。数值均为假想示例。 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var out = $('b4-out');
  if (!out) return;

  function num(id) { return parseFloat($(id).value); }
  function f(x, d) { return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toString(); }
  function hex(v) { return '0x' + ('00000000' + (v >>> 0).toString(16).toUpperCase()).slice(-8); }
  function inRange(v, lo, hi) { return v >= lo - 1e-9 && v <= hi + 1e-9; }
  function isInt(v) { return Math.abs(v - Math.round(v)) < 1e-9; }

  function line(ok, text) {
    return '<span class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓ ' : '✗ ') + '</span>' + text;
  }
  function warn(text) { return '<span class="bad">! </span>' + text; }

  function run() {
    var L = [], errors = 0;
    var fref = num('b4-fref'), q = num('b4-q'), p = num('b4-p'), o = num('b4-o');
    var root = num('b4-root'), fd = num('b4-fast'), pd = num('b4-peri'), sd = num('b4-slow');
    var cd = num('b4-can'), ui = num('b4-ui'), uf = num('b4-uf'), baud = num('b4-baud'), gd = num('b4-gpt');
    var vals = [fref, q, p, o, root, fd, pd, sd, cd, ui, uf, baud, gd];
    for (var i = 0; i < vals.length; i++) {
      if (!isFinite(vals[i]) || vals[i] < 0) { out.innerHTML = line(false, '请输入有效的正数。'); return; }
    }
    function chk(ok, text) { if (!ok) errors++; L.push(line(ok, text)); }

    L.push('— PLL（D1 表 53；D2 第 1694–1695 页）—');
    chk(inRange(fref, 3.988, 33.3), 'PLL 输入 ' + f(fref, 3) + ' MHz（3.988–33.3）');
    chk(isInt(q) && inRange(q, 1, 20), 'REFERENCE_DIV Q = ' + q + '（1–20）');
    chk(isInt(p) && inRange(p, 22, 112), 'FEEDBACK_DIV P = ' + p + '（22–112）');
    chk(isInt(o) && inRange(o, 2, 16), 'OUTPUT_DIV = ' + o + '（2–16）');
    var fpfd = fref / q, fvco = fpfd * p, fpll = fvco / o;
    chk(inRange(fpfd, 3.988, 8), '鉴相 Fpfd = ' + f(fpfd, 3) + ' MHz（3.988–8）');
    var vcoOk = inRange(fvco, 170, 400);
    var lf = (fvco < 200) ? 1 : 0;
    chk(vcoOk, 'VCO Fvco = ' + f(fvco, 2) + ' MHz（170–400），PLL_LF_MODE = ' + lf);
    chk(inRange(fpll, 11, 160), 'PLL 输出 ' + f(fpll, 3) + ' MHz（11–160）');

    L.push('', '— 根时钟与内核（D1 表 48/49）—');
    var hf0 = fpll / root, fast = hf0 / fd, peri = hf0 / pd, slow = peri / sd;
    chk(hf0 <= 160 + 1e-9, 'CLK_HF0 = ' + f(hf0, 3) + ' MHz（≤160，ECO 参考）');
    chk(isInt(fd) && fd >= 1 && fd <= 256 && fast <= 160 + 1e-9, 'CLK_FAST（CM4）= ' + f(fast, 3) + ' MHz');
    chk(isInt(pd) && pd >= 1 && pd <= 256 && peri <= 100 + 1e-9, 'CLK_PERI = ' + f(peri, 3) + ' MHz（≤100）');
    chk(isInt(sd) && sd >= 1 && sd <= 256 && slow <= 100 + 1e-9, 'CLK_SLOW（CM0+）= ' + f(slow, 3) + ' MHz（≤100）');
    if (Math.abs(hf0 - 160) < 1e-6 && pd === 1) L.push(warn('CLK_HF0 处于最大值时 PERI_INT_DIV 不应为 0（D2 第 720 页）'));
    var pairs = [[160, 80], [120, 60], [100, 100], [80, 80]], listed = false;
    for (var k = 0; k < pairs.length; k++) if (Math.abs(fast - pairs[k][0]) < 1e-6 && Math.abs(slow - pairs[k][1]) < 1e-6) listed = true;
    L.push(listed ? line(true, 'CM4/CM0+ = ' + f(fast, 1) + '/' + f(slow, 1) + ' 是 D1 表 48 列出的组合')
                  : warn('CM4/CM0+ = ' + f(fast, 1) + '/' + f(slow, 1) + ' 不在 D1 表 48 列出的四种组合中，需自行确认'));
    var ws = hf0 > 100 ? 1 : 0;
    L.push('等待周期：Flash MAIN_WS = ' + ws + '，ROM SLOW_WS = ' + ws + '，SRAM SLOW_WS = ' + ws + (ws ? '（必须在升频之前设置）' : ''));

    L.push('', '— 外设分频器 —');
    var fcan = peri / cd;
    var canRec = [20, 40, 80].some(function (x) { return Math.abs(fcan - x) < 1e-6; });
    chk(isInt(cd) && cd >= 1 && cd <= 256 && fcan <= 100 + 1e-9, 'CAN 时钟 = ' + f(fcan, 4) + ' MHz（div_8，字段 INT8_DIV = ' + (cd - 1) + '）');
    if (!canRec) L.push(warn('CAN FD 运行时推荐 20/40/80 MHz（见 c08）'));
    if (fcan > fast + 1e-9) L.push(warn('CAN 时钟高于系统时钟，违反 c08 的约束'));
    var div = ui + uf / 32, fscb = peri / div, act = fscb * 1e6 / 16, err = (act - baud) / baud * 100;
    chk(isInt(ui) && isInt(uf) && ui >= 1 && uf <= 31, '串口分频 ' + ui + ' + ' + uf + '/32 = ' + f(div, 5) + ' → SCB ' + f(fscb, 6) + ' MHz');
    chk(Math.abs(err) < 1, '波特率 ' + f(act, 0) + ' bps，误差 ' + f(err, 3) + '%（MCU 一侧建议远小于 1%）');
    var fg = peri / gd, cnt1ms = fg * 1000, maxMs = 65536 / fg / 1000;
    chk(isInt(gd) && gd >= 1 && gd <= 65536, 'Gpt 计数 = ' + f(fg, 4) + ' MHz（div_16，INT16_DIV = ' + (gd - 1) + '）');
    L.push(isInt(cnt1ms) ? line(true, '1 ms = ' + f(cnt1ms, 0) + ' 拍；16 位计数最长 ' + f(maxMs, 2) + ' ms')
                         : warn('1 ms = ' + f(cnt1ms, 3) + ' 拍，不是整数，节拍会累积误差'));

    L.push('', '— 期望寄存器值（只读比对用）—');
    if (isInt(q) && isInt(p) && isInt(o) && q <= 31 && p <= 127 && o <= 31) {
      var cfg = (0x80000000 | (lf << 27) | (o << 16) | (q << 8) | p) >>> 0;
      L.push('CLK_PLL_CONFIG0 = ' + hex(cfg) + '（ENABLE=1，BYPASS_SEL=AUTO，LOCK_DELAY=0）');
    }
    if (isInt(fd) && isInt(pd) && isInt(sd)) {
      L.push('CPUSS_CM4_CLOCK_CTL = ' + hex(((fd - 1) & 0xFF) << 8) + '；CPUSS_CM0_CLOCK_CTL = ' + hex((((pd - 1) & 0xFF) << 24) | (((sd - 1) & 0xFF) << 8)));
    }
    L.push('', '— 参考点（McuClockReferencePointFrequency，Hz）—');
    L.push('RP_CPU_FAST ' + f(fast * 1e6, 0) + ' · RP_PERI ' + f(peri * 1e6, 0) + ' · RP_CAN ' + f(fcan * 1e6, 0) + ' · RP_UART5 ' + f(fscb * 1e6, 0) + ' · RP_GPT ' + f(fg * 1e6, 0));
    L.push('', errors ? '<span class="bad">共 ' + errors + ' 项不满足约束。</span>' : '<span class="ok">全部硬约束满足；带 ! 的是需要人工确认的提示。</span>');
    out.innerHTML = L.join('\n');
  }

  function set(v) { for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) $(k).value = v[k]; run(); }

  $('b4-run').addEventListener('click', run);
  $('b4-160').addEventListener('click', function () {
    set({ 'b4-fref': 16, 'b4-q': 4, 'b4-p': 80, 'b4-o': 2, 'b4-root': '1', 'b4-fast': 1, 'b4-peri': 1, 'b4-slow': 2, 'b4-can': 4, 'b4-ui': 86, 'b4-uf': 26, 'b4-baud': 115200, 'b4-gpt': 40 });
  });
  $('b4-bad').addEventListener('click', function () {
    set({ 'b4-fref': 16, 'b4-q': 1, 'b4-p': 15, 'b4-o': 2, 'b4-root': '1', 'b4-fast': 1, 'b4-peri': 1, 'b4-slow': 1, 'b4-can': 7, 'b4-ui': 33, 'b4-uf': 0, 'b4-baud': 115200, 'b4-gpt': 20 });
  });
})();
