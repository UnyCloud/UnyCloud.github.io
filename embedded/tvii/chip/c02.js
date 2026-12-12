// c02 IPC 往返纸面模拟：一个 IPC 通道（n=3）+ 两个中断结构（0→CM0+，1→CM4）。只是教学模型。
(function () {
  var lab = document.getElementById('ipc-lab');
  if (!lab) return;
  lab.hidden = false;
  var sel = document.getElementById('ipc-scenario');
  var out = document.getElementById('ipc-state');
  var log = document.getElementById('ipc-log');
  var st, i;

  function hex(v, w) { var s = (v >>> 0).toString(16).toUpperCase(); while (s.length < w) s = '0' + s; return '0x' + s; }
  function fresh() {
    return { acq: false, ms: null, d0: 0, d1: 0, intr: [0, 0], mask: [0x00080000, 0x00000008], cm0got: null, lost: false };
  }
  function acquire(who, ms) {
    if (!st.acq) { st.acq = true; st.ms = ms; return who + ' 读 ACQUIRE → SUCCESS=1，拿到锁（MS=' + ms + '）'; }
    return who + ' 读 ACQUIRE → SUCCESS=0，锁被 MS=' + st.ms + ' 持有';
  }
  function render() {
    var lines = [];
    lines.push('通道 3  LOCK_STATUS.ACQUIRED=' + (st.acq ? 1 : 0) + (st.acq ? '  MS=' + st.ms : '') + '   DATA0=' + hex(st.d0, 8) + '  DATA1=' + hex(st.d1, 8));
    lines.push('中断结构 0（→CM0+）INTR=' + hex(st.intr[0], 8) + '  MASK=' + hex(st.mask[0], 8) + '  MASKED=' + hex(st.intr[0] & st.mask[0], 8));
    lines.push('中断结构 1（→CM4） INTR=' + hex(st.intr[1], 8) + '  MASK=' + hex(st.mask[1], 8) + '  MASKED=' + hex(st.intr[1] & st.mask[1], 8));
    out.textContent = lines.join('\n');
  }
  var N = 1 << 3;           // RELEASE[3]
  var NOT = (1 << 3) << 16; // NOTIFY[3]
  var steps = {
    normal: [
      function () { return acquire('CM4', 14); },
      function () { st.d0 = 0x0000A5A5; st.d1 = 0x08004000; return 'CM4 写 DATA0=请求码、DATA1=共享缓冲区指针（假想值）'; },
      function () { st.intr[0] |= NOT; return 'CM4 写 NOTIFY=0x01 → 中断结构 0 的 NOTIFY[3] 置 1，CM0+ 进中断'; },
      function () { st.cm0got = st.d0; return 'CM0+ 读 MASKED=' + hex(st.intr[0] & st.mask[0], 8) + ' → 通道 3；读 DATA0=' + hex(st.d0, 8); },
      function () { st.intr[0] &= ~NOT; return 'CM0+ 向 INTR 只写 0x00080000，清掉 NOTIFY[3]（RW1C）'; },
      function () { st.acq = false; st.ms = null; st.intr[1] |= N; return 'CM0+ 处理完，写 RELEASE=0x02 → 释放锁，中断结构 1 的 RELEASE[3] 置 1，CM4 进中断'; },
      function () { st.intr[1] &= ~N; return 'CM4 写 0x00000008 清 RELEASE[3]，确认往返完成 ✓'; }
    ],
    race: [
      function () { return acquire('CM0+', 0) + '（CM0+ 的读先到达仲裁）'; },
      function () { return acquire('CM4', 14) + ' —— 硬件保证只有一个赢家'; },
      function () { st.acq = false; st.ms = null; return 'CM0+ 用完，写 RELEASE=0x00（只释放，不发事件）'; },
      function () { return acquire('CM4', 14) + ' —— 重试成功'; }
    ],
    nolock: [
      function () { return acquire('CM4', 14); },
      function () { st.d0 = 0x11111111; return 'CM4 写 DATA0=0x11111111'; },
      function () { st.d0 = 0x22222222; return 'CM0+ 没拿锁，直接写 DATA0=0x22222222 —— 写入成功，硬件不报错 ✗'; },
      function () { return 'CM4 以为 DATA0 还是 0x11111111，实际是 ' + hex(st.d0, 8) + '。锁不保护数据寄存器，只能靠软件约定'; }
    ],
    rmw: [
      function () { st.intr[0] |= NOT | (NOT << 4); st.mask[0] |= (NOT << 4); return '通道 3 和通道 7 几乎同时通知 CM0+：NOTIFY[3]、NOTIFY[7] 都为 1'; },
      function () { return 'CM0+ 进中断，先处理通道 3。读 INTR=' + hex(st.intr[0], 8); },
      function () { var v = st.intr[0]; st.intr[0] &= ~v; st.lost = true; return 'CM0+ 用读-改-写：把读到的 ' + hex(v, 8) + ' 整体写回清除 → NOTIFY[7] 也被清掉 ✗'; },
      function () { return '中断返回后不再触发，通道 7 的消息无人处理（丢事件）。正确做法：只写 0x00080000'; }
    ]
  };
  function reset() { st = fresh(); i = 0; log.textContent = ''; render(); }
  function step() {
    var list = steps[sel.value];
    if (i >= list.length) { log.textContent += '\n（本场景结束，点“从头再来”）'; return; }
    var msg = list[i](); i++;
    log.textContent += (log.textContent ? '\n' : '') + i + '. ' + msg;
    render();
  }
  document.getElementById('ipc-step').addEventListener('click', step);
  document.getElementById('ipc-reset').addEventListener('click', reset);
  sel.addEventListener('change', reset);
  reset();
})();
