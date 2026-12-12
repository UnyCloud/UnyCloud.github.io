/* Wave 3A：AUTOSAR 核心入口与通信（a00–a03）V3 显微镜剧场与逐行配置审计引擎 */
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

    /* ================= a00：AUTOSAR 四层写字楼 + 上下行电梯显微镜 ================= */
    mountMicroscope({
      id: "a00-stack-microscope", p: "a00",
      playLabel: "▶ 自动穿层演示",
      wires: ["w-a0-1", "w-a0-2", "w-a0-3"],
      metrics: ["layer", "iface", "ctx", "hw"],
      shakeId: "b-a0-mcal",
      scenarios: {
        tx_ok: [
          { x: 96, y: 86, t: "Rte_Write()", tone: "ok", w: [], m: ["顶楼 ASW", "信号抽象 ✓", "10ms Task", "不碰寄存器 ✓"], cap: "第 0 步：应用 SWC 只调用生成的 Rte_Write_P_Cmd(1)，完全不关心发到 CANA 还是 CANB。", v: "<strong>解耦核心：</strong>应用层只认信号名与物理含义，换 MCU 或换通道 0 行代码改动。" },
          { x: 340, y: 86, t: "Com→CanIf", tone: "ok", w: ["w-a0-1", "w-a0-2"], m: ["Services+EcuAb", "信号→I-PDU→L-PDU", "SchM 互斥 ✓", "路由查表 ✓"], cap: "第 1 步：Com 打包信号进 I-PDU，PduR 按表路由给 CanIf，CanIf 映射控制器与发送邮箱。", v: "<strong>分层翻译机：</strong>信号、I-PDU、L-PDU 与硬件帧逐层解耦，各自修改互不拖累。" },
          { x: 584, y: 86, t: "Can_Write ✓", tone: "ok", w: ["w-a0-1", "w-a0-2", "w-a0-3"], m: ["1 楼 MCAL ✓", "写 MRAM+TXBAR", "特权级合法 ✓", "CAN1_0 发出✓"], cap: "✓ 第 2 步：MCAL Can 驱动写入 CYT2BL CAN1_0 消息 RAM，经 P14.0/P14.1 与收发器送上总线！", v: "<strong>🎉 标准穿层闭环：</strong>各层只与相邻层通过 SWS 标准 API 对话，定位问题二分切层秒定根因。" }
        ],
        irq_up: [
          { x: 584, y: 86, t: "P2.1 拉低!", tone: "warn", w: [], m: ["物理引脚层", "SBC_INT_N ↓", "外部中断触发", "47kΩ 上拉拉低"], cap: "第 0 步：HB-1 上 SBC 有事件把 P2.1 拉低，经 CPUSS 路由进入 MCAL ICU/Port 中断上下文。", v: "<strong>下行变上行：</strong>硬件事件自底向上通知，但绝不能在 ISR 里死等慢速 SPI 通信！" },
          { x: 340, y: 86, t: "回调→置事件", tone: "ok", w: ["w-a0-3", "w-a0-2"], m: ["EcuAb / BSW", "通知 SBC 驱动", "快速退 ISR ✓", "切回 Task 读 SPI"], cap: "第 1 步：MCAL 回调 EcuAb，仅置标志或激活 OS 任务，随后由 Spi 队列在任务里读取 SBC 寄存器。", v: "<strong>✓ 中断黄金法则：</strong>ISR 极短清标志+发通知，跨总线读写交给任务态异步完成。" },
          { x: 96, y: 86, t: "SWC 获事件✓", tone: "ok", w: ["w-a0-3", "w-a0-2", "w-a0-1"], m: ["顶楼 ASW ✓", "Runnable 触发", "业务决策 ✓", "零越层依赖 ✓"], cap: "✓ 第 2 步：RTE 触发电源事件 SWC Runnable，业务按状态执行降功耗或故障处理。", v: "<strong>🎉 双向解耦完成：</strong>哪怕以后把 SBC 中断从 P2.1 换到 P6.0，顶楼 SWC 依然毫不知情。" }
        ],
        bypass_reg: [
          { x: 96, y: 86, t: "ASW 直写寄存器!", tone: "err", w: ["w-a0-1"], m: ["💥 越层违规!", "❌ #include reg.h", "用户态无权!", "💥 MemManage!"], cap: "💥 惨案 1：在 ASW 业务代码里直接解引用 0x4031xxxx 外设地址——开启 MPU/PPU 隔离后当场触发 Fault 死机！", v: "<strong>💥 绝禁在 ASW 摸寄存器：</strong>不仅破坏可移植性、与 MCAL 竞态打架，在安全 ECU 上会被硬件 MPU/PPU 直接枪毙！", cls: "danger" }
        ],
        cdd_abuse: [
          { x: 340, y: 86, t: "全塞进 CDD!", tone: "err", w: ["w-a0-1", "w-a0-2"], m: ["⚠ 滥用 CDD", "❌ 绕过 Spi 排队", "与标准驱动撞车!", "💥 数据错乱!"], cap: "💥 惨案 2：嫌配置麻烦把 SBC 读写和外部 Flash 全写进 CDD 偷摸 SCB4——结果跟标准 Spi 驱动抢 FIFO 撞得稀烂！", v: "<strong>⚠ CDD 仅作受控例外：</strong>只用于标准未覆盖或硬实时外设；共享总线器件必须纳入统一仲裁，不可私下偷摸！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a00-audit"), {
        good: [
          { code: "/* ASW */ Rte_Write_P_CanCmd_Req(CMD_WAKE);", tag: "纯信号接口", status: "ok", msg: "应用只通过 RTE 端口发业务语义，与引脚号和 CAN ID 彻底解耦。" },
          { code: "/* EcuAb */ IoHwAb_SetCanBStb(IOHWAB_NORMAL);", tag: "屏蔽极性", status: "ok", msg: "把高/低有效与具体引脚 P5.1 收口在 EcuAb，改板卡不改上层。" },
          { code: "/* MCAL */ Can_Write(CanConf_CanHardwareObject_Tx0, &pdu);", tag: "唯一摸硬件层", status: "ok", msg: "只有 MCAL Can 驱动按规范操作 CYT2BL CAN1_0 消息 RAM 与 TXBAR。" }
        ],
        bad: [
          { code: "/* ASW */ *(volatile uint32*)0x40310280U = 0U; // 直接写 P5.1", tag: "💥 越层硬编码", status: "bad", msg: "绕过 RTE/IoHwAb/Dio 直写端口寄存器：换脚必炸，开 MPU/PPU 直接进 HardFault！" },
          { code: "/* 手改生成文件 */ edit Rte.c & Can_PBcfg.c directly", tag: "💥 重新生成即丢失", status: "bad", msg: "所有生成物会在下次 ARXML 生成时被一键覆盖，配置必须回归工具链单源管理！" },
          { code: "/* ISR 内死等 */ while(Spi_GetStatus()!=SPI_IDLE) {}", tag: "💥 中断死锁", status: "bad", msg: "在中断里轮询依赖同级/低级中断推进的驱动，瞬间锁死整颗 CPU 触发看门狗复位！" }
        ]
      }, "good", 0);
    }

    /* ================= a01：EcuM + OS + SchM + BswM 启动接力显微镜 ================= */
    mountMicroscope({
      id: "a01-init-microscope", p: "a01",
      playLabel: "▶ 自动慢放启动链",
      wires: ["w-a1-1", "w-a1-2", "w-a1-3"],
      metrics: ["stage", "hash", "sched", "wdt"],
      shakeId: "b-a1-bswm",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "StartPreOS", tone: "ok", w: [], m: ["EcuM_Init", "Hash 一致 ✓", "无 OS/仅 Cat1", "Block I 初始化✓"], cap: "第 0 步：EcuM_Init 先跑 Block 0(Det) → 选 PB 配置 → 校验一致性 Hash → Block I(Mcu/Port/Wdg) → 调用 StartOS。", v: "<strong>StartPreOS 铁律：</strong>此时 OS 还没起来，绝不能调用依赖任务调度或异步 MainFunction 的阻塞操作！" },
          { x: 340, y: 86, t: "StartupTwo", tone: "ok", w: ["w-a1-1", "w-a1-2"], m: ["StartPostOS ✓", "SchM 四连 ✓", "Timing 启动 ✓", "MainFunc 运转✓"], cap: "第 1 步：自启动任务调 EcuM_StartupTwo：SchM_Start → BswM_Init → SchM_Init → SchM_StartTiming！", v: "<strong>反直觉但必记顺序：</strong>SchM_StartTiming 之后，各 BSW 模块的周期 MainFunction 才真正开始跳动！" },
          { x: 584, y: 86, t: "BswM→RUN ✓", tone: "ok", w: ["w-a1-1", "w-a1-2", "w-a1-3"], m: ["RUN 阶段 ✓", "BswM 规则 ✓", "Rte_Start ✓", "CANB 可发帧 ✓"], cap: "✓ 第 2 步：BswM 规则触发 EcuM_AL_DriverInitBswM 初始化 Can/Spi/Com，并调用 BswMRteStart 启动应用！", v: "<strong>🎉 启动全链路打通：</strong>配置→生成→镜像→PreOS→PostOS→RUN 每一步都有清晰接棒证据。" }
        ],
        hash_fail: [
          { x: 96, y: 86, t: "Hash 不匹配!", tone: "err", w: ["w-a1-1"], m: ["💥 启动中止", "❌ PB/PC 散列错", "进 ErrorHook!", "未初始化 BSW"], cap: "💥 惨案 1：只重新生成了 Can_PBcfg.c 却没重编预编译头——EcuMConfigConsistencyHash 校验失败，立刻掉进 EcuM_ErrorHook！", v: "<strong>🛡 这不是 Bug 是护身符：</strong>R22-11 §7.3.4 强制用散列防“半新半旧配置混用”，一旦触发必须全量同步重新生成并重编！", cls: "danger" }
        ],
        pre_timing: [
          { x: 340, y: 86, t: "漏 StartTiming!", tone: "err", w: ["w-a1-1", "w-a1-2"], m: ["⚠ 永远卡死", "Hash 一致 ✓", "❌ MainFunc 未跑!", "异步请求无回调"], cap: "💥 惨案 2：在 SchM_StartTiming 之前就调用异步 CAN/NvM 请求并死等完成标志——没人调用 MainFunction，永久卡死！", v: "<strong>💥 异步推进铁律：</strong>所有依赖周期函数的异步状态机，必须在 SchM_StartTiming 开启定时事件之后才能推进完成！", cls: "danger" }
        ],
        sbc_wdt: [
          { x: 584, y: 86, t: "SBC 超时拍板!", tone: "err", w: ["w-a1-1", "w-a1-2", "w-a1-3"], m: ["💥 上电偶发复位", "启动耗时过长", "Spi 初始化太晚", "💥 SBC 拉 XRES!"], cap: "💥 惨案 3：Spi 放太晚才初始化，HB-1 的 SBC 看门狗窗口先到期，一把拉低 XRES_L 把 MCU 拍回重启！", v: "<strong>💥 启动时间预算：</strong>上电到首次喂 SBC 看门狗总耗时必须严格小于 SBC 初始窗口；必要时提前至 Block I 或采用轮询首喂！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a01-audit"), {
        good: [
          { code: "EcuM_Init() -> InitZero(Det) -> DeterminePb() -> CheckHash() -> InitOne(Mcu,Port) -> StartOS();", tag: "PreOS 标准序", status: "ok", msg: "先开 Det、再验一致性 Hash、再配 Mcu/Port，最后进 StartOS 不返回。" },
          { code: "EcuM_StartupTwo(): SchM_Start() -> BswM_Init() -> SchM_Init() -> SchM_StartTiming();", tag: "PostOS 4 步", status: "ok", msg: "严格遵守 R22-11 表 7.2 顺序，先就绪临界区再打开周期调度时序。" },
          { code: "BswMRuleInitState = BSWM_UNDEFINED; ActionList = BSWM_TRIGGER;", tag: "首评可触发", status: "ok", msg: "初始态设为 UNDEFINED 时，首次评估为真即可稳稳触发初始化动作列表。" }
        ],
        bad: [
          { code: "InitZero() { Can_Init(pbCfg); /* 在 DeterminePb 之前用 PB! */ }", tag: "💥 顺序颠倒", status: "bad", msg: "Block 0 严禁使用后构建配置与 OS 服务；此时后构建指针尚未确定！" },
          { code: "BswMRuleInitState = BSWM_TRUE; Execution = BSWM_TRIGGER;", tag: "⚠ 首次评估不执行", status: "warn", msg: "规则初值已为 TRUE 且为边沿触发（TRIGGER），开机评估为真时因无跳变而不执行动作列表！" },
          { code: "/* 修改 Can 参数后仅替换 PBcfg.o，未重编 PC 宏 */", tag: "💥 触发 Hash 报错", status: "bad", msg: "Pre-Compile 与 Post-Build 版本脱节，触发 ECUM_E_CONFIGURATION_DATA_INCONSISTENT。" }
        ]
      }, "good", 0);
    }

    /* ================= a02：Mcu + Port + Dio 时钟引脚协同显微镜 ================= */
    mountMicroscope({
      id: "a02-mcu-port-microscope", p: "a02",
      playLabel: "▶ 自动慢放配钟配脚",
      wires: ["w-a2-1", "w-a2-2", "w-a2-3"],
      metrics: ["clk", "pll", "port", "dio"],
      shakeId: "b-a2-port",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "Mcu_InitClock", tone: "ok", w: [], m: ["IMO 8MHz", "PLL 正在起振", "未切主频", "安全等待 ✓"], cap: "第 0 步：Mcu_Init 后调 Mcu_InitClock(cfg)，启动 ECO 16 MHz 晶振与 PLL0，此时主时钟仍安全跑在 IMO。", v: "<strong>为什么不能一步切死：</strong>PLL 起振需要几百微秒，必须先确认锁定再切换主总线源！" },
          { x: 340, y: 86, t: "DistributePll ✓", tone: "ok", w: ["w-a2-1", "w-a2-2"], m: ["CLK_HF0=160M✓", "PLL_LOCKED ✓", "Flash WS 已配✓", "PERI 时钟就绪✓"], cap: "第 1 步：轮询 Mcu_GetPllStatus() == MCU_PLL_LOCKED 后调 Mcu_DistributePllClock()，高频时钟平稳切入！", v: "<strong>✓ 两步铁律：</strong>漏掉 DistributePllClock 时，虽然 PLL 锁了，但 CPU 和外设仍在 8 MHz 龟速跑！" },
          { x: 584, y: 86, t: "Port→Dio ✓", tone: "ok", w: ["w-a2-1", "w-a2-2", "w-a2-3"], m: ["时钟 100% ✓", "PLL 稳锁 ✓", "HSIOM+方向✓", "Dio 仅改电平✓"], cap: "✓ 第 2 步：Port_Init 一次性定死全部引脚复用(HSIOM)与上下拉，运行期 Dio_WriteChannel 干净利落翻转电平！", v: "<strong>🎉 职责切分完美：</strong>Port 管“长什么样/接哪个外设/方向”，Dio 只管“读/写 0 或 1”，互不越权！" }
        ],
        no_dist: [
          { x: 340, y: 86, t: "漏 Distribute!", tone: "err", w: ["w-a2-1"], m: ["❌ 仍是 8MHz!", "PLL 锁但未用!", "波特率全偏 20x!", "💥 CAN 全乱码!"], cap: "💥 惨案 1：只调了 Mcu_InitClock 忘了 Mcu_DistributePllClock——芯片一直跑在 8 MHz IMO，CAN 波特率全错、串口全是乱码！", v: "<strong>💥 极高频新手坑：</strong>务必在轮询到 <code>MCU_PLL_LOCKED</code> 后显式调用 <code>Mcu_DistributePllClock()</code>！", cls: "danger" }
        ],
        port_glitch: [
          { x: 584, y: 86, t: "Port 写顺序毛刺!", tone: "err", w: ["w-a2-1", "w-a2-2", "w-a2-3"], m: ["时钟正常", "PLL 正常", "💥 先开输出再设初值", "低有效脚闪低!"], cap: "💥 惨案 2：低有效引脚（如外部芯片复位或片选）先配输出模式再写默认高电平——上电瞬间拉低几微秒把外设误复位了！", v: "<strong>🛡 零毛刺法则：</strong>Port 配置必须设置正确的 <code>PortPinLevelValue</code> 初始输出值，确保先装数据寄存器再切输出驱动！", cls: "danger" }
        ],
        swd_brick: [
          { x: 584, y: 86, t: "改坏 SWD 脚!", tone: "err", w: ["w-a2-2", "w-a2-3"], m: ["时钟正常", "PLL 正常", "💥 P23.5/6 改 GPIO!", "💥 调试器断联!"], cap: "💥 惨案 3：Port_Init 配置表里误把 SWDIO/SWCLK 配成普通 GPIO——烧进去一上电调试器立刻失联，只能靠冷复位抢连！", v: "<strong>💥 保命核查项：</strong>审查 Port 配置表前先锁死 SWD 与 XRES 相关引脚，禁止在调试阶段随意改写复用！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a02-audit"), {
        good: [
          { code: "Mcu_InitClock(0); while(Mcu_GetPllStatus() != MCU_PLL_LOCKED){/*timeout*/} Mcu_DistributePllClock();", tag: "标准三步切钟", status: "ok", msg: "带超时防护等待 PLL 锁定，随后安全分发主时钟，杜绝半频或死循环。" },
          { code: "Port_Init(&Port_Config); /* 统一配置 HSIOM/驱动模式/安全初始电平 */", tag: "一次性定型", status: "ok", msg: "在 Block I 一次性完成所有引脚复用与默认安全电平，消除浮空与上电毛刺。" },
          { code: "Dio_WriteChannel(DioConf_DioChannel_CANB_STB, STD_LOW);", tag: "仅读写电平", status: "ok", msg: "Dio 绝不修改方向与复用，保证运行期极快且原子安全。" }
        ],
        bad: [
          { code: "Mcu_InitClock(0); /* 缺少 GetPllStatus 和 DistributePllClock! */", tag: "💥 未切主频", status: "bad", msg: "PLL 虽已启动但时钟树多路开关没切过去，全系统以 8 MHz 龟速运行且通信全废！" },
          { code: "/* 在未调 Port_Init 前调用 Can_Init 并发帧 */", tag: "💥 引脚未复用", status: "bad", msg: "HSIOM 仍为 GPIO 高阻态，CAN1_0 控制器内部在发，芯片物理脚上却纹丝不动！" },
          { code: "while(Mcu_GetPllStatus() != MCU_PLL_LOCKED) {} /* 无超时! */", tag: "⚠ 晶振坏即死锁", status: "warn", msg: "若板卡 16 MHz 晶振虚焊或负载电容错，无超时死循环将导致无法降级上报故障！" }
        ]
      }, "good", 0);
    }

    /* ================= a03：CAN 通信栈（Com → PduR → CanIf → Can → SBC）显微镜 ================= */
    mountMicroscope({
      id: "a03-canstack-microscope", p: "a03",
      playLabel: "▶ 自动慢放发帧",
      wires: ["w-a3-1", "w-a3-2", "w-a3-3"],
      metrics: ["pdu", "route", "mbox", "bus"],
      shakeId: "b-a3-canif",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "Com 打包信号", tone: "ok", w: [], m: ["Signal→I-PDU✓", "字节序/位长对齐", "PduGroup=START", "准备路由 ✓"], cap: "第 0 步：Com 按 DBC 布局将信号填入 8/64B I-PDU 缓冲区（处理 Intel/Motorola 字节序与触发属性）。", v: "<strong>Com 的职责：</strong>只管“信号怎么拼成字节流”以及“周期/变化触发”，不管底层是 CAN 还是 LIN！" },
          { x: 340, y: 86, t: "PduR→CanIf", tone: "ok", w: ["w-a3-1", "w-a3-2"], m: ["I-PDU→L-PDU✓", "路由表匹配 ✓", "查 HTH 邮箱 ✓", "Controller=STARTED"], cap: "第 1 步：PduR 按静态路由表把 I-PDU 交给 CanIf；CanIf 查对应 CAN ID 与发送句柄 HTH，检查控制器已启动。", v: "<strong>为什么要有 CanIf：</strong>把所有 CAN 控制器（片内+片外）和收发器抽象成统一接口，屏蔽邮箱与 ID 细节！" },
          { x: 584, y: 86, t: "Can→TxConfirm✓", tone: "ok", w: ["w-a3-1", "w-a3-2", "w-a3-3"], m: ["物理帧上总线✓", "ACK 收到 ✓", "TxConfirmation✓", "全栈闭环 ✓"], cap: "✓ 第 2 步：MCAL Can 写入 MRAM 发送；总线 ACK 后中断回调 CanIf_TxConfirmation → PduR → Com 完成闭环！", v: "<strong>🎉 CAN 栈全链验证：</strong>排障时在 Com / PduR / CanIf / Can 四站各设 1 个计数器，二分两刀秒定卡在哪一层！" }
        ],
        pdu_stopped: [
          { x: 96, y: 86, t: "PduGroup 未开!", tone: "err", w: [], m: ["❌ 静音拦截!", "Com 已打包", "I-PDU Group=STOP", "总线 0 帧!"], cap: "💥 惨案 1：Com_SendSignal 返回 E_OK，但 BswM 忘了把该发送 I-PDU Group 设为 START——Com 默默吞掉不往下发！", v: "<strong>💥 静默不发头号嫌疑：</strong>确认 ComM 已进 FULL_COMMUNICATION 且 BswM 已执行 <code>Com_IpduGroupStart</code>！", cls: "danger" }
        ],
        tx_busy: [
          { x: 340, y: 86, t: "CAN_BUSY 爆箱!", tone: "err", w: ["w-a3-1", "w-a3-2"], m: ["I-PDU 到达", "PduR 已送达", "💥 HTH 邮箱全满!", "TxQueue 溢出!"], cap: "💥 惨案 2：高频突发帧共用 1 个 BasicCAN 发送邮箱且未开 CanIf Tx 缓冲队列——Can_Write 返回 CAN_BUSY，报文直接丢包！", v: "<strong>🛡 防丢帧三板斧：</strong>关键周期帧配独立 FullCAN HTH；多路突发帧启用 CanIf TxBuffer 排队并合理设置发送优先级！", cls: "danger" }
        ],
        no_ack: [
          { x: 584, y: 86, t: "收发器未 Normal!", tone: "err", w: ["w-a3-1", "w-a3-2", "w-a3-3"], m: ["Can_Write=OK", "MRAM 已装填", "💥 CanTrcv=STANDBY", "无 TxConfirm!"], cap: "💥 惨案 3：协议栈一路绿灯直到 Can_Write=E_OK，但 CanTrcv 仍处 STANDBY 或总线没接 120Ω 终端/第二节点，永远等不到 ACK 与 TxConfirmation！", v: "<strong>💥 软件停在 Can_Write 后的真相：</strong>此刻协议栈没错，直接拿示波器量 CANH/CANL 差分电压与收发器模式脚！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a03-audit"), {
        good: [
          { code: "Com_IpduGroupStart(TxGroup_CANB, FALSE); /* 由 BswM 在 FULL_COM 动作列表执行 */", tag: "开启发送组", status: "ok", msg: "确保通信模式就绪后放行对应通道 I-PDU Group，避免上电乱发或静音。" },
          { code: "CanIfTxPduCanIdType = STANDARD_FD_CAN; CanIfTxPduHthIdRef = HTH_CANB_Tx0;", tag: "FD 标志+邮箱对齐", status: "ok", msg: "CAN FD 报文须与底层 CAN FD 控制器配置、BRS 及消息 RAM 数据区长度（64B）严格一致。" },
          { code: "CanIf_SetPduMode(Ctrl_CANB, CANIF_ONLINE);", tag: "放行收发通路", status: "ok", msg: "CanSM 在控制器 STARTED 且收发器 NORMAL 后设为 ONLINE，正式联通上下行。" }
        ],
        bad: [
          { code: "/* Com 发送信号，但 CanIf PduMode 仍处于 CANIF_OFFLINE */", tag: "💥 被 CanIf 拦截", status: "bad", msg: "CanIf_Transmit 会直接拒绝或丢弃；务必检查 CanSM 状态是否真正进入 FULL_COM。" },
          { code: "/* CanControllerBaudRateConfig 与总线上另一节点采样点相差 15% */", tag: "💥 物理层丢帧", status: "bad", msg: "即使标称波特率都是 500k/2M，采样点与 SJW 不匹配也会在长帧或高温下随机报 CRC/格式错！" },
          { code: "/* 在 CanIf_RxIndication (ISR) 里调用耗时的复杂运算 */", tag: "💥 拖垮中断实时性", status: "bad", msg: "接收回调通常运行在 CAN 中断上下文，必须快进快出，将重计算交给 OS 任务。" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
