/* Wave 6 收官：车载 OTA 速通专题全卷（o00–o05）V3 显微镜剧场与逐行审计引擎 */
(function () {
  "use strict";

  function mountMicroscope(cfg) {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};
    const lab = document.getElementById(cfg.id);
    if (!lab) return;

    const q = id => lab.querySelector(`#${id}`);
    const scSel = q(`${cfg.p}-sc`);
    const btnAuto = q(`${cfg.p}-auto`);
    const btnNext = q(`${cfg.p}-next`);
    const btnReset = q(`${cfg.p}-reset`);
    const orb = q(`${cfg.p}-orb`), orbTxt = q(`${cfg.p}-orb-txt`);
    const cap = q(`${cfg.p}-svg-cap`), verdict = q(`${cfg.p}-verdict`);
    const mEls = cfg.metrics.map(k => q(`${cfg.p}-m-${k}`));
    let step = 0, timer = null;

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnAuto) btnAuto.textContent = cfg.playLabel || "▶ 自动慢放";
    }
    function setM(el, v, cls) {
      if (!el) return;
      const st = el.querySelector("strong");
      if (st) st.textContent = v;
      el.className = "v3-metric" + (cls ? " " + cls : "");
    }
    function render() {
      const sc = scSel ? scSel.value : Object.keys(cfg.scenarios)[0];
      const list = cfg.scenarios[sc] || cfg.scenarios[Object.keys(cfg.scenarios)[0]];
      if (step >= list.length) step = list.length - 1;
      const f = list[step];
      cfg.wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
      moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
      if (cap) cap.textContent = f.cap;
      mEls.forEach((el, idx) => {
        const val = f.m[idx] || "—";
        const cls = val.indexOf("💥") >= 0 || val.indexOf("❌") >= 0 ? "err" : (val.indexOf("✓") >= 0 ? "ok" : (val.indexOf("⚠") >= 0 ? "warn" : ""));
        setM(el, val, cls);
      });
      if (verdict) {
        verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : "");
        verdict.innerHTML = f.v;
      }
      if (f.tone === "err" && cfg.shakeId) pulseEl(q(cfg.shakeId), "v3-shake-now");
    }

    if (btnNext) btnNext.addEventListener("click", () => {
      stop();
      const list = cfg.scenarios[scSel.value];
      if (step < list.length - 1) { step++; render(); }
    });
    if (btnReset) btnReset.addEventListener("click", () => { stop(); step = 0; render(); });
    if (scSel) scSel.addEventListener("change", () => { stop(); step = 0; render(); });
    if (btnAuto) {
      btnAuto.addEventListener("click", () => {
        if (timer) { stop(); return; }
        step = 0; render();
        btnAuto.textContent = "⏸ 暂停演示";
        timer = setInterval(() => {
          const list = cfg.scenarios[scSel.value];
          if (step < list.length - 1) { step++; render(); } else stop();
        }, 1200);
      });
    }
    render();
  }

  function init() {
    const V3 = window.TVII_V3 || {};

    /* ================= o00：OTA 全景与硬件舞台显微镜 ================= */
    mountMicroscope({
      id: "o00-stage-microscope", p: "v3o00",
      playLabel: "▶ 自动慢放 OTA 舞台",
      wires: ["w-o0-1", "w-o0-2", "w-o0-3"],
      metrics: ["bus", "mcu", "power", "target"],
      shakeId: "b-o0-mcu",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "CAN FD + SBC 稳供电", tone: "ok", w: [], m: ["CAN FD 2Mbps ✓", "SBC 3.3V+喂狗 ✓", "片外 NOR 待命 ✓", "舞台全绿 ✓"], cap: "第 0 步：车载 OTA 绝不只是软件搬字节！先确保 SBC 供电稳、看门狗周期喂狗、CAN FD 物理链稳定在线！", v: "<strong>先立硬件舞台：</strong>主控 MCU、SBC 电源/狗、片外 NOR 暂存与多个无线子 ECU 共同构成完整刷写拓扑！" },
          { x: 340, y: 86, t: "双 Bank 心脏移植✓", tone: "ok", w: ["w-o0-1", "w-o0-2"], m: ["活动 Bank A 运行", "非活动 Bank B 写", "流式解包零暂存✓", "0 停机无感刷写✓"], cap: "第 1 步：主控 CYT2BL 运行在活动 Bank A（0x10xx），边开着车边把新固件流式刷进非活动 Bank B（0x12xx）！", v: "<strong>✓ 双 Bank 精髓：</strong>写的是备用心脏，旧心脏全程照常跳动，断电也不影响下次正常启动旧版！" },
          { x: 584, y: 86, t: "多节点联动激活 ✓", tone: "ok", w: ["w-o0-1", "w-o0-2", "w-o0-3"], m: ["子节点先复位 ✓", "HSM 验签 PASS ✓", "主控切 Bank B ✓", "整车原子升级 ✓"], cap: "✓ 第 2 步：验签全部通过后按“先子节点复位 → 再主控写 Seal 切 Bank → 主控复位”原子生效，全车无感换新！", v: "<strong>🎉 OTA 全景通关：</strong>配合下方双 Bank 互动动画，3 分钟把车载多节点 A/B 升级的底层骨架构得明明白白！" }
        ],
        sbc_kill: [
          { x: 340, y: 86, t: "擦 Flash 忘了喂 SBC 狗!", tone: "err", w: ["w-o0-1"], m: ["擦除阻塞任务 180ms", "💥 SBC 狗窗口超时!", "💥 拉低 XRES 强复!", "OTA 半路夭折!"], cap: "💥 惨案 1：在长擦写期间把调度锁死了 180ms，超过 SBC 窗口看门狗闭窗上限——SBC 一掌把主控直接拍复位！", v: "<strong>🛡 异步化+喂狗预算：</strong>Flash 擦写全程走非阻塞状态机分片推进，绝不在主循环里死等 SROM！", cls: "danger" }
        ],
        ram_blow: [
          { x: 340, y: 86, t: "试图整包塞进 RAM!", tone: "err", w: ["w-o0-1", "w-o0-2"], m: ["刷写包 1.5 MiB!", "💥 MCU SRAM 仅 512KB!", "无法全量缓存!", "必须流式切片!"], cap: "💥 惨案 2：PC 思维试图把 1.5 MiB 刷写包整包收完进 RAM 再解析——CYT2BL 根本放不下！必须走流式解析或片外 NOR 暂存！", v: "<strong>🛡 流式解包思想：</strong>每收到一个 4 KB `$36` 块，当场切头拆段、零拷贝扇出到目标 Flash/子节点！", cls: "danger" }
        ],
        wrong_order: [
          { x: 584, y: 86, t: "先切主控漏管子节点!", tone: "warn", w: ["w-o0-2", "w-o0-3"], m: ["主控先重启切新协议", "⚠ 子节点仍是旧版!", "💥 主子协议不兼容!", "⚠ 半成品失联!"], cap: "⚠ 惨案 3：主控刚切完 Bank 自己重启了，忘了先发指令激活复位无线/传感子 ECU，导致主新子旧通信协议对不上！", v: "<strong>🛡 激活严格编排：</strong>由编排器按依赖顺序先激活/确认子节点，最后才切主控 Bank 并复位！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("o00-audit"), {
        good: [
          { code: "/* 架构边界 */ DcmAdapter -> StateMachine -> Router/JobRunner -> NodeTable (7接口+Cancel)", tag: "分层解耦清晰", status: "ok", msg: "协议接入、主状态机、编排与硬件烧写各司其职，新增子 ECU 只需挂一条节点表项。" },
          { code: "/* 零停机双 Bank */ 活动 Bank 0x10xx 运行业务 | 非活动 Bank 0x12xx 流式擦写 + 验签写 Seal", tag: "A/B 心脏移植", status: "ok", msg: "哪怕刷写到 99% 拔电瓶，下次上电依然稳稳从旧活动 Bank 启动！" },
          { code: "/* 供电与看门狗 */ 非阻塞分片擦写 + SBC 窗口狗精准喂狗 + CAN FD P2* 续命协同", tag: "车规级稳态", status: "ok", msg: "杜绝漫长 Flash 擦除导致看门狗复位或诊断仪 P2* 超时断链。" }
        ],
        bad: [
          { code: "/* 把 1 MiB 刷写包直接用 malloc(1048576) 在车规 MCU 堆上缓存 */", tag: "💥 当场爆 RAM", status: "bad", msg: "车规嵌入式禁动态大堆且片内 SRAM 远远小于升级包体积，必须流式切片！" },
          { code: "/* 收到 FF00 擦除请求后在 Dcm 回调里用 while(FlashBusy) 死等 8 秒 */", tag: "💥 饿死看门狗+丢帧", status: "bad", msg: "直接把整颗核卡死，SBC 100ms 内就把 MCU 复位，且发不出 NRC 0x78！" },
          { code: "/* 仅支持单播刷写，4 个同类锚点节点只能分 4 次上传 4 份完全相同的 1 MiB 包 */", tag: "⚠ 耗时翻 4 倍", status: "warn", msg: "通过一对多扇出路由，主控收 1 份流式数据同时分发给 4 个同类子节点！" }
        ]
      }, "good", 0);
    }

    /* ================= o01：UDS 刷写与 9 主态主状态机显微镜 ================= */
    mountMicroscope({
      id: "o01-sm-microscope", p: "v3o01",
      playLabel: "▶ 自动慢放 UDS 状态机",
      wires: ["w-o1-1", "w-o1-2", "w-o1-3"],
      metrics: ["uds", "state", "resp", "guard"],
      shakeId: "b-o1-act",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "FF00→$34→$36→$37", tone: "ok", w: [], m: ["PREPARING→WAIT_DL", "$74(4095B) ✓", "BSC 1..FF→00 ✓", "$77 退出下载 ✓"], cap: "第 0 步：标准四部曲按序推进：FF00 准备擦除 → $34 校验长度回 $74 → $36 逐块流式刷写 → $37 结束传输！", v: "<strong>严格守序状态机：</strong>任何越步请求（如没收完就发 `$37` 或收完再发 `$36`）立刻报 NRC `0x24` 拦截！" },
          { x: 340, y: 86, t: "FF01 验签 PASS ✓", tone: "ok", w: ["w-o1-1", "w-o1-2"], m: ["VERIFYING 异步跑", "NRC 0x78 续命 ✓", "verifyResult=PASS", "进 WAIT_ACTIVATE"], cap: "第 1 步：FF01 启动耗时数秒的异步完整性与签名校验，期间由 Dcm 按 P2* 发 NRC 0x78 续命，通过后记录 `verifyResult=PASS`！", v: "<strong>✓ 分清验证结果与执行错误：</strong>验签不通过回业务状态 `CHECK_NOK`；硬件执行崩溃才报 NRC `0x72` 中止！" },
          { x: 584, y: 86, t: "$11 01→先$51→确认→切", tone: "ok", w: ["w-o1-1", "w-o1-2", "w-o1-3"], m: ["立即回 $51 01 ✓", "等 CONFIRMED_OK", "启动激活计划 ✓", "切 Bank 复位 ✓"], cap: "✓ 第 2 步：接管 `$11 01`！先**立即**返回 `$51 01`（不走 0x78），等总线层回调 `DCM_CONFIRMED_OK` 才启动切 Bank 与复位！", v: "<strong>🎉 专家级 `$11 01` 铁律：</strong>彻底消灭“Dcm 抢先复位导致刷写工具收不到 `$51 01` 判失败”的百年老坑！" }
        ],
        premature_37: [
          { x: 96, y: 86, t: "只收一半就发 $37!", tone: "warn", w: ["w-o1-1"], m: ["已收 512KB / 1MB", "⚠ 收到 $37!", "回 NRC 0x24 ✓", "不中止可续传 ✓"], cap: "⚠ 场景 1：下载尚未达到声明总长度就收到 `$37` 退出传输——状态机精准回复 NRC `0x24`（请求顺序错）且保持当前下载态不中止！", v: "<strong>🛡 细粒度错误处理：</strong>分清“可恢复协议错（报 0x24 不中止）”与“致命跳号/节点错（报 0x73/0x72 转 ABORTING）”！", cls: "warn" }
        ],
        dup_vs_skip: [
          { x: 340, y: 86, t: "重复块幂等 vs 跳号中止!", tone: "err", w: ["w-o1-1", "w-o1-2"], m: ["重复块→回缓存 $76✓", "💥 跳号块 BSC+2!", "回 NRC 0x73!", "💥 转 ABORTING!"], cap: "💥 场景 2：网络重传发来上一个重复块时**幂等返回缓存 `$76` 绝不重写 Flash**；一旦发生跳号立刻报 NRC `0x73` 并中止！", v: "<strong>💥 幂等与严谨缺一不可：</strong>重写 Flash 会炸 ECC，容忍跳号会让固件缺块变砖！", cls: "danger" }
        ],
        tx_not_sent: [
          { x: 584, y: 86, t: "$51 01 总线发送失败!", tone: "err", w: ["w-o1-1", "w-o1-2", "w-o1-3"], m: ["回 $51 01 入队", "💥 CAN 确认 NOT_SENT!", "绝不启动切 Bank!", "清标记允许重发 ✓"], cap: "💥 场景 3：`$51 01` 在总线上发送失败，底层回调 `DCM_CONFIRMED_NOK`——状态机绝不贸然切 Bank 复位，而是清 `activationSubmitted` 允许诊断仪重发 `$11 01`！", v: "<strong>🛡 两段式防失联保险：</strong>只有真正拿到 `SENT` 确认才启动激活，确保车端与刷写工具状态 100% 同步！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("o01-audit"), {
        good: [
          { code: "/* $11 01 接管 */ if (verify==PASS && !submitted) { submitted=1; return E_OK /* 立即回 $51 01 */; }", tag: "不走0x78防抢跑", status: "ok", msg: "先让 Dcm 把肯定响应 $51 01 推上 CAN 总线，避免诊断仪白等超时。" },
          { code: "/* 发送确认钩子 */ if (status == DCM_CONFIRMED_OK) StartActivationPlan(); else submitted = 0;", tag: "确认发出才切Bank", status: "ok", msg: "发成功才切 Bank 复位；发送失败则自动解锁允许刷写工具重发激活。" },
          { code: "/* 重复块幂等 */ if (bsc == lastBsc) return E_OK /* 直接复用上次 $76，绝不二次写 Flash! */;", tag: "防二次写炸ECC", status: "ok", msg: "完美兼容总线瞬断引起的上层块重传，保护 Flash 物理页完整性。" }
        ],
        bad: [
          { code: "/* 收到 $11 01 直接在回调函数里调 SwitchBank() + SystemReset() */", tag: "💥 诊断仪收不到$51", status: "bad", msg: "$51 01 还没来得及发出 MCU 就复位了，产线刷写工装直接报红超时！" },
          { code: "/* 收到重复的 $36 块号时，再把同一块数据往同一页 Flash 覆写一遍 */", tag: "💥 触发 Flash ECC 炸机", status: "bad", msg: "未擦除的 Flash 页绝对禁止二次编程，必导致 ECC 校验错和读取 BusFault！" },
          { code: "/* 校验失败 verifyResult==CHECK_NOK 时，仍允许 $11 01 放行激活切 Bank */", tag: "💥 切进坏镜像变砖", status: "bad", msg: "必须硬性校验 verifyResult==PASS，否则一律回 NRC 0x22（条件不满足）！" }
        ]
      }, "good", 0);
    }

    /* ================= o02：三层流式解包与 BSC 回绕显微镜 ================= */
    mountMicroscope({
      id: "o02-stream-microscope", p: "v3o02",
      playLabel: "▶ 自动慢放流式切片",
      wires: ["w-o2-1", "w-o2-2", "w-o2-3"],
      metrics: ["bsc", "layer", "pad", "copy"],
      shakeId: "b-o2-out",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "L1 外壳→L2 主包目录", tone: "ok", w: [], m: ["BSC=0x01 (4093B)", "L1头+长度校验 ✓", "L2 子ECU目录 ✓", "进入 L3 子包流 ✓"], cap: "第 0 步：流式解析器从第 1 块开始逐字节推进：吃掉 L1 外壳头与 L2 主包镜像目录，锁定目标 MCU 与段目录！", v: "<strong>三层套娃容器：</strong>L1 管整体完整性，L2 管车内多 ECU 清单，L3 管单个 ECU 的多段地址与 16B 对齐数据！" },
          { x: 340, y: 86, t: "单块跨段零拷贝切片", tone: "ok", w: ["w-o2-1", "w-o2-2"], m: ["BSC=0xFF→0x00✓", "单块产多事件 ✓", "0-15B 0xFF仅验✓", "0 内存拷贝借用✓"], cap: "第 1 步：典型 1 MiB 算例（256×4093B + 764B）：第 256 块 BSC 精准回绕 `0x00`；单 `$36` 块可跨段产出 `START/DATA/END` 事件！", v: "<strong>✓ 零拷贝极速流：</strong>载荷切片直接借用 `$36` 接收缓冲指针传给下游，内存开销不到几百字节！" },
          { x: 584, y: 86, t: "消费 0xFF 填充不落盘✓", tone: "ok", w: ["w-o2-1", "w-o2-2", "w-o2-3"], m: ["尾块 764B 收齐✓", "L3 尾部填充剥离✓", "只送真实段载荷✓", "L1 校验尾匹配 ✓"], cap: "✓ 第 2 步：段尾 0–15 字节 `0xFF` 对齐填充只送入校验计算器消费，**绝不透传写进 Flash 或子节点**！", v: "<strong>🎉 流式解析完美通关：</strong>配合下方 7 种块形态交互切片机，亲手观察跨头、跨段、跨子包与 BSC 回绕！" }
        ],
        bsc_bug: [
          { x: 340, y: 86, t: "第 256 块把 BSC 算成 0x01!", tone: "err", w: ["w-o2-1", "w-o2-2"], m: ["块 255: BSC=0xFF", "💥 误回绕到 0x01!", "标准 UDS 应=0x00!", "💥 误判跳号 NRC 0x73!"], cap: "💥 惨案 1：第 255 块（0xFF）之后，ISO 14229 明确规定下一块序号回绕为 **`0x00`**（再下一块才是 0x01）——写错公式会导致 >1MB 大包必挂！", v: "<strong>💥 黄金 1 行公式：</strong><code>nextBsc = (uint8_t)(curBsc + 1U);</code>（自然 8 位无符号溢出 `0xFF -> 0x00`）！", cls: "danger" }
        ],
        write_pad: [
          { x: 584, y: 86, t: "把 0xFF 填充也写给 Flash!", tone: "err", w: ["w-o2-1", "w-o2-2", "w-o2-3"], m: ["真实段长 1003B", "L3 补了 5B 0xFF", "💥 写 1008B 越界!", "💥 踩穿下段/校验错!"], cap: "💥 惨案 2：解析器偷懒把 16 字节对齐用的尾部 `0xFF` 填充一并当有效字节喂给了 Flash/子节点，直接写超段尾地址边界！", v: "<strong>🛡 精确消费边界：</strong>进入 `PAD_SKIP` 状态仅把填充字节喂给哈希/CRC，对下游节点产出长度严格为 0！", cls: "danger" }
        ],
        split_hdr: [
          { x: 340, y: 86, t: "假定头部一定在单块内!", tone: "err", w: ["w-o2-1"], m: ["L3 头被切在块尾!", "前 6B 在块 N", "后 10B 在块 N+1", "💥 直接强转指针越界!"], cap: "💥 惨案 3：直接把 `const L3Hdr *h = (const L3Hdr *)buf;` 强转解析——一旦 L3 头部横跨两个 `$36` 块边界，当场读越界解析出垃圾地址！", v: "<strong>🛡 头部拼装小缓冲：</strong>跨块头部一律先逐字节凑满小型本地 headerBuf，再按小端安全解包！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("o02-audit"), {
        good: [
          { code: "/* BSC 回绕规则 */ expectedBsc = (uint8_t)(lastBsc + 1U); /* 1..255 -> 0x00 -> 0x01 */", tag: "ISO 14229 合规", status: "ok", msg: "超过 255 块（如 1 MiB 刷写包）时第 256 块精准匹配 0x00，绝不误报 0x73。" },
          { code: "/* 0xFF 填充隔离 */ case STATE_L3_PAD: HashUpdate(b); /* 仅消费校验，绝不调 Node_Write! */", tag: "严防越界落盘", status: "ok", msg: "保证写入 Flash 与子节点的字节数 100% 等于段目录声明的真实有效长度。" },
          { code: "/* 跨块头部安全 */ 头部字节先逐字节攒入 32B 本地头缓冲，攒齐再按小端字段解码", tag: "抗任意块大小切分", status: "ok", msg: "无论上游 maxNumberOfBlockLength 是 4095B、1024B 还是 128B，解析结果 100% 一致！" }
        ],
        bad: [
          { code: "expectedBsc = (lastBsc == 255U) ? 1U : (lastBsc + 1U); /* 跳过了 0x00! */", tag: "💥 >1MB 大包必挂", status: "bad", msg: "前 255 块小包测试全绿，一上 1 MiB 正式包在第 256 块当场报错 0x73！" },
          { code: "const L3Header *hdr = (const L3Header *)(rxBuf + offset); /* 跨块直接越界读! */", tag: "💥 越界读 + 非对齐硬错", status: "bad", msg: "既忽略了跨块拆头，又在 ARM 上可能触发非对齐访问风险！" },
          { code: "/* 用 while 一次把整个 4KB 块吞完，假设每个块里最多只有 1 个子包段 */", tag: "💥 漏掉块内第二段", status: "bad", msg: "小段场景下 1 个 4KB `$36` 块可能同时包含上一段尾、新 L3 头和下一段头！" }
        ]
      }, "good", 0);
    }

    /* ================= o03：多节点扇出路由与 driving 防重入显微镜 ================= */
    mountMicroscope({
      id: "o03-router-microscope", p: "v3o03",
      playLabel: "▶ 自动慢放扇出与锁存",
      wires: ["w-o3-1", "w-o3-2", "w-o3-3"],
      metrics: ["route", "fanout", "stack", "policy"],
      shakeId: "b-o3-node",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "1 对 4 扇出派发", tone: "ok", w: [], m: ["路由表查 Target✓", "锚点1/2/3/4 并行", "单份载荷广播 ✓", "0 额外上传耗时✓"], cap: "第 0 步：DownloadRouter 查节点调用表，把同一份 L3 切片高效扇出给主控或 4 个同类子 ECU 锚点！", v: "<strong>一套路由通吃单播与广播：</strong>节点只关心统一 7 接口 + `Cancel`，上层编排器完全屏蔽硬件差异！" },
          { x: 340, y: 86, t: "driving=1 防递归 ✓", tone: "ok", w: ["w-o3-1", "w-o3-2"], m: ["driving=1 锁存 ✓", "同步回调仅置脏位", "外层 while 迭代✓", "栈深恒定 O(1) ✓"], cap: "第 1 步：某节点在 `Start()` 里**同步**调回了 `Done()`——因为 `driving==1`，回调不递归，只置标志让外层 `while` 迭代推进！", v: "<strong>✓ MISRA Rule 17.2 教科书级实现：</strong>彻底消灭深度同步回调引发的隐形栈溢出炸机！" },
          { x: 584, y: 86, t: "三策略精准收口 ✓", tone: "ok", w: ["w-o3-1", "w-o3-2", "w-o3-3"], m: ["CONTINUE_COLLECT", "ABORT_PLAN 急停", "SKIP_REST 跳过", "结果零错乱 ✓"], cap: "✓ 第 2 步：JobRunner 按任务类型选择失败策略（准备/下载遇错立刻 `ABORT_PLAN`；校验遇错 `CONTINUE_COLLECT` 收全结果）！", v: "<strong>🎉 编排引擎通关：</strong>无论节点是同步秒回还是异步耗时数秒，状态推进既不爆栈也不丢事件！" }
        ],
        stack_boom: [
          { x: 340, y: 86, t: "没加 driving 标志爆栈!", tone: "err", w: ["w-o3-1", "w-o3-2"], m: ["Step1->SyncDone->", "Step2->SyncDone->", "💥 递归 12 层!", "💥 栈溢出 HardFault!"], cap: "💥 惨案 1：取消了 `driving` 重入防线——当 4 个桩节点或快速节点全部同步返回 Done 时，调用栈像多米诺骨牌瞬间叠爆！", v: "<strong>💥 黄金 4 行防线：</strong>进推进器前查 <code>if (driving) { pending = 1; return; }</code>，用 <code>do..while(pending)</code> 展平！", cls: "danger" }
        ],
        late_cb: [
          { x: 584, y: 86, t: "取消后迟到回调污染!", tone: "err", w: ["w-o3-1", "w-o3-2", "w-o3-3"], m: ["任务1已 Abort", "开启任务2...", "💥 任务1迟到 Done!", "💥 误判任务2完成!"], cap: "💥 惨案 2：没给作业加递增 `jobToken` 代次号，也没等异步取消排空——旧会话迟到的一条 `Done` 把全新升级的状态机搅乱！", v: "<strong>🛡 双重护盾：</strong>① 异步 `Cancel` 等 `ABORT_DONE` 排空；② 回调校验当前运行 `jobToken` 才放行！", cls: "danger" }
        ],
        skip_fail: [
          { x: 584, y: 86, t: "锚点 3 写失败却被吞了!", tone: "warn", w: ["w-o3-2", "w-o3-3"], m: ["锚点1/2/4 OK ✓", "💥 锚点3 写入失败!", "若忽略继续激活", "⚠ 4 锚点版本分裂!"], cap: "⚠ 惨案 3：一对多扇出时锚点 3 返回写入失败，但聚合器只看了最后一个回调状态把错误吞了——导致车上 3 新 1 旧版本分裂！", v: "<strong>🛡 全员票决聚合：</strong>扇出节点必须用位图追踪每个成员完成态，任一必选节点失败立刻按策略升级为整体失败！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("o03-audit"), {
        good: [
          { code: "/* 防同步重入 */ if (ctx->driving) { ctx->needDrive = 1; return; } ctx->driving = 1; do { ... } while (...);", tag: "MISRA 17.2 零递归", status: "ok", msg: "把任意深度的同步回调链压缩成恒定 O(1) 调用栈深度，绝不爆栈。" },
          { code: "/* 三类失败策略 */ Prepare/Write -> ABORT_PLAN | Verify -> CONTINUE_COLLECT | Optional -> SKIP_REST", tag: "策略显式配置", status: "ok", msg: "不同阶段的错误处理意图写在计划表里，不靠层层 if-else 猜。" },
          { code: "/* 扇出位图聚合 */ pendingMask &= ~(1U << nodeIdx); errMask |= (ok ? 0U : (1U << nodeIdx));", tag: "无漏报无版本分裂", status: "ok", msg: "4 个锚点全部回执且 errMask==0 才算该块真正通过。" }
        ],
        bad: [
          { code: "void OnNodeDone(void) { RunNextStep(); /* 同步回调直接再调自己，栈深无上限! */ }", tag: "💥 隐形递归爆栈", status: "bad", msg: "实板异步慢速时测不出来，一上高速节点或主机测试直接 Stack Overflow！" },
          { code: "/* 扇出 4 个节点只要收到任意 1 个 Done 回调就推进下一块 */", tag: "💥 踩烂另外 3 个节点", status: "bad", msg: "另外 3 个节点还在写上一个块，缓冲区就被新块数据直接覆盖！" },
          { code: "/* 节点回调不核对会话/作业代次，直接写全局状态机 */", tag: "💥 野回调污染新会话", status: "bad", msg: "上一次超时中止的迟到回报会把下一次全新升级推向错误状态！" }
        ]
      }, "good", 0);
    }

    /* ================= o04：CYT2BL 双 Bank 硬件烧写与 Seal/Revert 显微镜 ================= */
    mountMicroscope({
      id: "o04-flash-microscope", p: "v3o04",
      playLabel: "▶ 自动慢放双 Bank 烧写",
      wires: ["w-o4-1", "w-o4-2", "w-o4-3"],
      metrics: ["erase", "prog", "seal", "swap"],
      shakeId: "b-o4-bank",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "护192K+按真实扇区擦", tone: "ok", w: [], m: ["留首 192KB 安全区", "CommitBank 解锁✓", "32KB大+8KB小擦✓", "0 越界 0 RWW ✓"], cap: "第 0 步：先由 HSM `CommitBank` 解锁非活动 Bank（0x12xx），避开首 192KB 安全/制造区，按真实 32KB+8KB 扇区表分段加锁擦除！", v: "<strong>真实扇区几何铁律：</strong>绝对不静态假设全 32KB，更不擦碰安全引导与制造数据区！" },
          { x: 340, y: 86, t: "512B 绕首16B Seal槽✓", tone: "ok", w: ["w-o4-1", "w-o4-2"], m: ["512B 整页递增写", "首16B Seal留0xFF", "2×8B+15×32B写页", "验签期间释放锁 ✓"], cap: "第 1 步：512B 整页递增写非活动 Bank；首页**绕开前 16B Seal 槽**（按 `2×8B + 15×32B` 写余下 496B），且 HSM 验签全程**不持 Flash 锁**！", v: "<strong>✓ 两招顶级工艺：</strong>① 留白 Seal 等验签过再封印；② 释锁验签不阻塞 NvM/Fee 读写！" },
          { x: 584, y: 86, t: "写 Seal→切Bank+防重翻", tone: "ok", w: ["w-o4-1", "w-o4-2", "w-o4-3"], m: ["HSM 验签 PASS ✓", "写入 16B Seal ✓", "防重复翻转标记 ✓", "失败可 Revert ✓"], cap: "✓ 第 2 步：验签 PASS 后回填 16B Seal，随后执行切 Bank；若激活异常则对比上电初始 Bank，必要时调 `SwitchBankRevert` 后悔药！", v: "<strong>🎉 双 Bank 烧写封神：</strong>配合下方 16 格双 Bank 沙盒与 RWW 红光演示，吃透 CYT2BL 硬件刷写全部细节！" }
        ],
        rww_crash: [
          { x: 340, y: 86, t: "擦写时同 Bank 偷读!", tone: "err", w: ["w-o4-1", "w-o4-2"], m: ["正在擦 Bank B...", "💥 ISR/DMA 读了 B!", "💥 违背 RWW 铁律!", "💥 立刻 AHB BusFault!"], cap: "💥 惨案 1：非活动 Bank 正在 SROM 擦写期间，应用代码或校验函数试图直接指针读取该 Bank（含缓存/DMA）——当场触发 AHB BusFault！", v: "<strong>💥 RWW 铁律：</strong>正在擦写的逻辑 Bank 严禁任何核、中断、向量表或 DMA 读取，必须等 SROM 完成并注意双核 8KB 缓存一致性！", cls: "danger" }
        ],
        double_flip: [
          { x: 584, y: 86, t: "连切两次 Bank 翻回旧版!", tone: "err", w: ["w-o4-1", "w-o4-2", "w-o4-3"], m: ["第1次: A -> B ✓", "💥 重入第2次: B -> A!", "重启跑回老版本!", "💥 客户投诉升级失效!"], cap: "💥 惨案 2：底层 `SwitchBank` 是翻转操作（Toggle）！没设“本次上电已切换”防重入护栏，重试时又翻回原 Bank A！", v: "<strong>🛡 幂等切 Bank 守则：</strong>切前对比当前工作 Bank 与上电初始 Bank，已翻过直接返回成功，出错才调 Revert！", cls: "danger" }
        ],
        dirty_seal: [
          { x: 340, y: 86, t: "下载时就写了首 16B Seal!", tone: "err", w: ["w-o4-1", "w-o4-2"], m: ["下到 50% 突然断电", "💥 Seal 槽已非 0xFF!", "无法二次补写 Seal", "💥 甚至误判有效包!"], cap: "💥 惨案 3：下载首页数据时忘了跳过前 16B Seal 槽直接全页写满——不但验签后再也写不进 Seal（Flash 不可二次写），还可能提前诱发错误启动！", v: "<strong>🛡 首页特殊写法：</strong>下载阶段按 `2×8B + 15×32B` 写 `offset 16..511`，前 16B 保持空白 `0xFF` 直至验签 PASS！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("o04-audit"), {
        good: [
          { code: "/* 首页绕 Seal */ WritePage0: skip [0..15] (keep 0xFF), write [16..511] via 2x8B + 15x32B", tag: "Seal 留待验签", status: "ok", msg: "保证包体没传完、验签没过前，新 Bank 永远处于未封印安全态。" },
          { code: "/* 验签释锁 */ ReleaseFlashLock(); StartHsmVerifyAsync(); /* 数秒验签绝不卡 NvM/Fee! */", tag: "业务零阻塞", status: "ok", msg: "释放 Flash 互斥锁让常规 Work Flash/NvM 写入与看门狗监控畅通无阻。" },
          { code: "/* 切 Bank 护栏 */ if (curBank == bootBank) SwitchBank(); /* 失败时按需 SwitchBankRevert */", tag: "防重翻+有后悔药", status: "ok", msg: "杜绝翻转两次变回旧版本，并在激活半途失败时安全回退。" }
        ],
        bad: [
          { code: "/* 下载期间未清双核 8KB 只读缓存就直接指针读新写的 0x12xx 做 CRC 校验 */", tag: "💥 读到过期缓存脏值", status: "bad", msg: "CYT2BL 双核各有 8KB Flash 只读缓存，写后读取必须处理缓存失效一致性！" },
          { code: "/* 在未做 BlankCheck 的 Work Flash 掉电半擦扇区上直接读值 */", tag: "💥 触发 ECC BusFault", status: "bad", msg: "Work Flash 掉电半擦区严禁直接读，必须先调 SROM BlankCheck 确认是否空白！" },
          { code: "/* 整个 3 分钟 OTA 从头到尾一直霸占全局 Flash 锁 */", tag: "💥 拖垮全车 NvM/Dem", status: "bad", msg: "应仅在单扇区擦/单页写短窗口持锁，释放间隙让 BSW 正常调度！" }
        ]
      }, "good", 0);
    }

    /* ================= o05：ABORTING + DRAINING 异步排空与 8 断电点显微镜 ================= */
    mountMicroscope({
      id: "o05-drain-microscope", p: "v3o05",
      playLabel: "▶ 自动慢放排空与掉电",
      wires: ["w-o5-1", "w-o5-2", "w-o5-3"],
      metrics: ["abort", "drain", "power", "next"],
      shakeId: "b-o5-next",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "DCM_CANCEL→ABORTING", tone: "ok", w: [], m: ["NRC 0x78 达 5×5s", "发 ABORT_REQ ✓", "新 FF00 回 0x21✓", "禁止抢清状态 ✓"], cap: "第 0 步：当刷写中断或 NRC `0x78` 达上限触发 `DCM_CANCEL` 时，主状态机立即转 `ABORTING`，期间任何新 `FF00` 均报 NRC `0x21` 忙！", v: "<strong>绝不“假装已经取消”：</strong>底层 SROM 擦写与 HSM 验签还在硬件里跑，贸然立刻回到 IDLE 会酿成并发惨案！" },
          { x: 340, y: 86, t: "DRAINING 等硬件全闲✓", tone: "ok", w: ["w-o5-1", "w-o5-2"], m: ["发 Node Cancel ✓", "等 CFls 空闲 ✓", "等 HSM 排空 ✓", "释放 Flash 锁 ✓"], cap: "第 1 步：主控刷写模块进入 `DRAINING` 排空态：静等正在进行的 CFls 硬件擦写与 HSM 异步任务彻底收尾并释放锁，再报 `ABORT_DONE`！", v: "<strong>✓ 两级异步排空：</strong>外层 `ABORTING` 等内层 `DRAINING` 汇报完毕，保证旧会话的最后一滴水排干净！" },
          { x: 584, y: 86, t: "干净回 IDLE + 8点耐掉电", tone: "ok", w: ["w-o5-1", "w-o5-2", "w-o5-3"], m: ["报 ABORT_DONE ✓", "安全回 IDLE ✓", "新 FF00 100% 绿✓", "8 断电点不死机✓"], cap: "✓ 第 2 步：收到 `ABORT_DONE` 后无尘回 `IDLE`；实板在 8 个生死断电点任意拔电瓶，重启都能从健康旧 Bank 或完整新 Bank 起跑！", v: "<strong>🎉 OTA 专题 6 章圆满收官：</strong>再联动下方 5 大量产排障沙盘，你已具备独立主导车规 OTA 架构与排障的专家功力！" }
        ],
        fake_idle: [
          { x: 584, y: 86, t: "不等排空立刻回 IDLE!", tone: "err", w: ["w-o5-1", "w-o5-2", "w-o5-3"], m: ["立刻回 IDLE", "新 FF00 马上进来!", "💥 旧 HSM 突然回调!", "💥 锁冲突/状态错乱!"], cap: "💥 惨案 1：收到取消指令直接 `state = IDLE`，1 秒后新升级启动，结果上一次没排空的 CFls/HSM 回调飞回来把新会话干崩！", v: "<strong>💥 取消必经 ABORTING→DRAINING：</strong>在底层硬件彻底空闲前绝不放行下一次 `FF00`（一律回 NRC `0x21`）！", cls: "danger" }
        ],
        power_mid_write: [
          { x: 340, y: 86, t: "写到 60% 拔电瓶!", tone: "ok", w: ["w-o5-1", "w-o5-2"], m: ["Bank B 半截未封印", "Bank A 完好无损✓", "上电仍启 Bank A✓", "WorkFlash先查空✓"], cap: "🛡 场景 2（断电点 #4）：刷到 60% 突然全车断电——因为 Bank B 的 16B Seal 槽仍空白且 Bank A 没动，重新上电稳稳跑回旧版！", v: "<strong>✓ 为什么不死机：</strong>靠“双 Bank 隔离 + 末步才写 Seal + Work Flash 先 BlankCheck”三道铁闸共同护航！" }
        ],
        ext_nor_tradeoff: [
          { x: 96, y: 86, t: "片内双Bank vs 片外NOR", tone: "warn", w: ["w-o5-1"], m: ["片内: 0停机快切换", "片外 PY25Q64: 8MB", "SPI 搬运多一步校验", "按容积/安全选型"], cap: "⚠ 场景 3（架构权衡）：片内双 Bank 零搬运切换最快，但单半仅 2MB；片外 PY25Q64HA-Auto（64Mbit）可暂存多 ECU 巨包，需配合二级 Boot 搬运与 OTP 校验！", v: "<strong>🛡 专家级架构视角：</strong>没有银弹！小体量强实时优先片内双 Bank，多核大包/回滚镜像仓库可结合片外车规 NOR！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("o05-audit"), {
        good: [
          { code: "/* 中止期间门禁 */ if (sm == SM_ABORTING && req == FF00) return NRC_0x21_BUSY_REPEAT_REQUEST;", tag: "护住排空窗口", status: "ok", msg: "明确告诉诊断仪“正在清理上一场残局请稍后重试”，彻底杜绝新旧会话撞车。" },
          { code: "/* DRAINING 收尾 */ Wait(CFls_Idle && Hsm_Idle) -> ReleaseFlashLock() -> Emit(ABORT_DONE);", tag: "零悬空锁零野回调", status: "ok", msg: "确保退出中止态时硬件空闲、锁已归零、后续不会再有任何迟到回调。" },
          { code: "/* 台架 8 点拔电 */ 覆盖擦除中/首页/写中/验签/写Seal/切Bank/子节点激活等 8 断电点实测", tag: "真台架硬证据", status: "ok", msg: "把每一个随机断电时刻都纳入自动化程控电源回归清单，杜绝纸面乐观。" }
        ],
        bad: [
          { code: "/* 收到 DCM_CANCEL 时直接 state = IDLE; lock = 0; 强行清零全局状态 */", tag: "💥 暴力清锁必炸机", status: "bad", msg: "底层 CFls/HSM 硬件还在跑，暴力清锁会让下一次请求直接与硬件状态机对撞！" },
          { code: "/* 只在 PC 单元测试里测了正常流 100% PASS，从未测过取消重入和随机断电 */", tag: "💥 量产最惨翻车源", status: "bad", msg: "真实车队 OTA 有 30% 会遇到信号断网、电瓶欠压、用户熄火，异常路径才是主战场！" },
          { code: "/* 没考虑片外 NOR（如 PY25Q64HA-Auto）SPI 擦除 64KB 耗时与片内喂狗周期的关系 */", tag: "⚠ 忽略外设时序预算", status: "warn", msg: "片外 NOR 块擦除同样长达数百毫秒，必须用轮询 WIP 位+非阻塞状态机推进！" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
