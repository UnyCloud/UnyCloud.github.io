(() => {
  "use strict";
  const lab = document.getElementById("p05-lab");
  if (!lab) return;

  // 九层：自下而上编号。next 是该层“没有证据”时的下一步；S2/S3 可覆盖。
  const LAYERS = [
    { id: 1, name: "L1 物理总线", next: { d: "示波器看 CAN_H/CAN_L 差分，分析仪解码；断电时量两线间电阻（两端终端约 60 Ω，待按所装收发器核实）。" } },
    { id: 2, name: "L2 引脚复用", next: { d: "只读 HSIOM 与 GPIO 配置：编码要看表 13 的数值而不是列序号；RX 脚是否打开输入缓冲；再看 RX 引脚波形是否跟随总线。" } },
    { id: 3, name: "L3 收发器模式", next: { d: "看 STB 引脚电平并对照器件手册的极性（手册缺失则标待核实）；示波器看 RXD 是否随总线翻转。", S2: "TX 引脚有翻转而总线差分不动，说明发送方向断在收发器：查模式、供电与连线，不要先改 CanIf。" } },
    { id: 4, name: "L4 外设时钟", next: { d: "读分频器寄存器换算 clk_can（除数 = 1 + 写入值），再用实测位宽反推并对照。" } },
    { id: 5, name: "L5 控制器与位时序", next: { d: "读 CCCR：INIT 是否为 0、MON 是否为 0；读 NBTP 按“写入值 + 1”解码；看 ECR 的 TEC/REC 是否在涨。", S2: "TXBRP 一直置位说明没有人应答或位时序不匹配；确认总线上有分析仪作为应答节点。" } },
    { id: 6, name: "L6 消息 RAM 与过滤", next: { d: "先让软件不再消费，再注入一帧：对比注入前后的 RXF0S、NDAT1；读 GFC（复位值 0 会把名单外的帧也收进 FIFO 0）。", S3: "检查 FIFO 是否被名单外报文挤满、读周期是否过长、两个通道的消息 RAM 区段有无重叠。" } },
    { id: 7, name: "L7 驱动与硬件对象", next: { d: "在 CanIf_RxIndication 入口设断点或计数，看 Mailbox 的 Hoh 与 CanId；轮询模式下确认 Can_MainFunction_Read 在被调度。", S2: "在 Can_Write 返回处看返回值；一直 CAN_BUSY 说明专用缓冲上一帧没发出去。" } },
    { id: 8, name: "L8 CanIf · PduR · Com", next: { d: "依次查：CanIf 的 PDU 表与生成物是否过期（E3 对 E4）；CanIf_GetPduMode 是否 ONLINE；PduR 路由是否存在；I-PDU 组是否已由 Com_IpduGroupStart 启动；DEFERRED 时 Com_MainFunctionRx 是否运行。", S2: "查 CanIf_Transmit 的返回值与 PDU 模式（OFFLINE 时返回 E_NOT_OK）；I-PDU 组是否启动；Com 周期发送是否到期。" } },
    { id: 9, name: "L9 应用", next: { d: "核对应用读的是不是这个信号；字节序、位偏移、缩放；读取时机是否在两个主函数周期之内。" } }
  ];
  const STATES = [
    ["todo", "未检查"], ["ok", "已证实"], ["infer", "推断"], ["guess", "未证实"], ["conflict", "矛盾"]
  ];
  const label = Object.fromEntries(STATES);
  const rows = {};
  const host = document.getElementById("p05-rows");
  const out = document.getElementById("p05-out");
  const sym = document.getElementById("p05-sym");

  // 界面自上而下显示 L9 → L1，计算时自下而上
  for (let i = LAYERS.length - 1; i >= 0; i--) {
    const L = LAYERS[i];
    const row = document.createElement("div");
    row.className = "lab-row";
    const lab1 = document.createElement("label");
    lab1.textContent = L.name;
    lab1.htmlFor = "p05-s" + L.id;
    const sel = document.createElement("select");
    sel.id = "p05-s" + L.id;
    for (const [v, t] of STATES) {
      const o = document.createElement("option");
      o.value = v; o.textContent = t; sel.appendChild(o);
    }
    sel.value = "todo";
    const note = document.createElement("input");
    note.id = "p05-n" + L.id;
    note.size = 34;
    note.placeholder = "读数或现象（选填）";
    note.setAttribute("aria-label", L.name + " 的读数或现象");
    row.append(lab1, sel, note);
    host.appendChild(row);
    rows[L.id] = { sel, note };
  }

  function setUpTo(n) {
    for (let i = 1; i <= n; i++) rows[i].sel.value = "ok";
  }

  function clearAll() {
    for (const L of LAYERS) { rows[L.id].sel.value = "todo"; rows[L.id].note.value = ""; }
    out.textContent = "已清空。给每一层标出状态，然后点“生成结论与账本”。";
  }

  function loadCase() {
    clearAll();
    sym.value = "S1";
    setUpTo(7);
    rows[1].note.value = "O1 示波器与分析仪：帧完整";
    rows[5].note.value = "O1 分析仪显示每帧都有应答（杠杆 A）";
    rows[6].note.value = "O2 暂停轮询后注入 3 帧，RXF0S 由 0 变 3（杠杆 B）";
    rows[7].note.value = "O3 回调入口：Hoh = 4，CanId = 0x1A7（杠杆 C）";
    rows[8].sel.value = "conflict";
    rows[8].note.value = "O4 生成物 CanId = 421（0x1A5）与 O3 不一致";
    out.textContent = "已载入第十节前三轮。点“生成结论与账本”查看。";
  }

  function pickNext(L, s) {
    return L.next[s] || L.next.d;
  }

  function run() {
    const s = sym.value;
    let first = null;
    const lines = [];
    for (const L of LAYERS) {
      const st = rows[L.id].sel.value;
      const nt = rows[L.id].note.value.trim();
      if (st !== "ok" && first === null) first = L;
      lines.push(L.name + " | " + label[st] + (nt ? " | " + nt : ""));
    }
    const hints = [];
    // 一致性：最高的“已证实”层以下，若还有不是“已证实”的层，合并成一条提示
    let maxOk = 0;
    for (const L of LAYERS) if (rows[L.id].sel.value === "ok") maxOk = L.id;
    const below = LAYERS.filter(L => L.id < maxOk && rows[L.id].sel.value !== "ok").map(L => L.name);
    if (below.length) hints.push("提示：" + LAYERS[maxOk - 1].name + " 已证实，通常意味着更低的层也成立；" + below.join("、") + " 仍不是“已证实”，请补记证据或检查是否矛盾。");
    const conflicts = LAYERS.filter(L => rows[L.id].sel.value === "conflict").map(L => L.name);
    const lines2 = [];
    if (first === null) {
      lines2.push("九层都标为已证实。端到端成立，但只对当前版本、当前工况成立；换一次编译或换一种负载，需要重新取证。");
    } else {
      lines2.push("最早没有证据的一层：" + first.name + "（当前状态：" + label[rows[first.id].sel.value] + "）。");
      lines2.push("下一步：" + pickNext(first, s));
      if (s === "S3") lines2.push("S3（时好时坏）：任何层的“已证实”都只是一次读数，需要在不同负载和长时间下重复，并记录窗口和计数方式。");
    }
    if (conflicts.length) lines2.push("存在矛盾：" + conflicts.join("、") + "。矛盾优先于未检查：先弄清哪一条证据过期（常见是生成物与配置工程不一致）。");
    out.textContent = lines2.concat(hints, ["", "—— 证据账本（可复制）——", "层 | 状态 | 读数或现象"], lines).join("\n");
  }

  document.getElementById("p05-a").addEventListener("click", () => { setUpTo(5); out.textContent = "杠杆 A：已把 L1–L5 标为已证实（前提是确认应答者就是待测节点）。"; });
  document.getElementById("p05-b").addEventListener("click", () => { setUpTo(6); out.textContent = "杠杆 B：已把 L1–L6 标为已证实（前提是注入前后对比、并且软件没有同时消费）。"; });
  document.getElementById("p05-c").addEventListener("click", () => { setUpTo(7); out.textContent = "杠杆 C：已把 L1–L7 标为已证实（前提是 Mailbox 的 Hoh 与 CanId 同时正确）。"; });
  document.getElementById("p05-case").addEventListener("click", loadCase);
  document.getElementById("p05-clear").addEventListener("click", clearAll);
  document.getElementById("p05-run").addEventListener("click", run);
})();
