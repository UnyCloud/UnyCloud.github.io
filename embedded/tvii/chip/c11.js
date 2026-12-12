// c11 纸面计算：TCPWM 捕获量程与 PWM 参数。只做数值推导，不访问任何硬件。
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function v(id) { return parseFloat($(id).value); }

  function clk() {
    var peri = v('t-peri') * 1e6, div = v('t-div'), pre = v('t-pre');
    if (!(peri > 0) || !(div >= 1) || !(pre >= 1)) return 0;
    return peri / div / pre;
  }

  function cap() {
    var f = clk(), out = $('t-cap-out');
    if (!f) { out.textContent = '请输入有效的时钟、分频和预分频。'; return; }
    var bits = parseInt($('t-bits').value, 10);
    var span = Math.pow(2, bits) / f;            // 秒
    var res = 1 / f;                              // 秒
    var maxMs = v('t-max'), minUs = v('t-min');
    var lines = [];
    lines.push('计数时钟 ' + (f / 1e6).toFixed(6) + ' MHz，分辨率 ' + (res * 1e6).toFixed(4) + ' µs');
    lines.push(bits + ' 位计数器一圈 ' + (span * 1e3).toFixed(3) + ' ms（PERIOD = ' + (bits === 16 ? '0xFFFF' : '0xFFFFFFFF') + '）');
    if (maxMs > 0) {
      var ticks = maxMs / 1e3 * f;
      lines.push('最长间隔 ' + maxMs + ' ms = ' + Math.round(ticks) + ' 拍：' + (ticks < Math.pow(2, bits) ? '无歧义' : '超过一圈，会回绕歧义，请降低计数时钟或换 32 位'));
    }
    if (minUs > 0) {
      var t2 = minUs / 1e6 * f;
      lines.push('最短脉宽 ' + minUs + ' µs = ' + t2.toFixed(1) + ' 拍：相对量化误差约 ' + (100 / t2).toFixed(3) + '%');
    }
    if (bits === 16 && maxMs > 0) {
      var need = maxMs / 1e3 / 65536;
      lines.push('16 位下不歧义所需的最小每拍时间 ' + (need * 1e6).toFixed(3) + ' µs，即计数时钟不高于 ' + (1 / need / 1e3).toFixed(1) + ' kHz');
    }
    out.textContent = lines.join('\n');
  }

  function pwm() {
    var f = v('t-pclk') * 1e6, out = $('t-pwm-out');
    var fp = v('t-f'), duty = v('t-duty'), align = $('t-align').value;
    var bits = parseInt($('t-bits').value, 10), max = Math.pow(2, bits) - 1;
    if (!f || !(fp > 0) || !(duty >= 0 && duty <= 100)) { out.textContent = '请输入有效数值。'; return; }
    var lines = [], period, ticks, cc;
    if (align === 'edge') {
      ticks = f / fp; period = Math.round(ticks) - 1;
      cc = Math.round((period + 1) * duty / 100);
      lines.push('边沿对齐：一个周期 ' + ticks.toFixed(3) + ' 拍 → PERIOD = ' + period + '（周期为 PERIOD + 1 拍）');
      lines.push('实际频率 ' + (f / (period + 1)).toFixed(3) + ' Hz；CC0 = ' + cc + '；占空比步进 ' + (100 / (period + 1)).toFixed(4) + '%');
    } else {
      ticks = f / fp; period = Math.round(ticks / 2);
      cc = Math.round(period * (1 - duty / 100));
      lines.push('中心对齐：一个周期 2 × PERIOD 拍 → PERIOD = ' + period);
      lines.push('实际频率 ' + (f / (2 * period)).toFixed(3) + ' Hz；比较值约 ' + cc + '（输出极性与比较值的关系取决于 TR_PWM_CTRL 设置）');
    }
    if (period > max) lines.push('PERIOD 超出 ' + bits + ' 位范围，需要提高分频或预分频，或改用 32 位计数器。');
    if (period < 2) lines.push('PERIOD 太小，几乎没有占空比分辨率。');
    out.textContent = lines.join('\n');
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('t-cap')) return;
    $('t-cap').addEventListener('click', cap);
    $('t-pwm').addEventListener('click', pwm);
    cap(); pwm();
  });
})();
