// a15 交互实验：按 RAM Test R22-11 的后台机制估算每次调用耗时、CPU 占用、关中断时间与完整覆盖时间。
// 每单元访问次数、单次访问时间等均为假想估算值，只适用于随区域大小线性增长的算法。
(function () {
  var lab = document.getElementById('ram-lab');
  if (!lab) return;
  lab.hidden = false;
  var $ = function (id) { return document.getElementById(id); };
  var num = function (id) { return parseFloat($(id).value); };
  var us = function (x) { return x >= 1000 ? (x / 1000).toFixed(2) + ' ms' : x.toFixed(2) + ' µs'; };
  var sec = function (x) { return x >= 1 ? x.toFixed(2) + ' s' : (x * 1000).toFixed(1) + ' ms'; };

  function syncAlg() {
    var v = $('r-alg').value;
    if (v !== '0') $('r-k').value = v;
  }

  function run() {
    var size = num('r-size'), cell = num('r-cell'), k = num('r-k'), tacc = num('r-tacc');
    var nd = $('r-nd').checked, ovh = num('r-ovh'), n = Math.round(num('r-n')), atom = Math.round(num('r-atom'));
    var mn = Math.round(num('r-min')), mx = Math.round(num('r-max')), per = num('r-per'), target = num('r-target');
    var out = $('r-out');
    var vals = [size, cell, k, tacc, ovh, n, atom, mn, mx, per, target];
    if (vals.some(function (v) { return !isFinite(v) || v < 0; }) || size <= 0 || n <= 0 || per <= 0 || atom <= 0) {
      out.innerHTML = '<span class="bad">请填写正数。</span>';
      return;
    }
    var cells = Math.floor(size * 1024 / (cell / 8));
    var perCellNs = (k + (nd ? 2 : 0)) * tacc;
    var callUs = n * perCellNs / 1000 + ovh;
    var load = callUs / (per * 1000) * 100;
    var calls = Math.ceil(cells / n);
    var fullS = calls * per / 1000;
    var lockUs = atom * perCellNs / 1000;
    var L = [];
    L.push('被测单元数 = ' + size + ' KB × 1024 ÷ ' + (cell / 8) + ' B = ' + cells.toLocaleString('en-US'));
    L.push('每单元时间 = (' + k + (nd ? ' + 2' : '') + ') × ' + tacc + ' ns = ' + perCellNs.toFixed(1) + ' ns');
    L.push('每次调用 = ' + n + ' × ' + perCellNs.toFixed(1) + ' ns + ' + ovh + ' µs ≈ ' + us(callUs));
    L.push('CPU 占用 = ' + us(callUs) + ' ÷ ' + per + ' ms ≈ ' + load.toFixed(2) + ' %');
    L.push('完整一轮 = ⌈' + cells + ' ÷ ' + n + '⌉ × ' + per + ' ms = ' + calls + ' × ' + per + ' ms ≈ ' + sec(fullS));
    L.push('关中断（原子序列 ' + atom + ' 单元）≈ ' + us(lockUs));

    var chk = [];
    if (mn > mx) chk.push('<span class="bad">Min 大于 Max，参数自相矛盾。</span>');
    if (n > mx) chk.push('<span class="bad">NumberOfTestedCells（' + n + '）超过 Max（' + mx + '）：规范要求不得超过（第 15 页）。</span>');
    if (n < mn) chk.push('<span class="bad">NumberOfTestedCells（' + n + '）小于 Min（' + mn + '）。</span>');
    if (atom < mn) chk.push('<span class="bad">原子序列（' + atom + '）小于 Min（' + mn + '）：规范期望每个原子序列至少完整测完 Min 个单元（第 16 页）。</span>');
    if (atom > n) chk.push('<span class="bad">原子序列大于每次调用的测试量，一次调用连一个完整序列都放不下。</span>');
    if (mx > cells) chk.push('<span class="bad">Max 大于被测区单元总数，超出实现者给出的绝对上限（Ext）的含义。</span>');
    if (fullS > target) chk.push('<span class="bad">完整覆盖需 ' + sec(fullS) + '，超过要求的 ' + sec(target) + '：增大 NumberOfTestedCells、缩短周期或缩小被测区。</span>');
    else chk.push('<span class="ok">完整覆盖 ' + sec(fullS) + ' ≤ 要求 ' + sec(target) + '。</span>');
    if (cell < 32) chk.push('<span class="bad">单元小于 32 位：在 ECC SRAM 上 8/16 位写会变成“读—合并—写”，未初始化的字会报 ECC 故障（架构 TRM 第 160 页）。</span>');
    if (lockUs > 20) chk.push('<span class="bad">关中断约 ' + us(lockUs) + '，需与 CAN、SPI 等中断的最坏响应时间一起评估。</span>');
    if (load > 5) chk.push('<span class="bad">CPU 占用超过 5 %，检查所在任务的时间预算。</span>');
    out.innerHTML = L.join('\n') + '\n' + chk.join('\n');
  }

  $('r-alg').addEventListener('change', function () { syncAlg(); run(); });
  $('r-go').addEventListener('click', run);
  ['r-size', 'r-cell', 'r-k', 'r-tacc', 'r-nd', 'r-ovh', 'r-n', 'r-atom', 'r-min', 'r-max', 'r-per', 'r-target'].forEach(function (id) {
    $(id).addEventListener('change', run);
  });
  run();
})();
