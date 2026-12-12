// m04 模拟寄存器沙盒：虚构的“教学端口 TP”，规则仿照 D2 的访问类型设计，不对应任何真实地址。
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('m4-lab')) return;

  var R, log, script, pc;
  var hex = function (v, n) { return '0x' + (v >>> 0).toString(16).toUpperCase().padStart(n || 8, '0'); };
  var bin8 = function (v) { return (v & 0xFF).toString(2).padStart(8, '0') + 'b'; };

  function reset() {
    R = { OUT: 0, INTR: 0, CTL: 0, LOCK: 3, resvBad: false };
    log = []; script = null; pc = 0;
  }

  function read(name) {
    switch (name) {
      case 'OUT': case 'OUT_SET': case 'OUT_CLR': return R.OUT;
      case 'INTR': return R.INTR;
      case 'CTL': return R.CTL;
      case 'LOCK': return R.LOCK;
    }
    return 0;
  }

  // 返回日志文本；width 不为 32 时按 MMIO 规则产生“总线错误”
  function write(name, v, width) {
    v = v >>> 0;
    if (width !== 32) return '<span class="bad">总线错误：TP 寄存器是 MMIO，只接受 32 位访问（' + width + ' 位写被拒绝，寄存器不变）</span>';
    switch (name) {
      case 'OUT': R.OUT = v & 0xFF; return 'TP_OUT ← ' + hex(v & 0xFF, 2);
      case 'OUT_SET': R.OUT = (R.OUT | v) & 0xFF; return 'TP_OUT_SET 写 ' + hex(v & 0xFF, 2) + ' → TP_OUT=' + hex(R.OUT, 2);
      case 'OUT_CLR': R.OUT = R.OUT & ~v & 0xFF; return 'TP_OUT_CLR 写 ' + hex(v & 0xFF, 2) + ' → TP_OUT=' + hex(R.OUT, 2);
      case 'INTR':
        var before = R.INTR; R.INTR = R.INTR & ~v & 0xFF;
        var cleared = before & v & 0xFF;
        return 'TP_INTR 写 ' + hex(v & 0xFF, 2) + '（RW1C）→ 清掉 ' + bin8(cleared) + '，现为 ' + bin8(R.INTR);
      case 'CTL':
        if (R.LOCK !== 0) return '<span class="bad">写被忽略：TP_LOCK=' + R.LOCK + '（未解锁），总线不报错，TP_CTL 仍为 ' + hex(R.CTL) + '</span>';
        R.CTL = v;
        if (v & 0x0000FFF0) { R.resvBad = true; return '<span class="bad">TP_CTL ← ' + hex(v) + '：保留位 [15:4] 被写 1，手册要求写 0，模型标记“结果未定义”</span>'; }
        R.resvBad = false; return 'TP_CTL ← ' + hex(v) + '（MODE=' + (v & 0xF) + '，ENABLE=' + (v >>> 31) + '）';
      case 'LOCK':
        var c = v & 3, old = R.LOCK;
        if (c === 1) R.LOCK &= ~1; else if (c === 2) R.LOCK &= ~2; else if (c === 3) R.LOCK = 3;
        return 'TP_LOCK 写 ' + c + ' → ' + old + ' 变为 ' + R.LOCK + (R.LOCK === 0 ? '（已解锁）' : '');
    }
    return '写入只读或未知寄存器，被忽略';
  }

  function edge(pin) {
    var was = (R.INTR >> pin) & 1;
    R.INTR |= (1 << pin);
    return '硬件：pin' + pin + ' 边沿 → TP_INTR 置位' + (was ? '（该位本来就是 1，两次事件合并为一次）' : '') + '，现为 ' + bin8(R.INTR);
  }

  // 场景脚本：每步 [说明, 函数返回日志]
  var tmp = {};
  var SCN = {
    w0xff: [
      ['pin0、pin2 先后来边沿', function () { return edge(0) + '\n' + edge(2); }],
      ['ISR 只处理了 pin0，却“清掉全部”写 0xFF', function () { return write('INTR', 0xFF, 32); }],
      ['结果', function () { return R.INTR === 0 ? '<span class="bad">pin2 的事件被清掉了，没有人处理它。手册：不建议写 0xFF 清全部原因（D2 第 1002 页）</span>' : ''; }]
    ],
    rmwor: [
      ['pin0、pin2 有事件', function () { return edge(0) + '\n' + edge(2); }],
      ['驱动写 INTR |= 0x01：先读', function () { tmp.v = read('INTR'); return '读 TP_INTR = ' + bin8(tmp.v); }],
      ['或上 0x01 后写回', function () { return write('INTR', tmp.v | 1, 32); }],
      ['结果', function () { return '<span class="bad">本想只清 pin0，读回的 pin2 的 1 也被写回去，等于把 pin2 一起清掉</span>'; }]
    ],
    readclr: [
      ['pin0 有事件', function () { return edge(0); }],
      ['ISR 读 INTR 存到 s', function () { tmp.s = read('INTR'); return 's = ' + bin8(tmp.s); }],
      ['处理期间 pin3 来边沿', function () { return edge(3); }],
      ['写回 s（只清读到的位）', function () { return write('INTR', tmp.s, 32); }],
      ['看结果', function () { return R.INTR & 8 ? '<span class="ok">pin3 保留，下一轮还能处理：写 0 对 RW1C 无作用</span>' : ''; }],
      ['再来：pin0 有事件，ISR 读 s', function () { var a = edge(0); tmp.s = read('INTR'); return a + '\ns = ' + bin8(tmp.s); }],
      ['处理期间 pin0 又来一次边沿', function () { return edge(0); }],
      ['写回 s', function () { return write('INTR', tmp.s, 32) + '\n<span class="bad">pin0 的第二次事件被合并：计数类应用会少计一次，“处理时重新读真实状态”的应用通常不受影响</span>'; }]
    ],
    outrace: [
      ['任务想置 bit1：先读 OUT', function () { tmp.t = read('OUT'); return '任务读 TP_OUT = ' + hex(tmp.t, 2); }],
      ['中断插入：对 OUT 做读-改-写置 bit0', function () { var v = read('OUT'); return '中断读 ' + hex(v, 2) + '，' + write('OUT', v | 1, 32); }],
      ['任务继续：用旧值或上 0x02 写回', function () { return write('OUT', tmp.t | 2, 32); }],
      ['结果', function () { return (R.OUT & 1) ? '' : '<span class="bad">bit0 被任务覆盖丢失：读-改-写窗口被插队</span>'; }]
    ],
    outset: [
      ['任务写 OUT_SET = 0x02', function () { return write('OUT_SET', 2, 32); }],
      ['中断写 OUT_SET = 0x01', function () { return write('OUT_SET', 1, 32); }],
      ['结果', function () { return R.OUT === 3 ? '<span class="ok">TP_OUT=0x03，两个修改都保留：单次写没有窗口</span>' : ''; }]
    ],
    resv: [
      ['解锁：写 LOCK=1', function () { return write('LOCK', 1, 32); }],
      ['再写 LOCK=2（第二次不同写入）', function () { return write('LOCK', 2, 32); }],
      ['偷懒写 CTL = 0xFFFF_FFF5', function () { return write('CTL', 0xFFFFFFF5, 32); }],
      ['改正：CTL = 0x8000_0005', function () { return write('CTL', 0x80000005, 32); }],
      ['上锁：写 LOCK=3', function () { return write('LOCK', 3, 32); }]
    ],
    width: [
      ['调试代码用字节指针写 CTL', function () { return write('CTL', 0x05, 8); }],
      ['改成整字访问（先解锁）', function () { return write('LOCK', 1, 32) + '\n' + write('LOCK', 2, 32) + '\n' + write('CTL', 0x80000005, 32) + '\n' + write('LOCK', 3, 32); }]
    ],
    lock: [
      ['LOCK=3 时直接写 CTL', function () { return write('CTL', 0x80000003, 32); }],
      ['写后读回比较', function () { var v = read('CTL'); return '读回 ' + hex(v) + (v !== 0x80000003 ? '：<span class="bad">与期望不符 → 去描述里找 ignored unless</span>' : ''); }],
      ['只写一次 LOCK=1', function () { return write('LOCK', 1, 32) + '（还没解锁）'; }],
      ['再写 LOCK=2', function () { return write('LOCK', 2, 32); }],
      ['再写 CTL 并读回', function () { return write('CTL', 0x80000003, 32) + '\n读回 ' + hex(read('CTL')); }],
      ['改完立即上锁', function () { return write('LOCK', 3, 32); }]
    ]
  };

  function render() {
    $('m4-state').textContent =
      'TP_OUT  = ' + hex(R.OUT, 2) + '  (' + bin8(R.OUT) + ')\n' +
      'TP_INTR = ' + hex(R.INTR, 2) + '  (' + bin8(R.INTR) + ')\n' +
      'TP_CTL  = ' + hex(R.CTL) + (R.resvBad ? '  ← 保留位非 0' : '') + '\n' +
      'TP_LOCK = ' + R.LOCK + (R.LOCK ? '（锁住）' : '（已解锁）') +
      (script ? '\n场景进度：' + pc + ' / ' + script.length + (pc < script.length ? '，下一步：' + script[pc][0] : '，已结束') : '');
    $('m4-log').innerHTML = log.slice(-14).join('\n') || '（日志为空：选一个场景并点“载入场景”，或手动读写）';
  }
  function push(s) { log.push(s); }

  $('m4-load').addEventListener('click', function () {
    reset(); script = SCN[$('m4-scn').value]; pc = 0; push('—— 载入场景：' + $('m4-scn').selectedOptions[0].textContent + ' ——'); render();
  });
  $('m4-step').addEventListener('click', function () {
    if (!script) { push('请先载入场景'); render(); return; }
    if (pc >= script.length) { push('场景已结束，可复位或换一个场景'); render(); return; }
    var st = script[pc++]; push('第 ' + pc + ' 步 · ' + st[0] + '\n  ' + st[1]().replace(/\n/g, '\n  ')); render();
  });
  $('m4-reset').addEventListener('click', function () { reset(); push('已复位：OUT=0、INTR=0、CTL=0、LOCK=3'); render(); });
  $('m4-wr').addEventListener('click', function () {
    var v = parseInt($('m4-val').value, 16);
    if (isNaN(v)) v = parseInt($('m4-val').value, 10);
    if (isNaN(v)) { push('<span class="bad">值无法解析</span>'); render(); return; }
    push('手动：' + write($('m4-reg').value, v, parseInt($('m4-w').value, 10))); render();
  });
  $('m4-rd').addEventListener('click', function () {
    var w = parseInt($('m4-w').value, 10), n = $('m4-reg').value;
    push(w !== 32 ? '<span class="bad">总线错误：' + w + ' 位读 MMIO</span>' : '手动：读 TP_' + n + ' = ' + hex(read(n)) + (n === 'OUT_SET' || n === 'OUT_CLR' ? '（读出等于 TP_OUT）' : ''));
    render();
  });
  $('m4-edge').addEventListener('click', function () { push(edge(parseInt($('m4-pin').value, 10))); render(); });

  reset(); render();
})();
