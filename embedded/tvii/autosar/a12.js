/* a12 交互实验：LIN 调度表时间检查。帧时间按 34 + 10(N+1) 位、最大 1.4 倍估算（公式待核实），数值为假想。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function f2(x) { return (Math.round(x * 100) / 100).toFixed(2); }

  function run() {
    var out = $('a12-out');
    if (!out) return;
    var br = parseFloat($('a12-br').value);
    var mf = parseFloat($('a12-mf').value);
    var bitMs = 1000 / br;
    var lines = ['位时间 = 1 ÷ ' + br + ' ≈ ' + (bitMs * 1000).toFixed(1) + ' µs；主函数周期 ' + mf + ' ms'];
    var cycle = 0, fixedCycle = 0, busy = 0, ok = true;
    for (var i = 1; i <= 4; i++) {
      var n = parseInt($('a12-n' + i).value, 10);
      var d = parseFloat($('a12-d' + i).value);
      if (!(d > 0)) continue;
      if (!(n >= 0 && n <= 8)) { lines.push('条目 ' + i + '：数据字节应在 0–8 之间'); ok = false; continue; }
      var bits = 34 + 10 * (n + 1);
      var nom = bits * bitMs;
      var max = nom * 1.4;
      var mult = Math.abs(d / mf - Math.round(d / mf)) < 1e-9;
      var longEnough = d >= max;
      var need = Math.ceil(max / mf) * mf;
      var verdict = (mult && longEnough) ? '通过' : '不通过';
      var why = [];
      if (!mult) why.push('不是 ' + mf + ' 的倍数');
      if (!longEnough) why.push('短于最大帧时间');
      lines.push('条目 ' + i + '：' + n + ' 字节 → ' + bits + ' 位 → ' + f2(nom) + ' ms，最大 ' + f2(max) + ' ms；延迟 ' + d + ' ms → ' + verdict + (why.length ? '（' + why.join('，') + '，至少取 ' + need + ' ms）' : ''));
      if (verdict !== '通过') ok = false;
      cycle += d;
      fixedCycle += (mult && longEnough) ? d : Math.max(need, Math.ceil(d / mf) * mf);
      busy += nom;
    }
    if (cycle === 0) { lines.push('没有有效条目（延迟为 0 的条目不计）'); out.textContent = lines.join('\n'); return; }
    lines.push('');
    lines.push('一轮 = ' + f2(cycle) + ' ms' + (ok ? '' : '（修正后 ' + f2(fixedCycle) + ' ms）'));
    var c = ok ? cycle : fixedCycle;
    lines.push('总线占用（按标称帧时间）≈ ' + f2(busy / c * 100) + '%');
    lines.push(ok ? '全部条目满足 SWS_LinIf_00261 与 SWS_LinIf_00030 的时间要求。' : '有条目不满足：延迟须为主函数周期整数倍，且不短于最大帧时间。');
    out.textContent = lines.join('\n');
  }

  function init() {
    ['a12-br', 'a12-mf', 'a12-n1', 'a12-d1', 'a12-n2', 'a12-d2', 'a12-n3', 'a12-d3', 'a12-n4', 'a12-d4'].forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('change', run); el.addEventListener('input', run); }
    });
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
