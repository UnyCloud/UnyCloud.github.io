/* Wave 5B：配置实战后半卷（b04–b07）V3 时钟/引脚/CAN/诊断闭环显微镜与逐行审计引擎 */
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

    /* ================= b04：HB-1 系统与外设时钟实配显微镜 ================= */
    mountMicroscope({
      id: "b04-clk-microscope", p: "v3b04",
      playLabel: "▶ 自动慢放切钟实战",
      wires: ["w-b4-1", "w-b4-2", "w-b4-3"],
      metrics: ["eco", "ws", "pll", "peri"],
      shakeId: "b-b4-peri",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "起振 16MHz ECO", tone: "ok", w: [], m: ["ECO 16MHz 稳✓", "先设 MAIN_WS=1✓", "PERI 预分频 ÷2✓", "安全提速准备✓"], cap: "第 0 步：先启外部 16MHz 晶振 ECO 并等稳定，在切高频之前提前拉高 Flash 等待周期 MAIN_WS=1 与 PERI÷2！", v: "<strong>升频前两道保险：</strong>永远先配够 Flash Wait State 和慢速总线分频，再去切高频 PLL！" },
          { x: 340, y: 86, t: "PLL0 锁定 160MHz✓", tone: "ok", w: ["w-b4-1", "w-b4-2"], m: ["ECO=16MHz ✓", "MAIN_WS=1 ✓", "PLL0=160MHz ✓", "无毛刺切源 ✓"], cap: "第 1 步：等 Mcu_GetPllStatus() 返回 LOCKED 后调用 Mcu_DistributePllClock()，CM4 平滑切至 160MHz！", v: "<strong>✓ 等锁再切源：</strong>绝不在 PLL 还没锁定时强行分发，否则 CPU 吃到毛刺时钟瞬间跑飞！" },
          { x: 584, y: 86, t: "外设分频+示波器实测✓", tone: "ok", w: ["w-b4-1", "w-b4-2", "w-b4-3"], m: ["CLK_HF0=160M✓", "CLK_PERI=80M✓", "CAN=40/80M ✓", "实测精准 0 漂✓"], cap: "✓ 第 2 步：按需为 CAN/SCB/TCPWM 挂好独立外设分频器，并用 CLK_OUT 或定时器翻转脚实测频率，眼见为实！", v: "<strong>🎉 b04 实战闭环：</strong>所有上层 CAN 波特率、OS 1ms 节拍和 ADC 采样时间都站稳在精准晶振之上！" }
        ],
        no_ws: [
          { x: 340, y: 86, t: "漏升 Flash WS 就切160M!", tone: "err", w: ["w-b4-1", "w-b4-2"], m: ["ECO=16MHz ✓", "💥 MAIN_WS=0!", "切上 160MHz!", "💥 取指错 HardFault!"], cap: "💥 惨案 1：切上 160MHz 前忘了把 MAIN_WS 从 0 升到 1——Code Flash 来不及吐指令，CPU 在下一条指令当场 HardFault！", v: "<strong>💥 铁律顺序：</strong>升频“先加 WS 后切钟”；降频“先降钟后减 WS”，永远不准反过来！", cls: "danger" }
        ],
        eco_dead: [
          { x: 96, y: 86, t: "16MHz 晶振不起振!", tone: "err", w: ["w-b4-1"], m: ["💥 ECO_OK=0 死等!", "负载电容/焊盘错!", "卡死在 Mcu_Init!", "💥 退不了回 IMO!"], cap: "💥 惨案 2：晶振匹配电容值不对或虚焊，ECO 永远不起振——代码在 while(!ECO_OK) 里死等且没配超时回退和报错！", v: "<strong>🛡 硬件+软件双兜底：</strong>示波器 10× 探头量 ECO_OUT 波形，软件里必须给起振循环加超时保护与故障上报！", cls: "danger" }
        ],
        peri_over: [
          { x: 584, y: 86, t: "CLK_PERI 超 80MHz 红线!", tone: "err", w: ["w-b4-1", "w-b4-2", "w-b4-3"], m: ["HF0=160MHz ✓", "💥 PERI 分频=1!", "💥 飙到 160MHz!", "💥 外设随机失灵!"], cap: "💥 惨案 3：忘了配 CLK_PERI 二分频，让最高只能跑 80/100MHz 的外设桥直接吃 160MHz——低温能跑、一进高温全乱套！", v: "<strong>🛡 严守 Datasheet 时钟上限表：</strong>逐条核对 CM4(160M)、CM0+(100M)、PERI(80/100M) 与 CAN 时钟红线！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b04-audit"), {
        good: [
          { code: "/* 1. 先加等待与分频 */ set_flash_ws(1); set_peri_div(2); /* 满足 160MHz 硬件前提 */", tag: "先加保险再提速", status: "ok", msg: "杜绝切频瞬间 Flash 取指失败或外设总线超频崩溃。" },
          { code: "/* 2. 等锁分发 */ Mcu_InitClock(cfg); while (Mcu_GetPllStatus() != MCU_PLL_LOCKED && --t) {} Mcu_DistributePllClock();", tag: "带超时安全分发", status: "ok", msg: "既保证锁稳才切，又防止硬件晶振虚焊把系统永久卡死在无超时 while 里。" },
          { code: "/* 3. 实测对账 */ 导出时钟到观察脚或用 TCPWM 翻转 1kHz，示波器确认误差 < 100ppm", tag: "硬波形实测验收", status: "ok", msg: "用真实示波器波形验证不是悄悄退回 8MHz IMO 在假跑！" }
        ],
        bad: [
          { code: "Mcu_InitClock(cfg); Mcu_DistributePllClock(); /* 根本没等 PLL LOCKED! */", tag: "💥 喂给 CPU 乱码时钟", status: "bad", msg: "PLL 刚上电还在扫频抖动，直接分发会瞬间把总线和 CPU 震飞！" },
          { code: "/* 把 CAN 通信挂在精度 ±2% 的内部 IMO 上，完全不启用外部 16MHz 晶振 */", tag: "💥 CAN 帧大规模报错", status: "bad", msg: "CAN FD 高速数据段要求晶振级高精度时钟，用 IMO 在温漂下必爆错误帧！" },
          { code: "/* 配完时钟只看函数返回 E_OK，从没量过真实频率 */", tag: "⚠ 隐蔽 2 倍频错位", status: "warn", msg: "分频器多写 1 个 0 会让全系统慢一倍，直到调 CAN 才满世界找波特率问题！" }
        ]
      }, "good", 0);
    }

    /* ================= b05：Port 与 GPIO 实配点灯/输入显微镜 ================= */
    mountMicroscope({
      id: "b05-gpio-microscope", p: "v3b05",
      playLabel: "▶ 自动慢放点灯与读输入",
      wires: ["w-b5-1", "w-b5-2", "w-b5-3"],
      metrics: ["hsiom", "mode", "init", "meas"],
      shakeId: "b-b5-pad",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "先写安全初始电平", tone: "ok", w: [], m: ["OUT 先置安全态✓", "防止上电毛刺 ✓", "HSIOM=0(GPIO) ✓", "无误触发继电器✓"], cap: "第 0 步：先写目标引脚的初始输出锁存值（OUT），再使能推挽输出驱动——杜绝上电瞬间把外部负载误拉高 1 毫秒！", v: "<strong>安全输出顺序：</strong>先定初始电平，再开推挽驱动！控制电源使能或执行器引脚时这是救命细节！" },
          { x: 340, y: 86, t: "Port_Init 统一落地", tone: "ok", w: ["w-b5-1", "w-b5-2"], m: ["LED=Strong Out✓", "BTN=PullUp+IN✓", "SWD 锁定不动 ✓", "HSIOM 全就位 ✓"], cap: "第 1 步：Port_Init 一次性完成全板 48 脚复用与上下拉配置，数字输入脚务必打开输入缓冲 IN_EN=1！", v: "<strong>✓ 分清 Port 与 Dio：</strong>Port 管“长什么样/归谁管”，Dio 只管“高还是低”！" },
          { x: 584, y: 86, t: "Dio_Write + 示波器验✓", tone: "ok", w: ["w-b5-1", "w-b5-2", "w-b5-3"], m: ["Dio_FlipChannel✓", "脚上实测 3.3V✓", "按键读回低电平✓", "0 冲突零毛刺 ✓"], cap: "✓ 第 2 步：运行 Dio_WriteChannel/FlipChannel，在物理脚上实测干净 0V/3.3V 电平与准确按键状态回读！", v: "<strong>🎉 b05 实战闭环：</strong>已经拥有随时可调的“硬件示波器探针脚”，后续调调度、CAN、唤醒全靠它打标！" }
        ],
        no_in_en: [
          { x: 584, y: 86, t: "输入脚忘了开 IN_EN!", tone: "err", w: ["w-b5-1", "w-b5-2", "w-b5-3"], m: ["按键脚实测 3.3V✓", "💥 配成 Analog Hi-Z!", "IN_EN = 0 关闭!", "💥 Dio_Read 永远 0!"], cap: "💥 惨案 1：万用表量按键脚明明随按压在 3.3V/0V 切换，但 Dio_ReadChannel 永远返回 0——因为驱动模式错选了关断输入缓冲的模拟高阻！", v: "<strong>💥 3 秒定位：</strong>核对 <code>GPIO_PRT->CFG</code> 该脚的 <code>IN_EN</code> 位必须为 1！", cls: "danger" }
        ],
        kill_swd: [
          { x: 340, y: 86, t: "Port_Init 误改 P23.5/6!", tone: "err", w: ["w-b5-1", "w-b5-2"], m: ["💥 P23.5/6 改成 GPIO!", "SWD 瞬间断开!", "💥 芯片失联变砖!", "需 Reset-Halt 救援!"], cap: "💥 惨案 2：批量生成 Port 配置时不小心把 P23.5(SWDIO)/P23.6(SWCLK) 覆写成了普通 GPIO——一跑 Port_Init 调试器瞬间失联！", v: "<strong>💥 防变砖铁律：</strong>在 Port 配置表里将 SWDIO/SWCLK 显式锁死为 SWD 复用，变更前双人复核！", cls: "danger" }
        ],
        wrong_hsiom: [
          { x: 584, y: 86, t: "HSIOM 仍挂在 PWM 上!", tone: "warn", w: ["w-b5-2", "w-b5-3"], m: ["⚠ HSIOM != 0!", "Dio 改 OUT 寄存器✓", "但脚连的是 TCPWM!", "⚠ 外部电平纹丝不动!"], cap: "⚠ 惨案 3：调试器看 GPIO_PRT->OUT 确实翻了，但芯片引脚毫无反应——一查 HSIOM_PRT->PORT_SEL 发现引脚还连在某个未启用的外设上！", v: "<strong>🛡 双寄存器核对：</strong>用 Dio 控制引脚时，确认 <code>HSIOM_SEL == 0 (GPIO)</code> 且 <code>DRIVE_MODE == Strong</code>！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b05-audit"), {
        good: [
          { code: "/* Port 账本核对 */ LED: HSIOM=GPIO, Strong Drive, Init=LOW | BTN: Pull-Up, IN_EN=1", tag: "方向缓冲全正确", status: "ok", msg: "上电无毛刺，数字输入缓冲开启，外设与通用 IO 界限清晰。" },
          { code: "/* 防误改调试口 */ PortPin_P23_5(SWDIO) & P23_6(SWCLK) 保持调试复用且禁止运行期改向", tag: "保住救命通道", status: "ok", msg: "杜绝一烧进固件就把板子锁死的尴尬事故。" },
          { code: "/* 实测验证 */ 反转 LED 脚并用万用表核对物理脚号与原理图一致，再回读输入脚高低态", tag: "软硬逐脚对齐", status: "ok", msg: "排除原理图画错脚号或软件端口序号算错一位的低级错误。" }
        ],
        bad: [
          { code: "/* 给高电平有效驱动大电流开关的引脚，先开输出高电平再在 5ms 后拉低 */", tag: "💥 上电误动作毛刺", status: "bad", msg: "外部继电器/电机或电源使能脚会被误触发 5ms，引发硬件冲击！" },
          { code: "/* 把外部已有 3.3V 上拉的按键脚错配成 Strong Drive Output Low */", tag: "💥 推挽短接烧脚", status: "bad", msg: "一按按键或直接和外部电源短接产生过大短路电流，烧毁引脚输出级！" },
          { code: "/* 调 Dio_WriteChannel 没反应就怀疑芯片坏了，从没查过 HSIOM 复用值 */", tag: "⚠ 漏查门禁路由", status: "warn", msg: "HSIOM 不等于 0 时，OUT 寄存器根本连不到物理焊盘上！" }
        ]
      }, "good", 0);
    }

    /* ================= b06：HB-1 CAN FD 配置与收发实通显微镜 ================= */
    mountMicroscope({
      id: "b06-can-microscope", p: "v3b06",
      playLabel: "▶ 自动慢放 CAN 收发",
      wires: ["w-b6-1", "w-b6-2", "w-b6-3"],
      metrics: ["stb", "bit", "bus", "rxtx"],
      shakeId: "b-b6-bus",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "唤醒收发器 + 120Ω", tone: "ok", w: [], m: ["STB/EN=Normal✓", "CANH-L=60Ω ✓", "40MHz CAN 时钟✓", "物理层通畅 ✓"], cap: "第 0 步：先拉通物理层！配置 CAN1_0 TX/RX 引脚 + 拉低/配置 HB-1 收发器 STB 进入 Normal 模式，并测总线终端电阻≈60Ω！", v: "<strong>调 CAN 先查物理层：</strong>一半发不出报文的原因根本不在软件，而在收发器休眠或没接 120Ω 终端电阻！" },
          { x: 340, y: 86, t: "500k/2M 采样点对齐", tone: "ok", w: ["w-b6-1", "w-b6-2"], m: ["Nom 500kbps ✓", "Data 2Mbps ✓", "SP=80% / 75% ✓", "Controller=START"], cap: "第 1 步：对齐仲裁段 500kbps 与数据段 2Mbps 波特率、采样点与 SJW，按序切换 Can_SetControllerMode(STARTED)！", v: "<strong>✓ 时钟与采样点要算死：</strong>拿 b04 实测的 CAN 根时钟代入分频公式，与 CANoe/分析仪逐项核对！" },
          { x: 584, y: 86, t: "实收 ACK + RX 回调✓", tone: "ok", w: ["w-b6-1", "w-b6-2", "w-b6-3"], m: ["ACK 收到 ✓", "TEC=0, REC=0 ✓", "TxConf 触发 ✓", "RxInd 收到回包✓"], cap: "✓ 第 2 步：分析仪看到精准 ID 与载荷并回 ACK，MCU 收到 TxConfirmation 与对方回复的 RxIndication，TEC/REC 全为 0！", v: "<strong>🎉 b06 CAN 全栈贯通：</strong>现在已经打通车载主干网络，可以支撑 UDS 诊断和 OTA 升级了！" }
        ],
        no_ack: [
          { x: 584, y: 86, t: "没接对端 / 收发器静音!", tone: "err", w: ["w-b6-1", "w-b6-2", "w-b6-3"], m: ["MCU 不断重发!", "💥 0 ACK 应答!", "TEC 飙到 128!", "💥 Error Passive!"], cap: "💥 惨案 1：只接了示波器没接第二个 CAN 节点（或分析仪配成 Listen-Only 静音模式）——没人回 ACK，MCU 疯了一样重发同一帧！", v: "<strong>💥 CAN 协议常识：</strong>正常收发必须至少有 2 个开启应答的节点在线（或先开片内回环自测再接总线）！", cls: "danger" }
        ],
        stb_sleep: [
          { x: 96, y: 86, t: "忘了切收发器 Normal!", tone: "err", w: ["w-b6-1"], m: ["💥 STB 仍悬空/休眠!", "TXD 引脚有波 ✓", "💥 CANH/L 一条直线!", "完全发不上总线!"], cap: "💥 惨案 2：示波器测 MCU 的 TXD 脚波形极漂亮，但 CANH/CANL 差分线纹丝不动——收发器控制脚 STB/SBC 模式还停在 Standby！", v: "<strong>🛡 拿双通道示波器一测就穿：</strong>通道 1 测 TXD、通道 2 测 CANH，有 TXD 没 CANH 100% 是收发器供电或模式脚没打开！", cls: "danger" }
        ],
        baud_err: [
          { x: 340, y: 86, t: "CAN 根时钟差 2 倍!", tone: "err", w: ["w-b6-1", "w-b6-2"], m: ["以为根钟 40MHz", "💥 实际是 80MHz!", "发出 1Mbps 错帧!", "💥 分析仪爆 Error!"], cap: "💥 惨案 3：配置工具里填的 CAN 输入时钟 40MHz 跟 b04 实际配出来的 80MHz 对不上，发出去的位宽缩水一半，满屏 Stuff/Form Error！", v: "<strong>🛡 示波器量 1 bit 宽度：</strong>500kbps 对应单 bit 精准 2.00μs，拿示波器光标一卡立刻知道时钟对不对！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b06-audit"), {
        good: [
          { code: "/* 1. 物理层 */ 收发器切 Normal + 总线两端 120Ω 并联实测 ≈ 60Ω + 对端节点非静音在线", tag: "物理层零隐患", status: "ok", msg: "先排掉 80% 的非软件类硬件/接线/终端电阻坑。" },
          { code: "/* 2. 时序核对 */ f_CAN = 40MHz -> 500k(80 TQ, SP=80%) / 2M(20 TQ, SP=75%)，与分析仪一致", tag: "采样点精确对齐", status: "ok", msg: "保障仲裁段与 FD 高速数据段在长线束上依然零错误帧。" },
          { code: "/* 3. 分级自证 */ 先片内 Loopback 通中断/回调 → 再接总线验证真实收发 + TEC/REC = 0", tag: "逐层定位极快", status: "ok", msg: "一分钟即可彻底切割“软件驱动错”与“外部总线/收发器错”。" }
        ],
        bad: [
          { code: "/* 用只有 1 颗 ECU 的空总线直接发帧，看到满屏重试以为驱动死循环 */", tag: "💥 无人回 ACK", status: "bad", msg: "CAN 协议规定发帧必须有另一节点在 ACK 槽拉显性，单节点空发永远重传！" },
          { code: "/* 配了标准 11 位滤波器，却往总线上发 29 位扩展帧苦等 RxIndication */", tag: "💥 滤波器全拦杀", status: "bad", msg: "硬件滤波器直接丢弃不匹配帧，连中断都不会产生！" },
          { code: "/* 没把 CAN 中断挂进 NVIC 或没调 Can_MainFunction_Read() 就等收包 */", tag: "💥 中断/轮询双缺", status: "bad", msg: "硬件 FIFO 早就收到报文且溢出了，但上层软件压根没人去搬！" }
        ]
      }, "good", 0);
    }

    /* ================= b07：正常运行与故障诊断闭环显微镜 ================= */
    mountMicroscope({
      id: "b07-diag-microscope", p: "v3b07",
      playLabel: "▶ 自动慢放排障闭环",
      wires: ["w-b7-1", "w-b7-2", "w-b7-3"],
      metrics: ["health", "fault", "record", "recover"],
      shakeId: "b-b7-act",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "四项健康指标在线", tone: "ok", w: [], m: ["心跳+负载 <60%✓", "双狗准时喂 ✓", "CAN TEC/REC=0✓", "0 HardFault ✓"], cap: "第 0 步：正常运行绝不是“灯在闪”！建立四项可量化心跳：任务周期精度、CPU 负载、栈水印与通信错误计数！", v: "<strong>可观测才叫能运行：</strong>没有监控基线，偶发重启和慢速内存泄漏根本发现不了！" },
          { x: 340, y: 86, t: "注入故障→现场留痕", tone: "ok", w: ["w-b7-1", "w-b7-2"], m: ["拔总线 / 停喂狗", "RES_CAUSE/CFSR✓", "Dem 记 DTC 快照✓", "黑匣子不丢 ✓"], cap: "第 1 步：主动做故障注入测试（拔 CAN、模拟任务超时、模拟 ECC/Fault）——确认硬件寄存器与 Dem 黑匣子准确抓到现场！", v: "<strong>✓ 不做故障注入=裸奔上车：</strong>只有亲手触发并读回故障证据，才能证明你的保护和诊断真能救命！" },
          { x: 584, y: 86, t: "可控恢复 + $19 读回✓", tone: "ok", w: ["w-b7-1", "w-b7-2", "w-b7-3"], m: ["Bus-Off 自恢复✓", "看门狗重启清态✓", "UDS $19 读 DTC✓", "量产级闭环 ✓"], cap: "✓ 第 2 步：故障解除后系统按预期自恢复（CAN 恢复通信、复位后记录上次死因），诊断仪 $19 能读出完整故障码！", v: "<strong>🎉 配置实战全卷收官：</strong>从断电万用表到全链路健康监控与诊断闭环，你已经跑通完整车规 Bring-up 流程！" }
        ],
        silent_reset: [
          { x: 340, y: 86, t: "重启就清空故障现场!", tone: "err", w: ["w-b7-1", "w-b7-2"], m: ["半夜重启 1 次!", "💥 没设 NoInit 区!", "CFSR/PC 全被清零!", "💥 永远复现不了!"], cap: "💥 惨案 1：车在路上偶发复位，结果启动汇编把整块 SRAM 全清零了，又没把 RES_CAUSE/HardFault 栈帧存进 NoInit/NvM——死无对证！", v: "<strong>🛡 留住遗书：</strong>在链接脚本划出 256B <code>.noinit</code> 黑匣子，复位/Fault 时记下 PC/LR/CFSR/RES_CAUSE 供重启后上报！", cls: "danger" }
        ],
        wdg_fake: [
          { x: 584, y: 86, t: "在 1ms 中断里瞎喂狗!", tone: "err", w: ["w-b7-1", "w-b7-2", "w-b7-3"], m: ["主业务 Task 死锁!", "💥 1ms ISR 仍在喂狗!", "双狗全被骗过!", "💥 永久僵尸车机!"], cap: "💥 惨案 2：为了图省事把喂狗代码放进高优定时器中断里——主任务早就死锁了，中断还在欢快喂狗，整车永远不会自救！", v: "<strong>💥 看门狗头号禁区：</strong>绝不在纯定时 ISR 里无条件喂狗！必须由 WdgM 汇总各关键任务活体检查点后统一喂狗！", cls: "danger" }
        ],
        no_recover: [
          { x: 584, y: 86, t: "拔插总线后永久哑巴!", tone: "warn", w: ["w-b7-2", "w-b7-3"], m: ["⚠ 拔线进 Bus-Off", "插回线束恢复物理", "💥 没配 CanSM 恢复!", "⚠ 需拔电瓶才好!"], cap: "⚠ 惨案 3：瞬态电磁干扰或拔插线束导致进 Bus-Off，但没开启 CanSM 快慢自恢复——节点永久静音，车主只能拔电瓶重启！", v: "<strong>🛡 故障必测恢复链：</strong>每一个异常检测点都必须配套测试“故障解除后能否自动回到正常态”！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b07-audit"), {
        good: [
          { code: "/* 黑匣子留痕 */ FaultHandler 存 PC/LR/CFSR/HFSR/RES_CAUSE 至 .noinit，重启后写入 Dem/NvM", tag: "偶发重启有遗书", status: "ok", msg: "再也不用面对“昨天重启了一次但现在复现不了”的绝望场景。" },
          { code: "/* 活体喂狗 */ 仅当所有关键周期任务均按时打卡 WdgM_CheckpointReached() 才触发喂狗", tag: "真监控不造假", status: "ok", msg: "任一核心业务死锁都会在规定窗口内被双狗精准识别并拉起自救。" },
          { code: "/* 故障注入验收 */ 逐项实测：短路 CAN→Bus-Off 自恢复、停喂狗→RES_CAUSE 记 WDT、$19 读回 DTC", tag: "闭环真验证", status: "ok", msg: "确保监测、记录、上报、恢复四环节全部在实板上跑通。" }
        ],
        bad: [
          { code: "void Timer_1ms_ISR(void) { Wdg_SetTriggerCondition(100); /* 盲目喂狗大忌! */ }", tag: "💥 掩盖主任务死锁", status: "bad", msg: "主循环都挂死了还在不停喂狗，看门狗彻底沦为摆设！" },
          { code: "void HardFault_Handler(void) { while(1) {} /* 既不存现场也不触发安全复位 */ }", tag: "💥 死挂且无现场", status: "bad", msg: "量产车里一旦进 HardFault 既不留证也不自救，直接整车功能瘫痪！" },
          { code: "/* 仅凭“串口在打印 Hello”就宣称系统长期稳定，从没测过 24h 栈水印和重置计数 */", tag: "⚠ 缺乏量化基线", status: "warn", msg: "缓慢的栈增长、偶发隐形重启和 CAN 错误帧累积必须靠量化计数器暴露。" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
