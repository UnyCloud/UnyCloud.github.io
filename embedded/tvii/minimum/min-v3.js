/* 最小系统卷 s00–s03 统一 V3 显微镜剧场与逐行审计引擎（零外部依赖，复用 shared/v3-stage.js） */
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
      if (btnAuto) btnAuto.textContent = cfg.playLabel || "▶ 自动慢放流程";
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

    /* ================= s00：三层“能运行”与隐藏地雷 ================= */
    mountMicroscope({
      id: "s00-layer-microscope", p: "s00",
      playLabel: "▶ 自动慢放三层通关",
      wires: ["w-l1-l2", "w-l2-l3", "w-wdt-rst"],
      metrics: ["layer", "wdt", "clk", "res"],
      shakeId: "b-l2",
      scenarios: {
        pass: [
          { x: 96, y: 84, t: "第①层通过", tone: "ok", w: [], m: ["① 芯片执行代码✓", "待进入任务", "IMO 8 MHz", "停在 Reset ✓"], cap: "第①层：SBC 3.3V 建立 + XRES_L 释放 → ROM/FlashBoot → CM0+ 停在用户 Reset_Handler。", v: "<strong>✓ 第①层证据齐全：</strong>芯片已能取指执行，但此时<strong>绝不能推断</strong> C 变量、OS 或 CAN 已就绪！" },
          { x: 340, y: 84, t: "第②层通过", tone: "ok", w: ["w-l1-l2"], m: ["② AUTOSAR 调度✓", "SBC 喂狗正常 ✓", "IMO / PLL 切中", "任务计数稳定递增"], cap: "第②层：CM4 建立 C 环境 → EcuM → StartOS → 周期任务按时喂 SBC 看门狗不复位！", v: "<strong>✓ 第②层通关：</strong>任务不仅能跑起来，还能连续跨过多个 SBC 看门狗超时窗口不重启！" },
          { x: 584, y: 84, t: "第③层通过✓", tone: "ok", w: ["w-l1-l2", "w-l2-l3"], m: ["③ CAN 目标工作✓", "SBC 喂狗正常 ✓", "16MHz ECO+PLL✓", "总线稳定收发 ✓"], cap: "✓ 第③层：16 MHz 晶体锁定 + 收发器退出 Standby + CAN 位时序准确 → 总线分析仪稳定收发！", v: "<strong>🎉 三层全部打通：</strong>每一层都有独立只读证据，排障时从最底层找第一处缺失证据即可秒定真凶！" }
        ],
        sbc_wdt: [
          { x: 340, y: 84, t: "漏喂 SBC 狗!", tone: "err", w: ["w-l1-l2", "w-wdt-rst"], m: ["② 卡死循环 ❌", "💥 SBC 超时拉复位!", "IMO 8 MHz", "💥 周期性重启!"], cap: "💥 隐藏地雷 1：任务代码本身没错，但上电后迟迟没去喂 HB-1 板上 SBC 的看门狗，SBC 定时一脚拉低 XRES_L！", v: "<strong>💥 “能连调试器但隔几百毫秒就从头跑”真凶：</strong>先读 <code>RES_CAUSE</code>！若显示外部 XRES 复位而非 SWD/WDT0，99% 是板上 SBC 看门狗在咬人！", cls: "danger" }
        ],
        imo_can: [
          { x: 584, y: 84, t: "IMO 跑 CAN!", tone: "err", w: ["w-l1-l2", "w-l2-l3"], m: ["③ 通信全挂 ❌", "SBC 喂狗正常 ✓", "⚠ 仍在 IMO ±2%", "💥 CAN 错误被动!"], cap: "💥 隐藏地雷 2：任务跑得好好的、串口也能打日志，但 CAN 一帧都发不出去——系统还停在粗糙的 ±2% 内部 IMO 上！", v: "<strong>💥 目标升级引入新依赖：</strong>跑空循环/LED 不需要外部晶体，但 CAN FD 要求高精度时钟，必须切到 16 MHz ECO 晶体 + PLL！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("s00-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("s00-audit"), {
        broken: [
          { code: "/* 调试器连上并停在 Reset_Handler → 汇报“芯片和软件都活了” */", status: "bad", tag: "❌ 跨层误判!", msg: "仅证明第①层（供电/复位/启动链），不能证明 C 环境(.data/.bss)、OS 调度或任何外设已工作！" },
          { code: "/* 上电只跑空循环测试任务，不管板上 SBC 看门狗服务 */", status: "bad", tag: "❌ 隐藏地雷周期复位!", msg: "HB-1 的 SBC 会在首个窗口超时后强行拉低 MCU XRES_L，必须把 SBC 看门狗服务纳入第②层最小系统！" },
          { code: "/* 没启 16MHz ECO 晶体直接拿默认 8MHz IMO 跑 CAN 500kbps */", status: "bad", tag: "❌ 时钟精度不达标!", msg: "IMO 精度约 ±2%，远超 CAN 对时钟容差的严格上限，必然导致采样点漂移并进入错误被动！" }
        ],
        fixed: [
          { code: "/* 分层打勾：① Reset停点/RES_CAUSE → ② 任务计数跨WDT窗口 → ③ CAN报文 */", status: "ok", tag: "✓ 证据链清晰", msg: "每增加一个目标功能就补齐对应前置条件与验收证据，绝不拿上一层结论代替下一层！" },
          { code: "/* 第②层即集成最小 SPI 喂狗/SBC 调试模式配置，消除周期硬复位 */", status: "ok", tag: "✓ 稳定持续运行", msg: "连续观察任务计数器远超 SBC 看门狗超时窗口不复位，才算第②层真正过关！" },
          { code: "/* 第③层通信前确认 ECO 16MHz + PLL LOCKED + 收发器切入 NORMAL 模式 */", status: "ok", tag: "✓ CAN 稳定收发", msg: "时钟精度、引脚复用、收发器供电与位时序全部对账无误！" }
        ]
      }, "broken", 0);
    }

    /* ================= s01：上电、复位与隐形引导链 ================= */
    mountMicroscope({
      id: "s01-rom-microscope", p: "s01",
      playLabel: "▶ 自动慢放隐形引导",
      wires: ["w-rom-fb", "w-fb-m0", "w-m0-m4"],
      metrics: ["stage", "bootst", "core", "ver"],
      shakeId: "b-fb",
      scenarios: {
        ok: [
          { x: 86, y: 84, t: "BootROM", tone: "ok", w: [], m: ["1. ROM 引导", "校验修调+eFuse", "CM0+ (IMO 8M)", "✓ 进入 FlashBoot"], cap: "第 0 步：复位释放后 CM0+ 固定从 0x0000_0000 执行片内 BootROM，加载修调并判定生命周期保护。", v: "<strong>第一棒（原厂 ROM）：</strong>用户无法修改，失败（仅 SECURE 校验不过）才会进入 DEAD 态。" },
          { x: 260, y: 84, t: "FlashBoot", tone: "ok", w: ["w-rom-fb"], m: ["2. Flash 引导", "读 TOC2 + 20ms窗", "开 SWD 脚(29)", "✓ 验入口通过"], cap: "第 1 步：SFlash 里的 FlashBoot 打开 SWD 调试口、等待 20ms 监听窗口、查 TOC2 找到用户镜像！", v: "<strong>第二棒（SFlash）：</strong>默认把 CM0+ 向量表设到 0x1000_0000，并把状态字写进 <code>IPC_STRUCT2.DATA0</code>。" },
          { x: 432, y: 84, t: "CM0+ 用户", tone: "ok", w: ["w-rom-fb", "w-fb-m0"], m: ["3. CM0+ 入口", "0xF000_0000 OK", "配 CM4 VTOR", "✓ 准备放行 CM4"], cap: "第 2 步：FlashBoot 经内核软复位跳进用户 CM0+ Reset_Handler，用户代码配置好 CM4 向量表！", v: "<strong>第三棒（用户分界线）：</strong>从这一刻起才正式进入你的启动代码范围！" },
          { x: 602, y: 84, t: "CM4 main✓", tone: "ok", w: ["w-rom-fb", "w-fb-m0", "w-m0-m4"], m: ["4. 双核就绪 ✓", "启动链全部通过", "CM4 运行 main()", "✓ 双核全活!"], cap: "✓ 第 3 步：CM0+ 写 CM4_PWR_CTL=ENABLED 放行 CM4 → CM4 搬 .data / 清 .bss → 顺利进 main()！", v: "<strong>🎉 五棒接力满分收官：</strong>记住只读取证法宝：<code>RES_CAUSE</code> + <code>IPC_STRUCT2.DATA0</code>！" }
        ],
        listen: [
          { x: 260, y: 84, t: "20ms 监听窗", tone: "warn", w: ["w-rom-fb"], m: ["2. 等待调试器", "⚠ 停在 SFlash!", "未到用户代码", "⚠ 正常现象/窗口期"], cap: "⚠ 现象还原：按下复位立刻暂停，PC 停在 0x1700_2xxx SFlash 地址里——芯片正处于默认的 20ms 监听窗口！", v: "<strong>⚠ 别误当成死机！</strong>FlashBoot 默认预留 20ms 监听窗口让调试器在用户代码破坏 SWD 前抢先接管；等窗口结束才会跳入用户程序！" }
        ],
        toc2_bad: [
          { x: 260, y: 84, t: "💥 镜像无效!", tone: "err", w: ["w-rom-fb"], m: ["💥 FlashBoot 停滞", "❌ TOC2/入口错!", "CM0+ 空转循环", "💥 永不到 main!"], cap: "💥 惨案现场：烧录地址与 TOC2 期望入口不匹配（或首字 SP/Reset 非法），FlashBoot 拒绝交权进入空转！", v: "<strong>💥 一招只读破案：</strong>不用瞎猜！直接让调试器只读 <code>IPC_STRUCT2.DATA0</code> 里的 FlashBoot 状态码，对照 D3 表 34-3 立刻定位具体错误原因！", cls: "danger" }
        ],
        cm4_novtor: [
          { x: 602, y: 84, t: "💥 CM4 跑飞!", tone: "err", w: ["w-rom-fb", "w-fb-m0", "w-m0-m4"], m: ["💥 CM4 失控!", "❌ 漏配 VTOR!", "CM4 读错向量表", "💥 秒进 HardFault!"], cap: "💥 经典翻车：CM0+ 忘了先写 CPUSS_CM4_VECTOR_TABLE_BASE 就直接把 CM4 放行，CM4 拿着无效地址直接跑飞！", v: "<strong>💥 放行 ≠ 准备好：</strong>CM0+ 必须<strong>先写对 1KB 对齐的 CM4 向量表基址</strong>，再写带密钥 <code>0x05FA</code> 的 <code>CM4_PWR_CTL=ENABLED</code>！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("s01-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("s01-audit"), {
        broken: [
          { code: "/* 程序没进 main，直接盲改 TOC2 和 eFuse 生命周期试试 */", status: "bad", tag: "❌ 极高变砖风险!", msg: "严禁盲改 eFuse/TOC2！先用调试器只读 PC、RES_CAUSE 和 IPC_STRUCT2.DATA0 查清卡在 ROM/FlashBoot 还是用户启动代码！" },
          { code: "CPUSS->CM4_PWR_CTL = (0x05FAu<<16) | 3u; /* 忘了先配 CM4_VECTOR_TABLE_BASE */", status: "bad", tag: "❌ CM4 取错栈/入口!", msg: "必须先设置 1 KB 对齐的 CM4 向量表地址，再释放 CM4 电源模式，否则 CM4 一醒即崩！" },
          { code: "/* 复位脉宽只有 80 ns（短于 100 ns 毛刺滤波阈值） */", status: "warn", tag: "⚠ 芯片根本没复位!", msg: "D1 表 31 规定 XRES_L 小于 100 ns 会被硬件滤掉，可靠复位脉宽须 ≥ 5 µs！" }
        ],
        fixed: [
          { code: "/* 只读三件套：PC 区间 + RES_CAUSE + IPC_STRUCT2.DATA0 精准判停点 */", status: "ok", tag: "✓ 零风险秒定位", msg: "不改任何保护区就能区分是监听窗口、镜像校验失败还是用户启动代码故障！" },
          { code: "CPUSS->CM4_VECTOR_TABLE_BASE = cm4_addr; CPUSS->CM4_PWR_CTL = 0x05FA0003u;", status: "ok", tag: "✓ 先指路后放行", msg: "确保 CM4 离开复位的第一拍就拿到精确的初始 SP 和 Reset_Handler！" },
          { code: "/* 核对 SBC 复位输出脉宽 ≥ 5 µs 且满足 0.3/0.7×VDDD 门限 */", status: "ok", tag: "✓ 硬件复位可靠", msg: "符合 D1 表 31 电气与时间要求，冷/热复位行为完全确定！" }
        ]
      }, "broken", 0);
    }

    /* ================= s02：AUTOSAR Mcu 三步切钟显微镜 ================= */
    mountMicroscope({
      id: "s02-mcu-microscope", p: "s02",
      playLabel: "▶ 自动慢放 Mcu 切钟",
      wires: ["w-s2-1", "w-s2-2", "w-s2-3"],
      metrics: ["api", "pll", "clk", "can"],
      shakeId: "b-s2-can",
      scenarios: {
        ok: [
          { x: 90, y: 84, t: "InitClock()", tone: "ok", w: [], m: ["① Mcu_InitClock", "ECO+PLL 启动中", "仍跑 IMO 8MHz", "待切精准时钟"], cap: "第 0 步：调用 Mcu_InitClock() 启动 16 MHz 外部晶体与 PLL，但此时总线指挥棒还没切换！", v: "<strong>第 1 步（只起振不切换）：</strong>程序照常踩着安全的内部 IMO 拍子跑，绝不冒险接未稳的 PLL！" },
          { x: 340, y: 84, t: "PLL_LOCKED✓", tone: "ok", w: ["w-s2-1"], m: ["② GetPllStatus", "LOCKED 已对齐 ✓", "等待分发指令", "就绪待切"], cap: "第 1 步：循环查询 Mcu_GetPllStatus()，直到硬件回传 MCU_PLL_LOCKED！", v: "<strong>第 2 步（死等对齐）：</strong>PLL 输出频率和相位完全咬住 16 MHz 晶体，杜绝毛刺飞车！" },
          { x: 586, y: 84, t: "Distribute✓", tone: "ok", w: ["w-s2-1", "w-s2-2", "w-s2-3"], m: ["③ DistributePll", "LOCKED ✓", "120/160MHz ECO✓", "CAN 采样稳如钟✓"], cap: "✓ 第 2 步：调用 Mcu_DistributePllClock() 正式把指挥棒切给 PLL——CPU 全速、CAN 精准对拍！", v: "<strong>🎉 AUTOSAR 标准三步闭环：</strong>拍子准了、换过去了、Flash 等待周期也同步到位！" }
        ],
        forgot_dist: [
          { x: 340, y: 84, t: "漏调第③步!", tone: "err", w: ["w-s2-1"], m: ["❌ 漏 Distribute!", "PLL 锁着没人用!", "⚠ 死守 IMO 8MHz", "💥 CAN 报错被动!"], cap: "💥 经典隐身 Bug：InitClock 和 WaitLocked 都做了，偏偏漏调 Mcu_DistributePllClock()！", v: "<strong>💥 为什么串口能打字但 CAN 一帧发不出？</strong>系统默默跑在 ±2% 的 IMO 8MHz 上，CAN 位时序彻底漂移，立刻触发错误被动！", cls: "danger" }
        ],
        ds_wake: [
          { x: 586, y: 84, t: "醒来忘切钟!", tone: "err", w: ["w-s2-2"], m: ["⚠ DeepSleep 唤醒", "PLL 休眠已关!", "⚠ 硬件回退 IMO", "💥 醒后 CAN 失联!"], cap: "💥 休眠唤醒踩坑：进 DeepSleep 时硬件自动关掉 ECO/PLL，醒来默认跑 IMO，应用忘重走三步切钟！", v: "<strong>💥 休眠前后铁律：</strong>DeepSleep 唤醒后必须重新检查/重锁并分发 PLL，才能恢复高精度 CAN 通信！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("s02-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("s02-audit"), {
        broken: [
          { code: "Mcu_InitClock(0); /* 没等锁也没调 DistributePllClock 直接启 CAN */", status: "bad", tag: "❌ 静默死跑 8MHz!", msg: "指挥棒根本没切给 PLL！CPU 和 CAN 全跑在误差 ±2% 的内部 IMO 上，CAN 立刻报错被动！" },
          { code: "Mcu_InitClock(0); Mcu_DistributePllClock(); /* 没轮询 GetPllStatus */", status: "bad", tag: "❌ 未锁定强切风险!", msg: "PLL 刚启动频率剧烈震荡且可能过冲，不死等 MCU_PLL_LOCKED 就切换会导致总线/取指崩溃！" },
          { code: "/* 从 DeepSleep 唤醒后直接调用 Can_Write() 发报文 */", status: "warn", tag: "⚠ 醒来仍在 IMO!", msg: "DeepSleep 期间 PLL 已关闭，唤醒后时钟停在 IMO，必须先恢复 ECO+PLL 分发再发 CAN！" }
        ],
        fixed: [
          { code: "Mcu_InitClock(0); while(Mcu_GetPllStatus() != MCU_PLL_LOCKED) {}", status: "ok", tag: "✓ 死等 PLL 锁相", msg: "配合超时护栏等待 PLL 完全稳定对齐 16 MHz 晶体！" },
          { code: "Mcu_DistributePllClock(); /* 先升 Flash WS 再切高速时钟树 */", status: "ok", tag: "✓ 正式移交高速拍", msg: "把各路 CLK_HF 正式切到锁定后的精准 PLL，CPU 与 CAN 均获准确时钟！" },
          { code: "/* EcuM 唤醒回调中重走时钟恢复与 PLL 分发，再解锁通信栈 */", status: "ok", tag: "✓ 唤醒通信零丢帧", msg: "保证每次出休眠都以精准晶体时钟回归 CAN 总线！" }
        ]
      }, "broken", 0);
    }

    /* ================= s03：三张地图与 ECC 先写后读显微镜 ================= */
    mountMicroscope({
      id: "s03-memmap-microscope", p: "s03",
      playLabel: "▶ 自动慢放四级地图",
      wires: ["w-s3-1", "w-s3-2", "w-s3-3"],
      metrics: ["map", "addr", "ecc", "ver"],
      shakeId: "b-s3-ram",
      scenarios: {
        ok: [
          { x: 86, y: 84, t: "MemMap 宏", tone: "ok", w: [], m: ["① MemMap 贴签", "VAR_INIT / NO_INIT", "编译期归类", "待链接落座"], cap: "第 0 步：源码用 START_SEC / STOP_SEC 给变量贴上分类标签，决定是否需要启动清零或拷贝。", v: "<strong>第 1 张地图（MemMap）：</strong>它只管贴输入段标签，不会凭空变出硬件 RAM！" },
          { x: 260, y: 84, t: "链接脚本", tone: "ok", w: ["w-s3-1"], m: ["② 链接器分座", "VMA 0x0800_0800+", "避开前 2KB 保留", "生成复制/清零表"], cap: "第 1 步：链接脚本按芯片物理地址图分配 LMA(Flash) 与 VMA(SRAM0)，避开前 2KB 原厂保留区。", v: "<strong>第 2 张地图（链接+.map）：</strong>确保所有输出段落在真实物理地址区间内不重叠。" },
          { x: 586, y: 84, t: "64位先写✓", tone: "ok", w: ["w-s3-1", "w-s3-2", "w-s3-3"], m: ["④ 启动先写后读✓", "SRAM0 0x0800_0800+", "ECC 校验位全有效✓", "✓ 变量可信可用!"], cap: "✓ 第 2 步：冷上电启动代码用 64 位宽写清零整片用户 SRAM 建立有效 ECC，再搬 .data！", v: "<strong>🎉 四级通关零故障：</strong>任何变量都能从源码→map→物理地址→上电时刻一一对账！" }
        ],
        spi_ptr: [
          { x: 432, y: 84, t: "💥 无总线地址!", tone: "err", w: ["w-s3-1", "w-s3-2"], m: ["❌ 硬件图越界!", "外部 SPI4 NOR", "不在 4GB 地址空间", "💥 指针无法直读!"], cap: "💥 翻车 1：想把大标定表放进板上 SPI4 外挂 NOR Flash 并用 const 指针直接解引用——根本没有总线地址！", v: "<strong>💥 芯片地址图铁律：</strong>HB-1 的外部 NOR 挂在普通 SPI 外设（SCB4）上，没有 XIP 内存映射！必须通过 SPI 驱动命令搬进 SRAM 才能读！", cls: "danger" }
        ],
        xres_lost: [
          { x: 586, y: 84, t: "💥 XRES 失忆!", tone: "err", w: ["w-s3-2", "w-s3-3"], m: ["⚠ 复位保留误解", "NO_INIT 保留段", "XRES=高压复位!", "💥 保留变量变乱码!"], cap: "💥 翻车 2：软件复位后 NO_INIT 变量好好的，SBC 拉低 XRES 复位后全变乱码——因为 XRES 属于高压类复位！", v: "<strong>💥 复位保留分两类：</strong>软件复位/WDT 属于低压复位可保 SRAM；<strong>POR / XRES 属于高压复位不保 SRAM</strong>，且需重初始化 ECC！", cls: "danger" }
        ],
        ecc_cold: [
          { x: 586, y: 84, t: "💥 冷启先读炸!", tone: "err", w: ["w-s3-3"], m: ["💥 启动顺序错误!", "未先写直接读 RAM", "❌ 随机 ECC 报错!", "💥 偶发 HardFault!"], cap: "💥 翻车 3：冷上电清零 .bss 之前，启动代码抢先读了一个 SRAM 状态字——随机数据+随机 ECC 瞬间炸总线错！", v: "<strong>💥 SRAM ECC 第一铁律（先写后读）：</strong>冷上电/高压复位后，必须先用 64 位宽写把目标 SRAM 刷一遍建立合法 ECC，绝不能先读再写！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("s03-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("s03-audit"), {
        broken: [
          { code: "const uint8_t *cal = (const uint8_t*)0x60000000; /* 想直读 SPI4 外部 NOR */", status: "bad", tag: "❌ 该地址不存在!", msg: "CYT2BL 的 SPI4 外挂 NOR 不在 CPU 直接寻址空间里，解引用立即触发 BusFault！必须经 SPI 驱动读取！" },
          { code: "if (ram_magic == 0xA5A5u) { /* 冷上电未清 SRAM 前先读状态字 */ }", status: "bad", tag: "❌ 冷启 ECC 炸弹!", msg: "POR/XRES 后 SRAM 数据与 ECC 位均随机！必须先查硬件寄存器 RES_CAUSE，若是冷启则先 64 位宽写刷清 SRAM！" },
          { code: "MEMORY { SRAM0 (rwx) : ORIGIN = 0x08000000, LENGTH = 256K } /* 占前2KB! */", status: "bad", tag: "❌ 踩踏原厂保留区!", msg: "D1 明确规定 SRAM0 首 2 KB（0x0800_0000–0x0800_07FF）供原厂引导/系统调用使用，用户段须从 0x0800_0800 起！" }
        ],
        fixed: [
          { code: "Spi_SyncTransmit(EXT_NOR_CH); /* 经 SPI4 协议搬运至 SRAM 缓冲 */", status: "ok", tag: "✓ 符合硬件边界", msg: "认清片内直寻址存储与片外通信总线的物理边界！" },
          { code: "if (is_cold_reset(SRSS->RES_CAUSE)) { zero_sram_64bit(); } /* 先判硬件 */", status: "ok", tag: "✓ 零 ECC 风险", msg: "先读复位原因寄存器，冷启/XRES 先 64 位整块刷清建合法 ECC，低压软复位才安全读取保留区！" },
          { code: "MEMORY { SRAM0 (rwx) : ORIGIN = 0x08000800, LENGTH = 254K }", status: "ok", tag: "✓ 避开前 2KB 安全", msg: "严格尊重原厂 SRAM0 保留区边界，无隐蔽踩踏！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
