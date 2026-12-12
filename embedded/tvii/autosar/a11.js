// a11 交互实验：按 CanSM R22-11 §7.2.23 的规则推演总线关闭恢复时序，数值均为假想，只用于练习。
(function () {
  var lab = document.getElementById('bor-lab');
  if (!lab) return;
  lab.hidden = false;
  var $ = function (id) { return document.getElementById(id); };
  var num = function (id) { return parseFloat($(id).value); };
  var fmt = function (ms) { return ms >= 1000 ? (ms / 1000).toFixed(3) + ' s' : ms.toFixed(0) + ' ms'; };

  // 守护条件在 CanSM_MainFunction 中评估：时刻向上取整到主函数周期
  function tick(t, main) { return Math.ceil(t / main - 1e-9) * main; }

  function run() {
    var rate = num('b-rate'), main = num('b-main'), l1 = num('b-l1'), l2 = num('b-l2');
    var cnt = Math.round(num('b-cnt')), ens = num('b-ens'), tbo = num('b-tbo'), n = Math.round(num('b-n'));
    var out = $('b-out');
    var bad = [rate, main, l1, l2, cnt, ens, tbo, n].some(function (v) { return !isFinite(v) || v < 0; });
    if (bad || rate <= 0 || main <= 0 || tbo <= 0) { out.innerHTML = '<span class="bad">请填写正数（L1、L2、次数、TxEnsured、N 可为 0）。</span>'; return; }

    // 控制器重启后重新参与通信前，需要在总线上看到 128 次 11 个隐性位
    var integ = 128 * 11 / rate;            // rate 单位 kbit/s，即每 ms 的位数
    var L = [], fails = 0, tBO = 0, k = 1, nL1 = 0, nL2 = 0, warned = false, offTotal = 0;
    L.push('总线集成时间 128×11 位 = ' + integ.toFixed(3) + ' ms（' + rate + ' kbit/s，总线空闲时的下限）');
    L.push('');
    while (k <= 15 && tBO < 600000) {
      var useL2 = fails >= cnt, wait = useL2 ? l2 : l1;
      if (useL2) nL2++; else nL1++;
      var restart = tick(tBO + main, main) + integ;   // 下一个主函数周期发出启动请求，再加总线集成
      var tOn = tick(tBO + wait, main);
      var line = '#' + k + ' t=' + fmt(tBO) + ' 总线关闭（此前未通过确认期 ' + fails + ' 次）→ E_BUS_OFF：BswM BUS_OFF，ComM SILENT，Dem PRE_FAILED';
      L.push(line);
      if (tOn < restart && !warned) {
        L.push('   <span class="bad">注意：' + (useL2 ? 'L2' : 'L1') + ' 短于控制器重启与总线集成所需（约 ' + (restart - tBO).toFixed(2) + ' ms），PDU 在线时控制器可能尚未重新参与通信</span>');
        warned = true;
      }
      var tEff = Math.max(tOn, restart);
      offTotal += tEff - tBO;
      L.push('   等 ' + (useL2 ? 'L2' : 'L1') + ' = ' + fmt(wait) + ' → t=' + fmt(tOn) + ' G_TX_ON，E_TX_ON：PDU ONLINE，ComM FULL');
      var stillBroken = (n === 0) || (k < n);
      if (stillBroken && tbo < ens) {
        fails++;
        tBO = tEff + tbo;
        k++;
        continue;
      }
      if (stillBroken) {
        // 故障仍在，但再次总线关闭发生在确认期之后：先通过确认期，计数重新开始
        var tPass1 = tick(tOn + ens, main);
        L.push('   t=' + fmt(tPass1) + ' 确认期 ' + fmt(ens) + ' 内未再总线关闭 → Dem PASSED，计数重新开始');
        fails = 0;
        tBO = tEff + tbo;
        k++;
        continue;
      }
      var tPass = tick(tOn + ens, main);
      L.push('   故障已消失：t=' + fmt(tPass) + ' 确认期满 → E_BUS_OFF_PASSIVE，<span class="ok">Dem PASSED</span>');
      L.push('');
      L.push('小结：共 ' + k + ' 次总线关闭，用 L1 等待 ' + nL1 + ' 次、L2 等待 ' + nL2 + ' 次；累计不能发送约 ' + fmt(offTotal) + '。');
      out.innerHTML = L.join('\n');
      return;
    }
    L.push('');
    L.push('故障持续：已推演 ' + (k - 1) + ' 次总线关闭（到上限停止）。L1 等待 ' + nL1 + ' 次、L2 等待 ' + nL2 + ' 次；稳定后每 ' + fmt(l2 + tbo) + ' 左右试探一次。');
    out.innerHTML = L.join('\n');
  }

  $('b-go').addEventListener('click', run);
  lab.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') run(); });
  run();
})();
