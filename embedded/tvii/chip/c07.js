// c07 交互练习：按 D2/D3 的位域规则推算系统中断路由，仅供练习。
(function () {
  var lab = document.getElementById('irq-lab');
  if (!lab) return;
  lab.hidden = false;
  var $ = function (id) { return document.getElementById(id); };
  var hex = function (n, w) { return '0x' + (n >>> 0).toString(16).toUpperCase().padStart(w || 8, '0'); };

  function source(n) {
    if (n <= 7) return 'CPUSS IPC #' + n;
    if (n <= 11) return 'CPUSS 故障结构 #' + (n - 8);
    if (n === 12) return '备份域';
    if (n === 13 || n === 14) return 'MCWDT' + (n - 13);
    if (n === 15) return 'WDT';
    if (n === 16) return 'SRSS 合并中断';
    if (n === 17) return 'SCB0';
    if (n === 20) return 'GPIO 全端口合并';
    if (n >= 21 && n <= 44) return 'GPIO 端口 ' + (n - 21);
    if (n >= 53 && n <= 56) return 'CAN' + ((n - 53) >> 1) + ' 合并中断 ' + ((n - 53) & 1);
    if (n >= 57 && n <= 72) { var k = n - 57; return 'CAN' + (k >> 3) + ' 通道 ' + (k & 3) + ' 中断线 ' + ((k >> 2) & 1); }
    if (n >= 89 && n <= 95) return 'SCB' + (n - 88);
    return '请查 D1 Table 18';
  }

  $('l7-go').addEventListener('click', function () {
    var n = parseInt($('l7-idx').value, 10);
    var core = $('l7-core').value;
    var irq = parseInt($('l7-irq').value, 10);
    var pri = parseInt($('l7-pri').value, 10);
    var out = $('l7-out');
    var lines = [];
    if (!(n >= 0 && n <= 382)) { out.innerHTML = '<span class="bad">系统中断号应在 0–382 之间（D1 Table 18）。</span>'; return; }
    var isM0 = core === 'cm0';
    var maxPri = isM0 ? 3 : 7;
    var base = isM0 ? 0x40208000 : 0x4020A000;
    var other = isM0 ? 0x4020A000 : 0x40208000;
    var ok = true;
    lines.push('源：#' + n + '  ' + source(n));
    lines.push((isM0 ? 'CPUSS_CM0' : 'CPUSS_CM4') + '_SYSTEM_INT_CTL' + n + ' @ ' + hex(base + 4 * n) + ' = ' + hex(0x80000000 + irq));
    lines.push((isM0 ? 'CPUSS_CM4' : 'CPUSS_CM0') + '_SYSTEM_INT_CTL' + n + ' @ ' + hex(other + 4 * n) + ' 应保持 0x00000000');
    lines.push('CPU 异常号：' + (16 + irq) + '，向量偏移 ' + hex((16 + irq) * 4, 2));
    if (isM0 && irq < 2) { lines.push('<span class="bad">CM0+ 的 IRQ0/IRQ1 留给系统调用，应用不可用（D1 Table 19 脚注）。</span>'); ok = false; }
    if (!(pri >= 0 && pri <= maxPri)) { lines.push('<span class="bad">' + (isM0 ? 'CM0+' : 'CM4') + ' 的优先级范围是 0–' + maxPri + '。</span>'); ok = false; }
    else {
      var b = pri << (isM0 ? 6 : 5);
      lines.push('IPR 字节 = ' + hex(b, 2) + '，位于 IPR' + (irq >> 2) + ' 的 [' + ((irq & 3) * 8 + 7) + ':' + ((irq & 3) * 8) + ']');
    }
    lines.push('触发后读 ' + (isM0 ? 'CPUSS_CM0' : 'CPUSS_CM4') + '_INT' + irq + '_STATUS @ ' + hex((isM0 ? 0x40201100 : 0x40200100) + 4 * irq) + ' 预期 ' + hex(0x80000000 + n));
    if (ok) lines.push('<span class="ok">对账表已生成；同一 IRQ 上若有更小编号的源同时有效，会先报那个源。</span>');
    out.innerHTML = lines.join('\n');
  });
  $('l7-go').click();
})();
