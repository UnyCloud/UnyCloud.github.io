// c09 纸面计算：UART 分频与 SPI 时钟。只做数值推导，不访问任何硬件。
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function num(id) { return parseFloat($(id).value); }
  function pct(x) { return (x >= 0 ? '+' : '') + (x * 100).toFixed(3) + '%'; }

  function uart() {
    var peri = num('u-peri') * 1e6, baud = num('u-baud'), out = $('u-out');
    if (!(peri > 0) || !(baud > 0)) { out.textContent = '请输入正数。'; return; }
    var rows = [];
    for (var n = 8; n <= 16; n++) {
      var ideal = peri / (baud * n);
      if (ideal < 2) continue;
      var di = Math.round(ideal);
      var ei = peri / (di * n) / baud - 1;
      var whole = Math.floor(ideal), frac = Math.round((ideal - whole) * 32);
      if (frac === 32) { whole += 1; frac = 0; }
      var df = whole + frac / 32;
      var ef = peri / (df * n) / baud - 1;
      rows.push({ n: n, ideal: ideal, di: di, ei: ei, whole: whole, frac: frac, ef: ef });
    }
    if (!rows.length) { out.textContent = 'CLK_PERI 太低：任何 N 下分频比都小于 2。'; return; }
    rows.sort(function (a, b) { return Math.abs(a.ef) - Math.abs(b.ef); });
    var lines = ['N   理想分频比   整数分频(误差)      小数分频 INT+FRAC/32 (误差)   寄存器 INT24_DIV/FRAC5_DIV'];
    rows.slice(0, 5).forEach(function (r) {
      lines.push(String(r.n).padEnd(4) + r.ideal.toFixed(4).padEnd(13) +
        (r.di + ' (' + pct(r.ei) + ')').padEnd(20) +
        (r.whole + '+' + r.frac + '/32 (' + pct(r.ef) + ')').padEnd(30) +
        (r.whole - 1) + ' / ' + r.frac);
    });
    lines.push('按小数分频误差排序，只列前 5 个 N。OVS 字段写 N-1。');
    lines.push('经验：单侧误差尽量控制在 ±2% 以内（工程经验值，非原厂规格）。');
    out.textContent = lines.join('\n');
  }

  function spi() {
    var peri = num('s-peri') * 1e6, sclk = num('s-sclk') * 1e6, path = num('s-path'), out = $('s-out');
    if (!(peri > 0) || !(sclk > 0) || !(path >= 0)) { out.textContent = '请输入有效数值。'; return; }
    var lines = [], found = 0;
    for (var n = 4; n <= 16; n++) {
      var d = peri / (sclk * n);
      if (Math.abs(d - Math.round(d)) < 1e-9 && Math.round(d) >= 1) {
        d = Math.round(d);
        found++;
        lines.push('N=' + n + '（OVS=' + (n - 1) + '），整数分频 D=' + d + '（INT 字段写 ' + (d - 1) + '）' + (n % 2 ? '，SCLK 高低相差 1 拍' : '，SCLK 高低各半'));
      }
    }
    if (!found) {
      lines.push('没有 N∈[4,16] 能让 D 为整数；SPI 不能用小数分频器，请改目标 SCLK 或 CLK_PERI。');
      var best = null;
      for (var m = 4; m <= 16; m++) {
        var dd = Math.max(1, Math.round(peri / (sclk * m)));
        var f = peri / (dd * m);
        if (!best || Math.abs(f - sclk) < Math.abs(best.f - sclk)) best = { n: m, d: dd, f: f };
      }
      lines.push('最接近的组合：N=' + best.n + '，D=' + best.d + '，实际 SCLK=' + (best.f / 1e6).toFixed(4) + ' MHz');
      sclk = best.f;
    }
    var t = 1e9 / sclk;
    lines.push('');
    lines.push('SCLK 周期 ' + t.toFixed(1) + ' ns；MISO 路径 ' + path + ' ns');
    lines.push('正常采样（0.5T ≥ 路径）：' + (t / 2 >= path ? '满足' : '不满足') + '，上限 ' + (path > 0 ? (1e3 / (2 * path)).toFixed(2) + ' MHz' : '无'));
    lines.push('晚采样  （1.0T ≥ 路径）：' + (t >= path ? '满足' : '不满足') + '，上限 ' + (path > 0 ? (1e3 / path).toFixed(2) + ' MHz' : '无'));
    lines.push('Datasheet SID190 上限 12.5 MHz：' + (sclk <= 12.5e6 ? '未超过' : '超过，不可用'));
    lines.push('片选建立（CPHA=0）0.75T=' + (0.75 * t).toFixed(1) + ' ns / 1.75T=' + (1.75 * t).toFixed(1) + ' ns；帧间 1.5T=' + (1.5 * t).toFixed(1) + ' ns / 2.5T=' + (2.5 * t).toFixed(1) + ' ns');
    out.textContent = lines.join('\n');
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('u-run')) return;
    $('u-run').addEventListener('click', uart);
    $('s-run').addEventListener('click', spi);
    uart(); spi();
  });
})();
