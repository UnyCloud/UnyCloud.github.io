// c15 交互实验：按 ILO0 频率范围判断一次服务落在 WDT 窗口的哪一区。纯纸面推演。
(function () {
  var btn = document.getElementById('wl-run');
  if (!btn) return;
  var out = document.getElementById('wl-out');
  function num(id) { return Number(document.getElementById(id).value); }
  function fmt(x) { return x.toFixed(2).padStart(7); }
  function judge(ms, lo, wa, up, f) {
    var t = function (n) { return n / f * 1000; };
    if (lo > 0 && ms < t(lo)) return ['过早 → 复位', false];
    if (ms >= t(up)) return ['超时 → 复位', false];
    if (ms >= t(wa)) return ['偏晚：WARN 中断后服务', null];
    return ['正常落在窗口内', true];
  }
  btn.addEventListener('click', function () {
    var lo = num('wl-lower'), wa = num('wl-warn'), up = num('wl-upper'), ms = num('wl-ms');
    var tol = num('wl-tol') / 100;
    if (!(up > wa && wa > lo && lo >= 0) || !(ms >= 0)) {
      out.innerHTML = '<span class="bad">需要 0 ≤ LOWER &lt; WARN &lt; UPPER，且服务间隔不小于 0。</span>';
      return;
    }
    var rows = [['最快', 32768 * (1 + tol)], ['标称', 32768], ['最慢', 32768 * (1 - tol)]];
    var lines = ['频率        f(Hz)     LOWER(ms) WARN(ms) UPPER(ms)  结果'];
    var worst = true;
    rows.forEach(function (r) {
      var f = r[1], res = judge(ms, lo, wa, up, f);
      if (res[1] === false) worst = false;
      var cls = res[1] === true ? 'ok' : (res[1] === false ? 'bad' : '');
      lines.push(r[0] + '  ' + f.toFixed(1).padStart(9) + ' ' + fmt(lo / f * 1000) + '  ' + fmt(wa / f * 1000) +
        '  ' + fmt(up / f * 1000) + '   <span class="' + cls + '">' + res[0] + '</span>');
    });
    lines.push(worst ? '三种频率下都不会复位。' : '至少一种频率下会复位：调整阈值或服务间隔。');
    out.innerHTML = lines.join('\n');
  });
})();
