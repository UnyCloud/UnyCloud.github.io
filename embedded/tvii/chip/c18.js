// c18 两个纸面计算器：RTC 误差累积、Smart I/O LUT3 真值表编码。数值均为教学假设。
(function () {
  // 时间误差计算器
  var box = document.getElementById('drift-lab-box');
  if (box) {
    box.hidden = false;
    var fmt = function (s) {
      var a = Math.abs(s);
      if (a >= 3600) return (s / 3600).toFixed(2) + ' 小时';
      if (a >= 60) return (s / 60).toFixed(2) + ' 分钟';
      return s.toFixed(2) + ' 秒';
    };
    document.getElementById('dl-run').addEventListener('click', function () {
      var ppm = Number(document.getElementById('dl-src').value);
      var days = Math.max(1, Number(document.getElementById('dl-days').value) || 1);
      var syncH = Math.max(0, Number(document.getElementById('dl-sync').value) || 0);
      var total = days * 86400;
      var window = syncH > 0 ? Math.min(total, syncH * 3600) : total;
      var err = ppm * 1e-6 * window;
      var out = document.getElementById('dl-out');
      var lines = [
        '假设误差：±' + ppm + ' ppm',
        '总时长：' + days + ' 天 = ' + total + ' 秒',
        syncH > 0 ? '对时间隔：' + syncH + ' 小时 → 误差只在 ' + window + ' 秒内累积' : '不对时：误差在全部时长内累积',
        '最坏误差：±' + fmt(err) + '（= ' + ppm + ' × 10^-6 × ' + window + ' 秒）'
      ];
      if (ppm > 65.1) lines.push('注意：超过 RTC 数字校准范围（约 ±65.1 ppm），硬件校准无法补偿。');
      out.textContent = lines.join('\n');
      out.className = err > 60 ? 'bad' : 'ok';
    });
  }

  // LUT3 真值表编码
  var lut = document.getElementById('lut-lab-box');
  if (lut) {
    lut.hidden = false;
    var rows = document.getElementById('lut-rows');
    var boxes = [];
    for (var n = 0; n < 8; n++) {
      var tr = document.createElement('tr');
      var id = 'lut-b' + n;
      tr.innerHTML = '<td>' + n + '</td><td>' + ((n >> 2) & 1) + '</td><td>' + ((n >> 1) & 1) +
        '</td><td>' + (n & 1) + '</td><td><input type="checkbox" id="' + id + '" aria-label="组合 ' + n + ' 输出 1"></td>';
      rows.appendChild(tr);
      boxes.push(tr.querySelector('input'));
    }
    var show = function () {
      var v = 0;
      for (var i = 0; i < 8; i++) if (boxes[i].checked) v |= 1 << i;
      var h = v.toString(16).toUpperCase();
      var b = v.toString(2);
      while (b.length < 8) b = '0' + b;
      document.getElementById('lut-out').textContent = 'LUT = 0x' + (h.length < 2 ? '0' + h : h) + '（二进制 ' + b + '，最左边是第 7 位）';
    };
    boxes.forEach(function (x) { x.addEventListener('change', show); });
    lut.querySelectorAll('button[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = parseInt(btn.getAttribute('data-preset'), 16);
        for (var i = 0; i < 8; i++) boxes[i].checked = ((v >> i) & 1) === 1;
        show();
      });
    });
    show();
  }
})();
