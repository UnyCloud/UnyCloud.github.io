// c10 纸面计算：LIN / CXPI 通道时钟分频。只做数值推导，不访问任何硬件。
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function pct(x) { return (x >= 0 ? '+' : '') + (x * 100).toFixed(3) + '%'; }

  function run() {
    var peri = parseFloat($('l-peri').value) * 1e6;
    var baud = parseFloat($('l-baud').value);
    var ovs = parseInt($('l-kind').value, 10);
    var out = $('l-out');
    if (!(peri > 0) || !(baud > 0)) { out.textContent = '请输入正数。'; return; }
    var ideal = peri / (ovs * baud);
    if (ideal < 2) { out.textContent = '分频比 ' + ideal.toFixed(3) + ' 小于 2：CLK_PERI 太低或位速率太高。'; return; }
    var di = Math.round(ideal);
    var ei = peri / (ovs * di) / baud - 1;
    var whole = Math.floor(ideal), frac = Math.round((ideal - whole) * 32);
    if (frac === 32) { whole += 1; frac = 0; }
    var df = whole + frac / 32;
    var ef = peri / (ovs * df) / baud - 1;
    var lines = [];
    lines.push((ovs === 16 ? 'LIN' : 'CXPI') + '：一位 = ' + ovs + ' 个通道时钟；需要通道时钟 ' + (ovs * baud / 1e6).toFixed(4) + ' MHz');
    lines.push('理想分频比 ' + ideal.toFixed(4));
    lines.push('整数分频 ' + di + '：实际 ' + (peri / (ovs * di)).toFixed(1) + ' bps，偏差 ' + pct(ei) + '；整数字段写 ' + (di - 1));
    lines.push('小数分频 ' + whole + ' + ' + frac + '/32：实际 ' + (peri / (ovs * df)).toFixed(1) + ' bps，偏差 ' + pct(ef) + '；整数字段写 ' + (whole - 1) + '，小数字段写 ' + frac);
    if (ovs === 16) {
      lines.push('LIN 主节点要求偏差不超过 ±0.5%（TRM §26.3.1 引用 FTOL_RES_MASTER）：整数分频 ' + (Math.abs(ei) <= 0.005 ? '满足' : '不满足') + '，小数分频 ' + (Math.abs(ef) <= 0.005 ? '满足' : '不满足'));
      lines.push('Datasheet SID250：标准 LIN 1–20 kbps；' + (baud > 20000 ? '当前速率超出标准范围（115.2 kbps 仅用于从节点重刷写）' : '当前速率在范围内'));
      lines.push('13 位间隔场约 ' + (13e6 / baud).toFixed(0) + ' µs；从节点 11 位检测阈值约 ' + (11e6 / baud).toFixed(0) + ' µs');
    } else {
      lines.push('Datasheet SID401：CXPI 最高 20 kbps；' + (baud > 20000 ? '超出' : '在范围内'));
      lines.push('小数分频会让通道时钟周期抖动一个 CLK_PERI 拍，需评估对 PWM 编码脉宽的影响。');
    }
    out.textContent = lines.join('\n');
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('l-run')) return;
    $('l-run').addEventListener('click', run);
    $('l-kind').addEventListener('change', function () {
      $('l-baud').value = this.value === '400' ? 20000 : 19200;
    });
    run();
  });
})();
