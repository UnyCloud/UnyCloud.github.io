/* a10 交互实验：SCB4 上 Flash 长读与 SBC 短请求的作业调度时间线。纯纸面计算，数值为假想。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function num(id, d) { var v = parseFloat($(id).value); return isFinite(v) && v >= 0 ? v : d; }
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }

  function run() {
    var out = $('a10-out');
    if (!out) return;
    var total = parseInt($('a10-total').value, 10);
    var mode = $('a10-mode').value;
    var seg = parseInt($('a10-seg').value, 10);
    var clk = parseFloat($('a10-clk').value);
    var ovh = num('a10-ovh', 10);
    var rr = num('a10-rr', 20);
    var tr = num('a10-tr', 1000);
    var tb = 8 / clk;               // 每字节 µs
    var CMD = 4;                    // 读命令 + 3 字节地址
    var sbcDur = 2 * tb + ovh;
    var lines = [];
    var segs = [];
    if (mode === 'A') { segs = [total]; }
    else {
      var n = Math.ceil(total / seg);
      for (var i = 0; i < n; i++) segs.push(Math.min(seg, total - i * seg));
    }
    var t = 0, sbcStart = null, ev = [];
    for (var k = 0; k < segs.length; k++) {
      // 段开始前：若 SBC 已到达且尚未服务，它在作业边界先得到总线
      if (sbcStart === null && tr <= t) { sbcStart = t; ev.push('SBC 作业 ' + f1(t) + '–' + f1(t + sbcDur) + ' µs'); t += sbcDur; }
      var d = (CMD + segs[k]) * tb + ovh;
      ev.push('Flash 作业 ' + (k + 1) + '（' + segs[k] + ' 字节）' + f1(t) + '–' + f1(t + d) + ' µs');
      var end = t + d;
      if (k === segs.length - 1) { t = end; break; }
      if (mode === 'B') {
        // 先调度后通知：结束时刻 SBC 若已排队则立即上；下一段在 end + rr 才被请求
        var next = end + rr;
        if (sbcStart === null && tr <= end) { sbcStart = end; ev.push('SBC 作业 ' + f1(end) + '–' + f1(end + sbcDur) + ' µs'); next = Math.max(next, end + sbcDur); }
        else if (sbcStart === null && tr < next) { sbcStart = tr; ev.push('SBC 作业 ' + f1(tr) + '–' + f1(tr + sbcDur) + ' µs（总线空闲）'); next = Math.max(next, tr + sbcDur); }
        t = next;
      } else {
        // A 只有一段；C 在作业边界让出给更高优先级
        t = end;
      }
    }
    if (sbcStart === null) { sbcStart = Math.max(t, tr); ev.push('SBC 作业 ' + f1(sbcStart) + '–' + f1(sbcStart + sbcDur) + ' µs'); }
    var finish = t;
    var wait = sbcStart - tr;
    lines.push('每字节 ' + f1(tb) + ' µs；SBC 作业 ' + f1(sbcDur) + ' µs；作业数 ' + segs.length);
    var show = ev.length > 12 ? ev.slice(0, 6).concat(['…（省略 ' + (ev.length - 9) + ' 行）'], ev.slice(-3)) : ev;
    lines = lines.concat(show);
    lines.push('');
    lines.push('SBC 等待：' + f1(wait) + ' µs（请求于 ' + f1(tr) + ' µs）');
    lines.push('Flash 完成：' + f1(finish) + ' µs；命令开销 ' + (segs.length * CMD) + ' 字节');
    if (mode === 'C') lines.push('可中断序列需要 ' + segs.length + ' 个命令通道 + ' + segs.length + ' 个数据通道（EB 指针不能共用），并打开 SpiInterruptibleSeqAllowed。');
    if (mode === 'B') lines.push('上层需发起 ' + segs.length + ' 次 Spi_AsyncTransmit；每段之间总线空闲 ' + f1(rr) + ' µs。');
    if (mode === 'A' && tr < finish) lines.push('不可中断：SBC 必须等整个作业结束。');
    out.textContent = lines.join('\n');
  }

  function init() {
    ['a10-total', 'a10-mode', 'a10-seg', 'a10-clk', 'a10-ovh', 'a10-rr', 'a10-tr'].forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('change', run); el.addEventListener('input', run); }
    });
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
