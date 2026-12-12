// c12 课堂实验：分压采样的纸面计算器。所有数值都是假想输入，结果只用于练习推导。
(function () {
  var form = document.getElementById('adc-lab');
  if (!form) return;
  form.hidden = false;
  var out = document.getElementById('adc-out');
  var ids = ['vbat', 'r1', 'r2', 'cext', 'vref', 'fadc', 'cycles', 'pre'];
  function num(id) { return parseFloat(document.getElementById(id).value); }
  function fmt(x, d) { return (isFinite(x) ? x.toFixed(d) : '—'); }
  function run() {
    var vbat = num('vbat'), r1 = num('r1') * 1e3, r2 = num('r2') * 1e3;
    var cext = num('cext') * 1e-9, vref = num('vref'), fadc = num('fadc') * 1e6;
    var cyc = Math.max(1, Math.min(4095, Math.round(num('cycles'))));
    var pre = document.getElementById('pre').value;
    var cvin = 4.8e-12, cin = 5e-12, k = 9;
    var rvin = vref >= 4.5 ? 9.4e3 : 13.9e3;
    var fmax = vref >= 4.5 ? 26.67e6 : 13.34e6;
    var tsMin = vref >= 4.5 ? 412e-9 : 600e-9;
    var ratio = r2 / (r1 + r2), vin = vbat * ratio, rext = r1 * r2 / (r1 + r2);
    var lsb = vref / 4096, code = Math.min(4095, Math.floor(vin / lsb));
    var tReq = k * (cvin * (rvin + rext) + (cin + cext) * rext);
    var tSample = cyc / fadc;
    // 预充电到 VREFL 时，采样电容与外部电容之间的电荷分享（最坏情况近似）
    var dv0 = pre === 'vrefl' ? vin : (pre === 'vrefh' ? vref - vin : 0);
    var share = dv0 * cvin / (cvin + cext + cin);
    var tauExt = rext * (cext + cin);
    var left = share * Math.exp(-tSample / tauExt);
    var leak = 350e-9 * rext;
    var lines = [];
    lines.push('分压比 = ' + fmt(ratio, 5) + '，ADC 输入 = ' + fmt(vin, 4) + ' V，源阻抗 R1∥R2 = ' + fmt(rext / 1e3, 2) + ' kΩ');
    lines.push('1 LSB = ' + fmt(lsb * 1e3, 4) + ' mV，理想码值 ≈ ' + code + '，折算到电池每 LSB = ' + fmt(lsb / ratio * 1e3, 2) + ' mV');
    if (vin >= vref) lines.push('<span class="bad">输入已超过 VREFH：码值饱和在 4095，先改分压比。</span>');
    lines.push('ADC 时钟 ' + fmt(fadc / 1e6, 2) + ' MHz（本档 VDDA 上限 ' + fmt(fmax / 1e6, 2) + ' MHz）' + (fadc > fmax ? '  <span class="bad">超出上限</span>' : '  <span class="ok">在范围内</span>'));
    lines.push('采样窗 = ' + cyc + ' 周期 = ' + fmt(tSample * 1e6, 3) + ' µs；手册最小 ' + fmt(tsMin * 1e9, 0) + ' ns' + (tSample < tsMin ? '  <span class="bad">不满足</span>' : '  <span class="ok">满足</span>'));
    lines.push('按 K=9 公式所需采样时间 ≈ ' + fmt(tReq * 1e6, 2) + ' µs' + (tSample >= tReq ? '  <span class="ok">采样窗足够</span>' : '  <span class="bad">采样窗不够，看下一行的电荷分享估算</span>'));
    lines.push('电荷分享初始误差 ≈ ' + fmt(share * 1e3, 3) + ' mV（' + fmt(share / lsb, 1) + ' LSB），采样窗结束时剩 ≈ ' + fmt(left / lsb, 2) + ' LSB');
    lines.push('引脚漏电 350 nA × 源阻抗 ≈ ' + fmt(leak * 1e3, 2) + ' mV（' + fmt(leak / lsb, 1) + ' LSB，最坏值）');
    lines.push('分压器常通电流 ≈ ' + fmt(vbat / (r1 + r2) * 1e6, 1) + ' µA（低功耗预算时别忘了它）');
    out.innerHTML = lines.join('\n');
  }
  ids.forEach(function (id) { document.getElementById(id).addEventListener('input', run); });
  document.getElementById('adc-reset').addEventListener('click', function () {
    form.reset(); run();
  });
  run();
})();
