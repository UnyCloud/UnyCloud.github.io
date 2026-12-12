/* o00 交互剧场：车载 OTA 全生命周期动态演播室（纯原生 JS，无外部依赖） */
(function () {
  'use strict';

  var stage = document.getElementById('o0-stage');
  if (!stage) return;

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* 构建可动态变色的交互 SVG 舞台 */
  function buildStage() {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 540 315');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'OTA 全生命周期动画舞台');

    var defs = document.createElementNS(NS, 'defs');
    defs.innerHTML =
      '<marker id="o0m1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3ddbd9"/></marker>' +
      '<marker id="o0m2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#ff9f9f"/></marker>';
    svg.appendChild(defs);

    var bg = document.createElementNS(NS, 'rect');
    bg.setAttribute('width', '540'); bg.setAttribute('height', '315'); bg.setAttribute('fill', '#0b1422');
    svg.appendChild(bg);

    var edges = {
      eDiag: 'M118,62 L176,62',
      eSmDr: 'M242,96 L242,134',
      eDrBank: 'M304,166 L364,166',
      eDrNode: 'M242,198 L242,238',
      eCm0: 'M364,74 L308,74'
    };
    var edgeEls = {};
    Object.keys(edges).forEach(function (k) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', edges[k]);
      p.setAttribute('class', 'edge');
      p.setAttribute('marker-end', 'url(#o0m1)');
      svg.appendChild(p);
      edgeEls[k] = p;
    });

    var nodes = [
      ['diag', 14, 28, 104, 68, '诊断仪', 'UDS 主站'],
      ['sm', 178, 28, 128, 68, '主状态机', 'Dcm + SM'],
      ['cm0', 366, 28, 160, 68, 'CM0+ / HSM', '擦写 · 验签 · 切 Bank'],
      ['dr', 178, 136, 128, 62, '解包与路由', 'L1→L2→L3'],
      ['bankA', 366, 124, 160, 44, 'Bank A (运行中)', '旧版本 v1.0'],
      ['bankB', 366, 178, 160, 44, 'Bank B (待写)', '空闲 / 擦除'],
      ['nodes', 146, 240, 210, 58, '片外从节点 1 ~ 4', '蓝牙 / 射频 / 扇出目标'],
      ['sbc', 14, 136, 104, 86, 'CAN FD SBC', '供电 + 看门狗']
    ];
    var nodeEls = {};
    nodes.forEach(function (n) {
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'node idle');
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', n[1]); r.setAttribute('y', n[2]); r.setAttribute('width', n[3]); r.setAttribute('height', n[4]); r.setAttribute('rx', '8');
      var t1 = document.createElementNS(NS, 'text');
      t1.setAttribute('x', n[1] + n[3] / 2); t1.setAttribute('y', n[2] + (n[4] < 50 ? 19 : 28));
      t1.setAttribute('text-anchor', 'middle'); t1.setAttribute('fill', '#edf6fc'); t1.setAttribute('font-size', '12.5'); t1.setAttribute('font-weight', '700');
      t1.textContent = n[5];
      var t2 = document.createElementNS(NS, 'text');
      t2.setAttribute('x', n[1] + n[3] / 2); t2.setAttribute('y', n[2] + (n[4] < 50 ? 36 : 48));
      t2.setAttribute('text-anchor', 'middle'); t2.setAttribute('fill', '#9fb8d1'); t2.setAttribute('font-size', '11');
      t2.textContent = n[6];
      g.appendChild(r); g.appendChild(t1); g.appendChild(t2);
      svg.appendChild(g);
      nodeEls[n[0]] = { g: g, t1: t1, t2: t2 };
    });

    /* Bank B 写入进度条 */
    var barBg = document.createElementNS(NS, 'rect');
    barBg.setAttribute('x', '374'); barBg.setAttribute('y', '213'); barBg.setAttribute('width', '144'); barBg.setAttribute('height', '5'); barBg.setAttribute('rx', '2'); barBg.setAttribute('fill', '#192a40');
    var barFg = document.createElementNS(NS, 'rect');
    barFg.setAttribute('x', '374'); barFg.setAttribute('y', '213'); barFg.setAttribute('width', '0'); barFg.setAttribute('height', '5'); barFg.setAttribute('rx', '2'); barFg.setAttribute('fill', '#3ddbd9');
    barFg.style.transition = 'width .35s';
    svg.appendChild(barBg); svg.appendChild(barFg);

    stage.textContent = '';
    stage.appendChild(svg);
    return { nodes: nodeEls, edges: edgeEls, bar: barFg };
  }

  var ui = buildStage();

  var SCENARIOS = {
    ok: [
      {
        seg: '0. 空闲', state: 'IDLE', uds: '—', bank: 'Bank A 运行 v1.0', progress: 0,
        active: { bankA: 'done', sbc: 'done' }, edges: {},
        labels: { bankA: ['Bank A (活动)', '运行 v1.0'], bankB: ['Bank B (非活动)', '残留旧数据'] },
        pill: '空闲待命', kind: '',
        note: '系统正常运行在 Bank A（0x1000_0000），SBC 持续供电并监控看门狗。OTA 主状态机在 IDLE 等候诊断仪发号施令。',
        log: ['[SYS] 上电启动完毕，当前活动视图 = Bank A (v1.0)']
      },
      {
        seg: '1. 准备擦除', state: 'PREPARING', uds: 'TX: 31 01 FF 00 → RX: 71 01 FF 00', bank: 'Bank B 已擦净', progress: 0,
        active: { diag: 'active', sm: 'active', cm0: 'active', bankA: 'done', bankB: 'warn', sbc: 'done' },
        edges: { eDiag: 'flow', eCm0: 'flow' },
        labels: { bankA: ['Bank A (活动)', 'v1.0 照常运行'], bankB: ['Bank B (擦除中)', 'CM0+ SROM 擦净'] },
        pill: 'FF00 准备', kind: '',
        note: '诊断仪发 FF00 请求准备升级。主控先确认当前 Bank A 已提交，再通过 IPC 请 CM0+ 把非活动 Bank B 擦干净。期间 Bank A 照常跑代码（RWW 读写并行），耗时较长时 Dcm 自动发 NRC 0x78 续命。',
        log: ['[TX] 31 01 FF 00 (RoutineControl: Prepare)', '[SYS] CM0+ 经 SROM API 擦除 Bank B 57×32KB + 7×8KB 扇区', '[RX] 71 01 FF 00 (准备完成，进入 WAIT_DOWNLOAD)']
      },
      {
        seg: '2. 预约下载', state: 'DOWNLOADING', uds: 'TX: 34 00 44 ... → RX: 74 20 0F FF', bank: '约定块长 4093B', progress: 5,
        active: { diag: 'active', sm: 'active', dr: 'active', bankA: 'done', bankB: 'idle', sbc: 'done' },
        edges: { eDiag: 'flow', eSmDr: 'flow' },
        labels: { bankA: ['Bank A (活动)', 'v1.0 照常运行'], bankB: ['Bank B (空白)', '等待字节流'] },
        pill: '$34 预约', kind: '',
        note: '诊断仪发 $34 报出总包大小，状态机复位流式解包器和传输保护（TransferGuard），回复 $74 约定“后面每块最多装 4093 字节”。',
        log: ['[TX] 34 00 44 [addr] [size=1 MiB]', '[SYS] Reset TransferGuard & PkgParser', '[RX] 74 20 0F FF (最大块长 4095 含 2B 头)']
      },
      {
        seg: '3. 流式写主控', state: 'DOWNLOADING', uds: 'TX: 36 01..80 → RX: 76 01..80', bank: 'Bank B 写入 55%', progress: 55,
        active: { diag: 'active', sm: 'done', dr: 'active', cm0: 'active', bankA: 'done', bankB: 'active', sbc: 'done' },
        edges: { eDiag: 'flow', eSmDr: 'flow', eDrBank: 'flow' },
        labels: { bankA: ['Bank A (活动)', 'v1.0 照常运行'], bankB: ['Bank B (编程中)', '512B 整页写入中'] },
        pill: '$36 写主控', kind: '',
        note: '每来一块 $36（约 4 KB），解包器剥开 L1 外壳、核对 L2/L3 目录、扔掉 0xFF 填充，路由器按 512 B 页缓冲刷入 Bank B，刻意跳过启动封印槽留空。每落盘一块就回 $76 <BSC>。',
        log: ['[TX] 36 01 [4093 B] ... 36 80 [4093 B]', '[SYS] 解包器: L1→L2→L3(主控段)，过滤 0xFF 填充', '[RX] 76 01 ... 76 80 (块写入确认)']
      },
      {
        seg: '4. 扇出从节点', state: 'DOWNLOADING', uds: 'TX: 36 81..FF..01 → RX: 76', bank: 'Bank B 100% + 从节点', progress: 100,
        active: { diag: 'active', sm: 'done', dr: 'active', nodes: 'active', bankA: 'done', bankB: 'done', sbc: 'done' },
        edges: { eDiag: 'flow', eSmDr: 'flow', eDrNode: 'flow' },
        labels: { bankA: ['Bank A (活动)', 'v1.0 照常运行'], bankB: ['Bank B (写完)', '待验签落印'] },
        pill: '1 对 4 扇出', kind: '',
        note: '继续收到后续子包！BSC 在第 256 块从 0xFF 正确回绕到 0x00。路由器查路由表，把同型号从节点子包依次扇出给从节点 1→2→3→4。全部发完后诊断仪发 $37 签收。',
        log: ['[TX] 36 FF / 36 00 (BSC回绕) / 36 01 (尾块)', '[SYS] 路由器扇出写入: 从节点1 → 2 → 3 → 4', '[TX] 37 (RequestTransferExit) → [RX] 77']
      },
      {
        seg: '5. 验签落印', state: 'WAIT_ACTIVATE', uds: 'TX: 31 01 FF 01 → RX: 71 01 FF 01', bank: 'Bank B 验签 PASS', progress: 100,
        active: { diag: 'active', sm: 'active', cm0: 'active', bankA: 'done', bankB: 'done', nodes: 'done', sbc: 'done' },
        edges: { eDiag: 'flow', eCm0: 'flow' },
        labels: { bankA: ['Bank A (活动)', 'v1.0 照常运行'], bankB: ['Bank B (已盖章)', 'ECDSA PASS + 封印'] },
        pill: 'FF01 质检通过', kind: 'ok',
        note: '诊断仪发 FF01 启动质检计划：CM0+ / HSM 校验 Bank B 的数字签名与完整性，确认无篡改后，把安全启动封印写进预留槽！只有 verifyResult == PASS 才放行激活。',
        log: ['[TX] 31 01 FF 01 (RoutineControl: Verify)', '[HSM] 整镜像哈希 + 签名校验通过，写入启动封印槽', '[RX] 71 01 FF 01 (verifyResult = PASS)']
      },
      {
        seg: '6. 确认后切 Bank', state: 'ACTIVATING', uds: 'TX: 11 01 → RX: 51 01 → 切 Bank', bank: '视图切换 B→0x1000', progress: 100,
        active: { diag: 'done', sm: 'active', cm0: 'active', bankA: 'idle', bankB: 'active', nodes: 'active', sbc: 'done' },
        edges: { eDiag: 'flow', eCm0: 'flow' },
        labels: { bankA: ['Bank A (待命)', '保留旧版 v1.0'], bankB: ['Bank B (即将上线)', '切映射标记'] },
        pill: '$11 01 激活', kind: '',
        note: '诊断仪发 $11 01！主控千万不能立刻断电：先回 $51 01，等 Dcm 确认帧已送上 CAN 总线（CONFIRMED_OK），再执行激活计划：复位从节点 → HSM 切换主控 Bank 映射 → 延时复位主控！',
        log: ['[TX] 11 01 (ECUReset: HardReset)', '[RX] 51 01 (正响应发出，等待发送确认...)', '[SYS] 收到 DCM_CONFIRMED_OK → 切 Bank 映射 → 执行复位']
      },
      {
        seg: '7. 新版上线', state: 'IDLE (v2.0)', uds: '升级圆满完成', bank: 'Bank B 运行 v2.0', progress: 100,
        active: { bankA: 'idle', bankB: 'done', nodes: 'done', sbc: 'done' },
        edges: {},
        labels: { bankA: ['Bank A (备份)', '旧版 v1.0 保留'], bankB: ['Bank B (新活动!)', '0x1000_0000 运行 v2.0'] },
        pill: '升级成功！', kind: 'ok',
        note: '重启后硬件读视图自动翻转：0x1000_0000 现在看到的是 Bank B 的新版本 v2.0！系统自检稳定运行，旧版 v1.0 仍静静躺在另一半作为底牌。这就是无痛换心脏！',
        log: ['[BOOT] 复位启动，MAIN_MAP 指向 Bank B', '[SYS] v2.0 自检正常，所有从节点在线，OTA 完美收官！']
      }
    ],
    fail: [
      {
        seg: '0. 空闲', state: 'IDLE', uds: '—', bank: 'Bank A 运行 v1.0', progress: 0,
        active: { bankA: 'done', sbc: 'done' }, edges: {},
        labels: { bankA: ['Bank A (活动)', '运行 v1.0'], bankB: ['Bank B (非活动)', '空闲'] },
        pill: '空闲待命', kind: '',
        note: '同样从 Bank A（v1.0）平稳运行起步。这次我们模拟：传进去的固件包被人篡改了一个字节，看系统怎么死守底线！',
        log: ['[SYS] 当前活动视图 = Bank A (v1.0)']
      },
      {
        seg: '1~4. 擦写完成', state: 'WAIT_VERIFY', uds: 'FF00 → $34 → $36 → $37', bank: 'Bank B 含篡改字节', progress: 100,
        active: { diag: 'done', sm: 'done', dr: 'done', bankA: 'done', bankB: 'warn', sbc: 'done' },
        edges: { eDrBank: 'flow' },
        labels: { bankA: ['Bank A (活动)', 'v1.0 完好无损'], bankB: ['Bank B (待检)', '暗藏 1B 篡改数据'] },
        pill: '写完待质检', kind: '',
        note: '数据块传输格式合法，顺利写进 Bank B 并收完 $37。注意：只要没过质检，Bank B 绝对不会被设为启动区，封印槽仍然是空的！',
        log: ['[SYS] FF00 / $34 / $36 / $37 全部完成，进入 WAIT_VERIFY', '[WARN] 暗藏风险：Bank B 内某 1 字节被恶意改动']
      },
      {
        seg: '5. 验签翻车!', state: 'WAIT_ACTIVATE', uds: 'TX: 31 01 FF 01 → CHECK_NOK', bank: '验签不通过!', progress: 100,
        active: { diag: 'active', sm: 'warn', cm0: 'err', bankA: 'done', bankB: 'err', sbc: 'done' },
        edges: { eCm0: 'err' },
        labels: { bankA: ['Bank A (活动)', 'v1.0 完好无损'], bankB: ['Bank B (作废!)', '验签失败 · 拒绝盖章'] },
        pill: 'CHECK_NOK', kind: 'err',
        note: '诊断仪发 FF01！HSM 重新计算哈希并比对数字签名，当场抓包不匹配！拒绝写入启动封印槽，并把 verifyResult 置为 CHECK_NOK！',
        log: ['[TX] 31 01 FF 01 (RoutineControl: Verify)', '[HSM] 签名校验失败！不写启动封印！', '[SYS] verifyResult = CHECK_NOK']
      },
      {
        seg: '6. 硬闯激活被拒', state: 'WAIT_ACTIVATE', uds: 'TX: 11 01 → RX: 7F 11 22', bank: '严禁切换 Bank!', progress: 100,
        active: { diag: 'err', sm: 'active', bankA: 'done', bankB: 'err', sbc: 'done' },
        edges: { eDiag: 'err' },
        labels: { bankA: ['Bank A (活动)', '死守 v1.0 不放'], bankB: ['Bank B (隔离)', '永不执行'] },
        pill: 'NRC 0x22 拦下', kind: 'err',
        note: '即便诊断仪不死心，强行发 $11 01 要求激活重启，主状态机检查 verifyResult != PASS，直接一巴掌甩出负响应 7F 11 22（条件不满足），绝不切 Bank！',
        log: ['[TX] 11 01 (强行请求激活)', '[SM] 拦截！verifyResult != PASS', '[RX] 7F 11 22 (NRC conditionsNotCorrect)']
      },
      {
        seg: '7. 断电重启仍安全', state: 'IDLE (v1.0)', uds: '老版本照常开车', bank: 'Bank A 稳跑 v1.0', progress: 0,
        active: { bankA: 'done', bankB: 'idle', sbc: 'done' },
        edges: {},
        labels: { bankA: ['Bank A (活动)', '仍旧稳跑 v1.0'], bankB: ['Bank B (未启用)', '下次 FF00 重擦'] },
        pill: '零变砖保命！', kind: 'ok',
        note: '哪怕此时车主直接拔电重启，由于 Bank 映射从未翻转，芯片依然从完好无损的 Bank A（v1.0）启动。下次发 FF00 重刷即可。这就是“未验证绝不切换”的铁律！',
        log: ['[BOOT] 重启仍运行 Bank A (v1.0)，汽车完全正常！']
      }
    ]
  };

  var curSc = 'ok', idx = 0, timer = null;
  var tlBox = document.getElementById('o0-tl');
  var kvBox = document.getElementById('o0-kv');
  var noteBox = document.getElementById('o0-note');
  var logBox = document.getElementById('o0-log');
  var posEl = document.getElementById('o0-pos');
  var btnPrev = document.getElementById('o0-prev');
  var btnNext = document.getElementById('o0-next');
  var btnPlay = document.getElementById('o0-play');
  var btnReset = document.getElementById('o0-reset');
  var btnOk = document.getElementById('o0-sc-ok');
  var btnFail = document.getElementById('o0-sc-fail');

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    btnPlay.textContent = '▶ 自动播放';
  }

  function render() {
    var list = SCENARIOS[curSc];
    var st = list[idx];

    /* 进度条 */
    tlBox.textContent = '';
    list.forEach(function (item, k) {
      var cls = 'seg' + (k < idx ? ' done' : (k === idx ? (st.kind === 'err' ? ' err' : ' cur') : ''));
      var s = el('div', cls, item.seg);
      s.style.cursor = 'pointer';
      s.addEventListener('click', function () { stop(); idx = k; render(); });
      tlBox.appendChild(s);
    });

    /* 节点和连线状态 */
    Object.keys(ui.nodes).forEach(function (k) {
      ui.nodes[k].g.setAttribute('class', 'node ' + (st.active[k] || 'idle'));
    });
    if (st.labels) {
      Object.keys(st.labels).forEach(function (k) {
        ui.nodes[k].t1.textContent = st.labels[k][0];
        ui.nodes[k].t2.textContent = st.labels[k][1];
      });
    }
    Object.keys(ui.edges).forEach(function (k) {
      var cls = st.edges[k] || '';
      ui.edges[k].setAttribute('class', 'edge' + (cls ? ' ' + cls : ''));
      ui.edges[k].setAttribute('marker-end', cls === 'err' ? 'url(#o0m2)' : 'url(#o0m1)');
    });
    ui.bar.setAttribute('width', String(Math.round(144 * st.progress / 100)));

    /* 状态徽章 */
    kvBox.textContent = '';
    [
      ['主状态机', st.state, st.kind === 'err' ? 'bad' : 'chg'],
      ['UDS 报文', st.uds, ''],
      ['Bank 状态', st.bank, st.kind === 'ok' ? 'ok' : (st.kind === 'err' ? 'bad' : '')]
    ].forEach(function (item) {
      var d = el('div', 'ota-kv ' + item[2]);
      d.appendChild(el('span', null, item[0]));
      d.appendChild(el('strong', null, item[1]));
      kvBox.appendChild(d);
    });

    /* 人话说明 */
    noteBox.textContent = '';
    noteBox.appendChild(el('span', 'pill ' + st.kind, st.pill));
    noteBox.appendChild(document.createTextNode(st.note));

    /* 累积日志 */
    logBox.textContent = '';
    for (var i = 0; i <= idx; i++) {
      list[i].log.forEach(function (line) {
        var c = line.indexOf('[TX]') === 0 ? 'l-tx' :
                line.indexOf('[RX]') === 0 ? 'l-rx' :
                line.indexOf('[WARN]') === 0 || line.indexOf('[SM]') === 0 ? 'l-warn' :
                line.indexOf('[HSM]') === 0 && list[i].kind === 'err' ? 'l-err' : 'l-dim';
        logBox.appendChild(el('div', c, line));
      });
    }
    logBox.scrollTop = logBox.scrollHeight;

    posEl.textContent = '第 ' + (idx + 1) + ' / ' + list.length + ' 幕';
    btnPrev.disabled = idx === 0;
    btnNext.disabled = idx === list.length - 1;
  }

  btnPrev.addEventListener('click', function () { stop(); if (idx > 0) { idx--; render(); } });
  btnNext.addEventListener('click', function () { stop(); if (idx < SCENARIOS[curSc].length - 1) { idx++; render(); } });
  btnReset.addEventListener('click', function () { stop(); idx = 0; render(); });
  btnPlay.addEventListener('click', function () {
    if (timer) { stop(); return; }
    if (idx >= SCENARIOS[curSc].length - 1) idx = 0;
    btnPlay.textContent = '⏸ 暂停';
    render();
    timer = setInterval(function () {
      if (idx >= SCENARIOS[curSc].length - 1) { stop(); return; }
      idx++;
      render();
    }, 2400);
  });
  function switchSc(name) {
    stop(); curSc = name; idx = 0;
    btnOk.classList.toggle('active', name === 'ok');
    btnFail.classList.toggle('active', name === 'fail');
    render();
  }
  btnOk.addEventListener('click', function () { switchSc('ok'); });
  btnFail.addEventListener('click', function () { switchSc('fail'); });

  render();
})();
