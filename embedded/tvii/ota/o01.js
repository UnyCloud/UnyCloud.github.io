/* o01 交互实验室：活的 UML 状态机模拟器 & UDS 诊断仪控制台 */
(function () {
  'use strict';

  var stage = document.getElementById('o1-stage');
  if (!stage) return;

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* 构建可实时高亮的 UML 状态机 SVG */
  var STATES = [
    ['IDLE', 16, 22, 92, 42, 'IDLE', '空闲待命'],
    ['PREPARING', 142, 22, 108, 42, 'PREPARING', '擦除准备中'],
    ['WAIT_DOWNLOAD', 284, 22, 126, 42, 'WAIT_DOWNLOAD', '等待 $34'],
    ['DL_WAIT_BLOCK', 442, 22, 114, 42, 'DL_WAIT_BLOCK', '等 $36 块'],
    ['DL_COMPLETE', 442, 102, 114, 42, 'DL_COMPLETE', '收齐等 $37'],
    ['WAIT_VERIFY', 284, 102, 126, 42, 'WAIT_VERIFY', '等待 FF01'],
    ['WAIT_ACTIVATE', 142, 102, 108, 42, 'WAIT_ACTIVATE', '等待 $11 01'],
    ['ACTIVATING', 16, 102, 92, 42, 'ACTIVATING', '切 Bank 复位'],
    ['ABORTING', 214, 188, 164, 44, 'ABORTING', '清场回 IDLE']
  ];

  var EDGES = [
    ['e1', 'M108,43 L140,43'],
    ['e2', 'M250,43 L282,43'],
    ['e3', 'M410,43 L440,43'],
    ['e4', 'M499,64 L499,100'],
    ['e5', 'M442,123 L412,123'],
    ['e6', 'M284,123 L252,123'],
    ['e7', 'M142,123 L110,123'],
    ['eAbort', 'M296,144 L296,186'],
    ['eBack', 'M214,210 L62,210 L62,66']
  ];

  var nodeEls = {}, edgeEls = {};
  (function buildSvg() {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 572 252');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '交互式 OTA 主状态机图');
    svg.innerHTML =
      '<defs>' +
      '<marker id="o1m1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3ddbd9"/></marker>' +
      '<marker id="o1m2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#ff9f9f"/></marker>' +
      '</defs><rect width="572" height="252" fill="#0b1422"/>';

    EDGES.forEach(function (ed) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', ed[1]);
      p.setAttribute('class', 'edge');
      p.setAttribute('marker-end', 'url(#o1m1)');
      svg.appendChild(p);
      edgeEls[ed[0]] = p;
    });

    STATES.forEach(function (s) {
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'node idle');
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', s[1]); r.setAttribute('y', s[2]); r.setAttribute('width', s[3]); r.setAttribute('height', s[4]); r.setAttribute('rx', '8');
      var t1 = document.createElementNS(NS, 'text');
      t1.setAttribute('x', s[1] + s[3] / 2); t1.setAttribute('y', s[2] + 18);
      t1.setAttribute('text-anchor', 'middle'); t1.setAttribute('fill', '#eef7fc'); t1.setAttribute('font-size', '11'); t1.setAttribute('font-weight', '700');
      t1.textContent = s[5];
      var t2 = document.createElementNS(NS, 'text');
      t2.setAttribute('x', s[1] + s[3] / 2); t2.setAttribute('y', s[2] + 33);
      t2.setAttribute('text-anchor', 'middle'); t2.setAttribute('fill', '#97b2cc'); t2.setAttribute('font-size', '10');
      t2.textContent = s[6];
      g.appendChild(r); g.appendChild(t1); g.appendChild(t2);
      svg.appendChild(g);
      nodeEls[s[0]] = g;
    });
    stage.textContent = '';
    stage.appendChild(svg);
  })();

  /* 状态机运行上下文 */
  var TOTAL_BLOCKS = 3;
  var ctx = {};
  var logs = [];

  var kvBox = document.getElementById('o1-kv');
  var noteBox = document.getElementById('o1-note');
  var logBox = document.getElementById('o1-log');

  function addLog(cls, text) {
    logs.push({ cls: cls, text: text });
    if (logs.length > 24) logs.shift();
  }

  function resetAll(quiet) {
    ctx = {
      state: 'IDLE',
      bsc: 0,
      blocksDone: 0,
      verifyResult: 'NONE',
      activationSubmitted: false,
      lastEdge: '',
      lastErr: false,
      pill: '待命就绪',
      kind: '',
      note: '当前在 IDLE（空闲态）。请点击「① 发 31 01 FF 00」开始正规流程，或者故意先点「② 发 34」/「③ 发 36」试试看状态机怎么拦你！'
    };
    if (!quiet) {
      logs = [];
      addLog('l-dim', '[SM] 初始化完成：state=IDLE, verifyResult=NONE, BSC=0');
    }
    render();
  }

  function abortNow(reasonText, nrcText) {
    ctx.state = 'IDLE';
    ctx.bsc = 0;
    ctx.blocksDone = 0;
    ctx.verifyResult = 'NONE';
    ctx.activationSubmitted = false;
    ctx.lastEdge = 'eBack';
    ctx.lastErr = true;
    ctx.pill = 'ABORTING → IDLE';
    ctx.kind = 'err';
    ctx.note = reasonText + (nrcText ? '（响应 ' + nrcText + '）' : '（被 Dcm 取消，不应答）') + '。状态机经过 ABORTING 清空解包器与传输保护，现已安全退回 IDLE，可重新发起 FF00。';
    addLog('l-err', '[SM] ABORTING → 复位解包器/TransferGuard → 收敛回 IDLE');
  }

  function render() {
    Object.keys(nodeEls).forEach(function (k) {
      var cls = 'idle';
      if (k === ctx.state) cls = ctx.lastErr ? 'warn' : 'active';
      if (ctx.state === 'ACTIVATING' && k === 'ACTIVATING') cls = 'done';
      if (ctx.lastEdge === 'eBack' && k === 'ABORTING') cls = 'err';
      nodeEls[k].setAttribute('class', 'node ' + cls);
    });
    Object.keys(edgeEls).forEach(function (k) {
      var on = (k === ctx.lastEdge) || (ctx.lastEdge === 'eBack' && k === 'eAbort');
      edgeEls[k].setAttribute('class', 'edge' + (on ? (ctx.lastErr ? ' err' : ' flow') : ''));
      edgeEls[k].setAttribute('marker-end', (on && ctx.lastErr) ? 'url(#o1m2)' : 'url(#o1m1)');
    });

    kvBox.textContent = '';
    [
      ['当前状态', ctx.state, ctx.lastErr ? 'bad' : 'chg'],
      ['块进度 / BSC', ctx.blocksDone + '/' + TOTAL_BLOCKS + ' (BSC=' + ctx.bsc + ')', ''],
      ['verifyResult', ctx.verifyResult, ctx.verifyResult === 'PASS' ? 'ok' : (ctx.verifyResult === 'CHECK_NOK' ? 'bad' : '')],
      ['activationSubmitted', ctx.activationSubmitted ? 'TRUE (等确认)' : 'FALSE', ctx.activationSubmitted ? 'chg' : '']
    ].forEach(function (it) {
      var d = el('div', 'ota-kv ' + it[2]);
      d.appendChild(el('span', null, it[0]));
      d.appendChild(el('strong', null, it[1]));
      kvBox.appendChild(d);
    });

    noteBox.textContent = '';
    noteBox.appendChild(el('span', 'pill ' + ctx.kind, ctx.pill));
    noteBox.appendChild(document.createTextNode(ctx.note));

    logBox.textContent = '';
    logs.forEach(function (l) { logBox.appendChild(el('div', l.cls, l.text)); });
    logBox.scrollTop = logBox.scrollHeight;
  }

  /* 绑定控制台按钮 */
  document.getElementById('o1-ff00').addEventListener('click', function () {
    addLog('l-tx', '[TX] 31 01 FF 00 (Prepare)');
    if (ctx.state !== 'IDLE') {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x24 拒绝'; ctx.kind = 'err';
      ctx.note = '当前处于 ' + ctx.state + '，不是 IDLE！不允许中途重开准备流程，回复 7F 31 24（requestSequenceError）。';
      addLog('l-err', '[RX] 7F 31 24 (当前不在 IDLE)');
      render(); return;
    }
    ctx.state = 'WAIT_DOWNLOAD';
    ctx.lastEdge = 'e2'; ctx.lastErr = false; ctx.pill = 'FF00 准备完成'; ctx.kind = 'ok';
    ctx.note = '经 PREPARING 擦净非活动 Bank（期间若耗时则发 NRC 0x78 续命），计划返回 PASS！回 71 01 FF 00，进入 WAIT_DOWNLOAD。';
    addLog('l-dim', '[SM] IDLE → PREPARING → 擦除 Bank B 完成');
    addLog('l-rx', '[RX] 71 01 FF 00 → WAIT_DOWNLOAD');
    render();
  });

  document.getElementById('o1-34').addEventListener('click', function () {
    addLog('l-tx', '[TX] 34 00 44 [addr] [size]');
    if (ctx.state !== 'WAIT_DOWNLOAD') {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x24 拦下'; ctx.kind = 'err';
      ctx.note = '还没完成 FF00 准备（当前状态 ' + ctx.state + '）就发 $34？门都没有！铁面状态机直接甩出 7F 34 24（请求顺序错误）。';
      addLog('l-err', '[RX] 7F 34 24 (必须先走 FF00 到 WAIT_DOWNLOAD)');
      render(); return;
    }
    ctx.state = 'DL_WAIT_BLOCK';
    ctx.bsc = 0; ctx.blocksDone = 0;
    ctx.lastEdge = 'e3'; ctx.lastErr = false; ctx.pill = '$74 预约成功'; ctx.kind = 'ok';
    ctx.note = '复位 TransferGuard 与 PkgParser，约定单块上限 4093 B。回复 74 20 0F FF，进入 DOWNLOADING / DL_WAIT_BLOCK！请连发 3 块 $36 完成模拟下载。';
    addLog('l-rx', '[RX] 74 20 0F FF → DOWNLOADING (DL_WAIT_BLOCK)');
    render();
  });

  document.getElementById('o1-36-ok').addEventListener('click', function () {
    var nextBsc = ctx.bsc + 1;
    addLog('l-tx', '[TX] 36 0' + nextBsc + ' [新数据块]');
    if (ctx.state !== 'DL_WAIT_BLOCK') {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x24 拒绝'; ctx.kind = 'err';
      ctx.note = (ctx.state === 'DL_COMPLETE')
        ? '全部 3 块已经收齐进入 DL_COMPLETE，不接受新块！回复 7F 36 24，请发 $37 退出传输。'
        : '当前处于 ' + ctx.state + '，不在接收块状态！回复 7F 36 24。';
      addLog('l-err', '[RX] 7F 36 24');
      render(); return;
    }
    ctx.bsc = nextBsc;
    ctx.blocksDone++;
    if (ctx.blocksDone >= TOTAL_BLOCKS) {
      ctx.state = 'DL_COMPLETE';
      ctx.lastEdge = 'e4'; ctx.lastErr = false; ctx.pill = '整包收齐！'; ctx.kind = 'ok';
      ctx.note = '第 ' + ctx.blocksDone + '/' + TOTAL_BLOCKS + ' 块（尾块）解析并写入完毕！回 76 0' + ctx.bsc + '，子状态切换为 DL_COMPLETE，现在可以发 $37 了！';
      addLog('l-rx', '[RX] 76 0' + ctx.bsc + ' → DL_COMPLETE (pkgDone=TRUE)');
    } else {
      ctx.lastEdge = 'e3'; ctx.lastErr = false; ctx.pill = '块写入成功'; ctx.kind = '';
      ctx.note = '经过 DL_PROCESSING 解包并落盘第 ' + ctx.blocksDone + '/' + TOTAL_BLOCKS + ' 块，TransferGuard 记住 BSC=' + ctx.bsc + ' 并回复 76 0' + ctx.bsc + '，继续等待下一块。';
      addLog('l-rx', '[RX] 76 0' + ctx.bsc + ' (继续等待块 ' + (ctx.blocksDone + 1) + ')');
    }
    render();
  });

  document.getElementById('o1-36-dup').addEventListener('click', function () {
    if (ctx.bsc === 0 || (ctx.state !== 'DL_WAIT_BLOCK' && ctx.state !== 'DL_COMPLETE')) {
      addLog('l-tx', '[TX] 36 01 (模拟重传)');
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = '无法重传'; ctx.kind = 'err';
      ctx.note = '当前还没有已提交的上一块（或不在下载态），先发至少一块正常 $36 再测试重传保护！';
      addLog('l-err', '[RX] 7F 36 24');
      render(); return;
    }
    addLog('l-tx', '[TX] 36 0' + ctx.bsc + ' (重复发送上一块)');
    ctx.lastEdge = ''; ctx.lastErr = false; ctx.pill = '重传幂等保护！'; ctx.kind = 'ok';
    ctx.note = 'TransferGuard 发现 BSC=' + ctx.bsc + ' 等于刚提交的上一块！绝不重复写 Flash，直接返回缓存好的 76 0' + ctx.bsc + '，状态保持 ' + ctx.state + ' 不变！';
    addLog('l-rx', '[RX] 76 0' + ctx.bsc + ' (命中缓存，未重复写 Flash)');
    render();
  });

  document.getElementById('o1-36-jump').addEventListener('click', function () {
    var badBsc = ctx.bsc + 2;
    addLog('l-tx', '[TX] 36 0' + badBsc + ' (跳号！期望 0' + (ctx.bsc + 1) + ')');
    if (ctx.state !== 'DL_WAIT_BLOCK') {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x24'; ctx.kind = 'err';
      ctx.note = '不在 DL_WAIT_BLOCK，直接回 7F 36 24。';
      addLog('l-err', '[RX] 7F 36 24');
      render(); return;
    }
    addLog('l-err', '[RX] 7F 36 73 (wrongBlockSequenceCounter)');
    abortNow('触发 D3a：块序号跳号（期望 ' + (ctx.bsc + 1) + ' 却收到 ' + badBsc + '），不能静默漏掉一整块固件！', '7F 36 73');
    render();
  });

  document.getElementById('o1-37').addEventListener('click', function () {
    addLog('l-tx', '[TX] 37 (RequestTransferExit)');
    if (ctx.state !== 'DL_COMPLETE') {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x24 拒绝'; ctx.kind = 'err';
      ctx.note = (ctx.state === 'DL_WAIT_BLOCK')
        ? '触发 D3：才传了 ' + ctx.blocksDone + '/' + TOTAL_BLOCKS + ' 块，包还没收齐就想 $37 签收？回复 7F 37 24（注意不中止，可以接着补传剩余块）！'
        : '当前处于 ' + ctx.state + '，不允许 $37！回复 7F 37 24。';
      addLog('l-err', '[RX] 7F 37 24 (包未收齐或顺序错)');
      render(); return;
    }
    ctx.state = 'WAIT_VERIFY';
    ctx.lastEdge = 'e5'; ctx.lastErr = false; ctx.pill = '$77 退出下载'; ctx.kind = 'ok';
    ctx.note = '触发 D9：整包数据、外层校验和节点写入全部闭合！回正响应 77，主状态切到 WAIT_VERIFY，准备接受 FF01 质检。';
    addLog('l-rx', '[RX] 77 → WAIT_VERIFY');
    render();
  });

  function doVerify(pass) {
    addLog('l-tx', '[TX] 31 01 FF 01 (Verify: 模拟' + (pass ? '通过' : '篡改失败') + ')');
    if (ctx.state !== 'WAIT_VERIFY') {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x24'; ctx.kind = 'err';
      ctx.note = '当前处于 ' + ctx.state + '，必须先完成 $37 进入 WAIT_VERIFY 才能验签！回复 7F 31 24。';
      addLog('l-err', '[RX] 7F 31 24');
      render(); return;
    }
    ctx.state = 'WAIT_ACTIVATE';
    ctx.verifyResult = pass ? 'PASS' : 'CHECK_NOK';
    ctx.activationSubmitted = false;
    ctx.lastEdge = 'e6'; ctx.lastErr = !pass;
    ctx.pill = pass ? 'FF01 验签 PASS' : 'FF01 验签 NOK!';
    ctx.kind = pass ? 'ok' : 'err';
    ctx.note = pass
      ? '触发 T6→T7：HSM 验签通过并写入启动封印！verifyResult = PASS，进入 WAIT_ACTIVATE。现在发 $11 01 就能安全激活了！'
      : '触发 T6→T7：HSM 查出签名不匹配！verifyResult = CHECK_NOK，拒写封印。你现在试试强点「⑥ 发 11 01」，看状态机怎么拦死你！';
    addLog(pass ? 'l-rx' : 'l-warn', '[SM] VERIFYING → WAIT_ACTIVATE (verifyResult=' + ctx.verifyResult + ')');
    render();
  }
  document.getElementById('o1-ff01-ok').addEventListener('click', function () { doVerify(true); });
  document.getElementById('o1-ff01-nok').addEventListener('click', function () { doVerify(false); });

  document.getElementById('o1-11').addEventListener('click', function () {
    addLog('l-tx', '[TX] 11 01 (ECUReset: HardReset)');
    if (ctx.state === 'IDLE') {
      ctx.lastEdge = ''; ctx.lastErr = false; ctx.pill = '普通硬复位'; ctx.kind = '';
      ctx.note = '状态机在 IDLE（没有正在进行的 OTA），适配器放行常规硬复位：回 51 01 后走普通 BswM 复位，不切 Bank。';
      addLog('l-rx', '[RX] 51 01 (非 OTA 场景：普通硬复位)');
      render(); return;
    }
    if (ctx.state !== 'WAIT_ACTIVATE') {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x24 拦下'; ctx.kind = 'err';
      ctx.note = '当前处于 ' + ctx.state + '，升级还没走到 WAIT_ACTIVATE！回复 7F 11 24。';
      addLog('l-err', '[RX] 7F 11 24');
      render(); return;
    }
    if (ctx.verifyResult !== 'PASS' || ctx.activationSubmitted) {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = 'NRC 0x22 拦死!'; ctx.kind = 'err';
      ctx.note = ctx.verifyResult !== 'PASS'
        ? '触发 T8b：verifyResult = ' + ctx.verifyResult + '（不是 PASS）！绝对禁止激活未通过验签的镜像，甩出 7F 11 22！'
        : '触发 T8b：刚才已经提交过激活响应，正在等总线确认，拒绝重复触发！回 7F 11 22。';
      addLog('l-err', '[RX] 7F 11 22 (conditionsNotCorrect)');
      render(); return;
    }
    ctx.activationSubmitted = true;
    ctx.lastEdge = 'e7'; ctx.lastErr = false; ctx.pill = '已发 $51 01，等确认'; ctx.kind = '';
    ctx.note = '触发 T8：先置 activationSubmitted=TRUE 并发出正响应 51 01，但此时【还没切 Bank、还没复位】！请点「✓ $51 发送确认 OK」或「✗ $51 发送失败」看下一步！';
    addLog('l-rx', '[RX] 51 01 (已交给 Dcm 发送，等待 DCM_CONFIRMED_OK/NOK...)');
    render();
  });

  document.getElementById('o1-txok').addEventListener('click', function () {
    if (ctx.state !== 'WAIT_ACTIVATE' || !ctx.activationSubmitted) {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = '无待确认响应'; ctx.kind = 'err';
      ctx.note = '当前没有正在等待确认的 $51 01，先在 WAIT_ACTIVATE（验签 PASS）下点「⑥ 发 11 01」！';
      render(); return;
    }
    ctx.state = 'ACTIVATING';
    ctx.lastEdge = 'e7'; ctx.lastErr = false; ctx.pill = '切 Bank + 复位生效！'; ctx.kind = 'ok';
    ctx.note = '触发 T9：Dcm 回调 DCM_CONFIRMED_OK！确认诊断仪已收到 $51 01，状态机立刻切入 ACTIVATING，启动激活计划：复位从节点 → HSM 切换 Bank 映射 → 延时复位主控！';
    addLog('l-rx', '[DCM] DCM_CONFIRMED_OK → PostEvent(RESP_SENT, SENT)');
    addLog('l-rx', '[SM] 进入 ACTIVATING → 执行激活计划（切 Bank + 复位）！');
    render();
  });

  document.getElementById('o1-txnok').addEventListener('click', function () {
    if (ctx.state !== 'WAIT_ACTIVATE' || !ctx.activationSubmitted) {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = '无待确认响应'; ctx.kind = 'err';
      ctx.note = '当前没有正在等待确认的 $51 01。';
      render(); return;
    }
    ctx.activationSubmitted = false;
    ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = '发送失败可重发'; ctx.kind = '';
    ctx.note = '触发 T9b：Dcm 回调 DCM_CONFIRMED_NOK（总线干扰丢包）。状态机清掉 activationSubmitted，停在 WAIT_ACTIVATE，允许诊断仪再发一次 $11 01，刚才辛辛苦苦刷完的包全保住了！';
    addLog('l-warn', '[DCM] DCM_CONFIRMED_NOK → 清除提交标志，等待重发 11 01');
    render();
  });

  document.getElementById('o1-cancel').addEventListener('click', function () {
    addLog('l-warn', '[DCM] 触发 DCM_CANCEL（如会话超时 / NRC78 触顶）');
    if (ctx.state === 'IDLE' || ctx.state === 'ACTIVATING' || ctx.activationSubmitted) {
      ctx.lastEdge = ''; ctx.lastErr = true; ctx.pill = '忽略/不可中止'; ctx.kind = 'err';
      ctx.note = (ctx.state === 'IDLE')
        ? '当前本来就在 IDLE，无需中止。'
        : '已经进入激活确认/切 Bank 临界区，不再走普通中止路径！';
      render(); return;
    }
    abortNow('触发 T11：在 ' + ctx.state + ' 收到 DCM_CANCEL', '');
    render();
  });

  document.getElementById('o1-reset').addEventListener('click', function () { resetAll(false); });
  resetAll(false);
})();
