/* o03 交互实验室：Drive 调度器、1对4扇出与调用栈深度动画机 */
(function () {
  'use strict';

  var stage = document.getElementById('o3-stage');
  if (!stage) return;

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* 绘制 1 对 4 扇出动画舞台 */
  var nodeEls = {}, edgeEls = {};
  (function buildSvg() {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 420 220');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '1 对 4 扇出调度动画舞台');
    svg.innerHTML =
      '<defs><marker id="o3m1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3ddbd9"/></marker>' +
      '<marker id="o3m2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#ff9f9f"/></marker></defs>' +
      '<rect width="420" height="220" fill="#0b1422"/>';

    var edges = [
      ['e0', 'M210,72 L56,138'],
      ['e1', 'M210,72 L158,138'],
      ['e2', 'M210,72 L262,138'],
      ['e3', 'M210,72 L364,138']
    ];
    edges.forEach(function (ed) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', ed[1]);
      p.setAttribute('class', 'edge');
      p.setAttribute('marker-end', 'url(#o3m1)');
      svg.appendChild(p);
      edgeEls[ed[0]] = p;
    });

    var boxes = [
      ['dr', 105, 16, 210, 54, 'DownloadRouter.Drive()', 'blockBuf 零拷贝切片'],
      ['s0', 14, 140, 84, 58, '从节点 S1', '待写入'],
      ['s1', 116, 140, 84, 58, '从节点 S2', '待写入'],
      ['s2', 220, 140, 84, 58, '从节点 S3', '待写入'],
      ['s3', 322, 140, 84, 58, '从节点 S4', '待写入']
    ];
    boxes.forEach(function (b) {
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'node idle');
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', b[1]); r.setAttribute('y', b[2]); r.setAttribute('width', b[3]); r.setAttribute('height', b[4]); r.setAttribute('rx', '8');
      var t1 = document.createElementNS(NS, 'text');
      t1.setAttribute('x', b[1] + b[3] / 2); t1.setAttribute('y', b[2] + 24);
      t1.setAttribute('text-anchor', 'middle'); t1.setAttribute('fill', '#eef7fc'); t1.setAttribute('font-size', '11.5'); t1.setAttribute('font-weight', '700');
      t1.textContent = b[5];
      var t2 = document.createElementNS(NS, 'text');
      t2.setAttribute('x', b[1] + b[3] / 2); t2.setAttribute('y', b[2] + 44);
      t2.setAttribute('text-anchor', 'middle'); t2.setAttribute('fill', '#97b2cc'); t2.setAttribute('font-size', '10');
      t2.textContent = b[6];
      g.appendChild(r); g.appendChild(t1); g.appendChild(t2);
      svg.appendChild(g);
      nodeEls[b[0]] = { g: g, t2: t2 };
    });

    stage.textContent = '';
    stage.appendChild(svg);
  })();

  var kvBox = document.getElementById('o3-kv');
  var stackBox = document.getElementById('o3-stack');
  var noteBox = document.getElementById('o3-note');
  var btnStep = document.getElementById('o3-step');
  var btnIrq = document.getElementById('o3-irq');

  var mode = 'sync'; /* naive | sync | async | fail */
  var fanIdx = 0;    /* 0..4 */
  var phase = 'IDLE'; /* IDLE | IN_WRITE | LATCHED | WAITING_IRQ | DONE | ERROR */
  var driving = false;
  var stack = [];
  var maxDepth = 0;
  var nodeStates = ['idle', 'idle', 'idle', 'idle'];

  function reset(newMode) {
    if (newMode) mode = newMode;
    fanIdx = 0;
    phase = 'IDLE';
    driving = false;
    stack = ['Dcm_MainFunction()'];
    maxDepth = 1;
    nodeStates = ['idle', 'idle', 'idle', 'idle'];

    ['naive', 'sync', 'async', 'fail'].forEach(function (m) {
      document.getElementById('o3-m-' + m).classList.toggle('active', mode === m);
    });
    btnIrq.disabled = true;
    btnStep.disabled = false;

    var intro = {
      naive: '⚠️ 危险对比模式：去掉 driving 标志！点击「推进微步 ▶」，亲眼看同步回调如何让函数调用栈一层层无限叠高直至违反 MISRA 17.2！',
      sync: '✅ 安全同步模式：启用 driving 锁存！点击「推进微步 ▶」，看 OnJobDone 如何只写 doneLatched 就立刻退栈，栈深死守 3 层！',
      async: '✅ 异步真硬件模式：点击「推进微步 ▶」启动 S1 的 SPI 写入并退栈释放 CPU，再点击「🔔 触发硬件异步完成回调」唤醒 Drive 写下一节点！',
      fail: '⚡ 故障拦截模式：模拟写到第 2 个从节点 S2 时硬件返回错误，观察路由器立刻停止 S3/S4 扇出并向上报 NRC 0x72！'
    };
    render('实验就绪', '', intro[mode]);
  }

  function render(pill, kind, note) {
    maxDepth = Math.max(maxDepth, stack.length);

    nodeEls.dr.g.setAttribute('class', 'node ' + (phase === 'ERROR' ? 'err' : (phase === 'DONE' ? 'done' : (driving ? 'active' : 'idle'))));
    for (var i = 0; i < 4; i++) {
      nodeEls['s' + i].g.setAttribute('class', 'node ' + nodeStates[i]);
      nodeEls['s' + i].t2.textContent =
        nodeStates[i] === 'done' ? '✓ 写入完成' :
        nodeStates[i] === 'active' ? '写入中...' :
        nodeStates[i] === 'err' ? '✗ 写入失败!' : '待写入';
      var activeEdge = (i === fanIdx && (phase === 'IN_WRITE' || phase === 'WAITING_IRQ' || phase === 'ERROR'));
      edgeEls['e' + i].setAttribute('class', 'edge' + (activeEdge ? (phase === 'ERROR' ? ' err' : ' flow') : ''));
      edgeEls['e' + i].setAttribute('marker-end', (activeEdge && phase === 'ERROR') ? 'url(#o3m2)' : 'url(#o3m1)');
    }

    kvBox.textContent = '';
    [
      ['fanoutIdx', fanIdx + ' / 4', ''],
      ['driving 旗子', driving ? 'TRUE (正在驱动)' : 'FALSE (空闲)', driving ? 'chg' : ''],
      ['峰值栈深度', maxDepth + ' 层' + (maxDepth >= 7 ? ' ⚠️ 爆栈风险!' : ' ✓ 安全'), maxDepth >= 7 ? 'bad' : 'ok']
    ].forEach(function (it) {
      var d = el('div', 'ota-kv ' + it[2]);
      d.appendChild(el('span', null, it[0]));
      d.appendChild(el('strong', null, it[1]));
      kvBox.appendChild(d);
    });

    stackBox.textContent = '';
    if (stack.length === 0) {
      stackBox.appendChild(el('div', 'stack-frame', '（主循环空闲，CPU 去做别的任务）'));
    } else {
      stack.forEach(function (frame, idx) {
        var isTop = idx === stack.length - 1;
        var isBoom = mode === 'naive' && stack.length >= 7;
        stackBox.appendChild(el('div', 'stack-frame' + (isBoom ? ' boom' : (isTop ? ' top' : '')), '[' + (idx + 1) + '] ' + frame));
      });
    }

    noteBox.textContent = '';
    noteBox.appendChild(el('span', 'pill ' + kind, pill));
    noteBox.appendChild(document.createTextNode(note));
  }

  btnStep.addEventListener('click', function () {
    if (phase === 'DONE' || phase === 'ERROR') {
      render(phase === 'DONE' ? '扇出完成' : '已报错中止', phase === 'DONE' ? 'ok' : 'err', '本轮演示已结束，请点「⟲ 重置实验」或切换其他模式对比！');
      return;
    }

    if (mode === 'naive') {
      if (phase === 'IDLE') {
        driving = true;
        stack.push('Drive()');
        stack.push('Node_Write(S1)');
        nodeStates[0] = 'active';
        phase = 'IN_WRITE';
        render('开始写 S1', '', 'Drive() 调用同步驱动 Node_Write(S1)，此时函数还没返回……');
      } else if (phase === 'IN_WRITE') {
        nodeStates[fanIdx] = 'done';
        stack.push('OnJobDone(S' + (fanIdx + 1) + ', OK)');
        fanIdx++;
        if (fanIdx >= 4) {
          phase = 'DONE'; driving = false;
          render('⚠️ 栈深飙到 ' + stack.length + ' 层！', 'err', '看到右边通红的调用栈了吗！仅仅扇出 4 个节点就递归嵌套了 ' + stack.length + ' 层栈帧！如果一块数据有几十个分段，车规 MCU 的栈当场炸毁！');
        } else {
          stack.push('Drive() [递归第 ' + fanIdx + ' 次!]');
          stack.push('Node_Write(S' + (fanIdx + 1) + ')');
          nodeStates[fanIdx] = 'active';
          render('⚠️ 递归嵌套！栈深=' + stack.length, 'err', '没有 driving 保护：S' + fanIdx + ' 的同步回调 OnJobDone 直接又调用了 Drive() → Node_Write(S' + (fanIdx + 1) + ')，上一层函数全压在栈底退不出去！');
        }
      }
      return;
    }

    if (mode === 'sync' || mode === 'fail') {
      if (phase === 'IDLE') {
        driving = true;
        stack = ['Dcm_MainFunction()', 'Drive() [driving=TRUE]', 'Node_Write(S1)'];
        nodeStates[0] = 'active';
        phase = 'IN_WRITE';
        render('置 driving=TRUE，写 S1', '', 'Drive() 先立起 driving=TRUE 旗子，进入 while 循环，发出第 1 个节点写入 Node_Write(S1)。');
      } else if (phase === 'IN_WRITE') {
        if (mode === 'fail' && fanIdx === 1) {
          nodeStates[1] = 'err';
          phase = 'ERROR';
          driving = false;
          stack = ['Dcm_MainFunction()', 'SM_ReportResult(NRC 0x72)'];
          render('S2 写入失败，立即中止！', 'err', '从节点 S2 返回 WRITE_FAIL！路由器立刻终止扇出（不再写 S3/S4），清零 driving，向主状态机上报 NRC 0x72 并进入 ABORTING！');
          return;
        }
        nodeStates[fanIdx] = 'done';
        stack = ['Dcm_MainFunction()', 'Drive() [driving=TRUE]', 'OnJobDone(S' + (fanIdx + 1) + ') → 锁存后立刻return!'];
        phase = 'LATCHED';
        render('同步回调被锁存！', 'ok', 'S' + (fanIdx + 1) + ' 同步回调了 OnJobDone！它一眼看到 driving==TRUE，绝不递归，只把结果写进 doneLatched 立刻 return！');
      } else if (phase === 'LATCHED') {
        fanIdx++;
        if (fanIdx >= 4) {
          phase = 'DONE'; driving = false;
          stack = ['Dcm_MainFunction()'];
          render('4 节点全完，栈深恒定 3 层！', 'ok', 'while 循环读完最后一个锁存结果，4 个从节点全部写完！置 driving=FALSE 干净退出，峰值栈深只有 3 层，零递归完美通过 MISRA 17.2！');
        } else {
          stack = ['Dcm_MainFunction()', 'Drive() [driving=TRUE]', 'Node_Write(S' + (fanIdx + 1) + ')'];
          nodeStates[fanIdx] = 'active';
          phase = 'IN_WRITE';
          render('while 迭代写 S' + (fanIdx + 1), '', 'OnJobDone 退栈回到外层 while 循环，读到 doneLatched，继续发下一个从节点 S' + (fanIdx + 1) + '——栈深依然只有 3 层！');
        }
      }
      return;
    }

    if (mode === 'async') {
      if (phase === 'IDLE') {
        driving = false;
        nodeStates[fanIdx] = 'active';
        phase = 'WAITING_IRQ';
        stack = [];
        btnStep.disabled = true;
        btnIrq.disabled = false;
        render('已发 S' + (fanIdx + 1) + '，退栈释放 CPU！', '', 'Drive() 把 S' + (fanIdx + 1) + ' 的写命令丢给异步 SPI/Flash 硬件后，收到 PENDING，立刻把 driving 清回 FALSE 并完全退出调用栈！现在点「🔔 触发硬件异步完成回调」模拟 3ms 后硬件干完活！');
      }
    }
  });

  btnIrq.addEventListener('click', function () {
    if (phase !== 'WAITING_IRQ') return;
    nodeStates[fanIdx] = 'done';
    fanIdx++;
    btnIrq.disabled = true;
    btnStep.disabled = false;
    if (fanIdx >= 4) {
      phase = 'DONE';
      stack = ['ISR/MainLoop', 'OnJobDone(S4)', 'Drive() → 4 节点全部收官!'];
      render('异步扇出全部完成！', 'ok', 'S4 硬件完成回调触发 OnJobDone！它看到 driving==FALSE，于是重新唤醒 Drive() 汇总完成，向状态机报告本块写入成功！');
    } else {
      phase = 'IDLE';
      stack = ['ISR/MainLoop', 'OnJobDone(S' + fanIdx + ') → 唤醒 Drive()'];
      render('硬件回调唤醒下一节点！', 'ok', 'S' + fanIdx + ' 异步完成！OnJobDone 看到 driving==FALSE，唤醒 Drive() 准备启动 S' + (fanIdx + 1) + '。请继续点「推进微步 ▶」！');
    }
  });

  document.getElementById('o3-m-naive').addEventListener('click', function () { reset('naive'); });
  document.getElementById('o3-m-sync').addEventListener('click', function () { reset('sync'); });
  document.getElementById('o3-m-async').addEventListener('click', function () { reset('async'); });
  document.getElementById('o3-m-fail').addEventListener('click', function () { reset('fail'); });
  document.getElementById('o3-reset').addEventListener('click', function () { reset(); });

  reset('sync');
})();
