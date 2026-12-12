/* c06 GPIO 与 HSIOM · V3 引脚 MOS 管与 HSIOM 32选1 电路显微镜（复用 shared/v3-stage.js） */
(function () {
  "use strict";

  function init() {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};

    const lab = document.getElementById("c06-pad-microscope");
    if (lab) {
      const q = id => lab.querySelector(`#${id}`);
      const scSel = q("c06-sc");
      const btnAuto = q("c06-auto");
      const btnNext = q("c06-next");
      const btnReset = q("c06-reset");
      const orb = q("c06-orb"), orbTxt = q("c06-orb-txt");
      const cap = q("c06-svg-cap"), verdict = q("c06-verdict");
      const mHsiom = q("c06-m-hsiom"), mDrv = q("c06-m-drv"), mIn = q("c06-m-in"), mVolt = q("c06-m-volt");
      const wires = ["w-src-mux", "w-mux-drv", "w-drv-pad", "w-pad-in"];

      let step = 0, timer = null;
      function stop() { if (timer) { clearInterval(timer); timer = null; } if (btnAuto) btnAuto.textContent = "▶ 自动慢放引脚电路"; }
      function metric(el, v, cls) {
        if (!el) return;
        const st = el.querySelector("strong");
        if (st) st.textContent = v;
        el.className = "v3-metric" + (cls ? " " + cls : "");
      }

      const SC = {
        pushpull: [
          { x: 90, y: 84, t: "OUT_SET=1", tone: "ok", w: [], hsiom: "0 (GPIO)", drv: "STRONG (推挽)", inn: "IN_EN=1", volt: "待输出", cap: "第 0 步：软件向 GPIO_PRT7_OUT_SET 写 1 准备驱动测试脚 P7.1 输出高电平。", v: "<strong>原子置位：</strong>用 <code>OUT_SET / OUT_CLR</code> 写 1 生效，无需读改写，天然防竞态！" },
          { x: 256, y: 84, t: "HSIOM=0", tone: "ok", w: ["w-src-mux"], hsiom: "0 (GPIO 接管)", drv: "STRONG (推挽)", inn: "IN_EN=1", volt: "路由中", cap: "第 1 步：HSIOM 多路器将控制权接给 GPIO 寄存器，同时接管 OUT 与 OUT_EN。", v: "<strong>HSIOM 放行：</strong>32 选 1 开关把 GPIO_OUT 送到输出驱动级。" },
          { x: 586, y: 84, t: "3.3V 强驱✓", tone: "ok", w: ["w-src-mux", "w-mux-drv", "w-drv-pad"], hsiom: "0 (GPIO)", drv: "上 PMOS 导通", inn: "回读 = 1", volt: "3.30 V ✓", cap: "✓ 第 2 步：推挽上管 PMOS 导通，稳稳把引脚推到 3.3 V 高电平！", v: "<strong>✓ 正常推挽输出：</strong>适合点对点单向输出（如 LED、CAN_TXD、SPI_MOSI/CLK），<strong>绝不能接多方共享复位线！</strong>" }
        ],
        od_fight: [
          { x: 256, y: 84, t: "误配推挽!", tone: "warn", w: ["w-src-mux", "w-mux-drv"], hsiom: "0 (GPIO)", drv: "STRONG ❌", inn: "IN_EN=1", volt: "3.3 V 强顶", cap: "⚠ 第 0 步：HB-1 协处理器复位线 COPB_RST_N 本应是开漏，却误配成推挽 STRONG 且输出高！", v: "<strong>⚠ 埋下隐患：</strong>外部调试器/对端此时准备把复位线拉低……" },
          { x: 586, y: 84, t: "💥 1.65V 顶牛!", tone: "err", w: ["w-src-mux", "w-mux-drv", "w-drv-pad"], hsiom: "0 (GPIO)", drv: "PMOS 对顶外部地!", inn: "逻辑态错乱", volt: "1.65 V 半高 💥", cap: "💥 惨案现场：MCU 上管硬推 3.3V、调试器硬拉 0V，两股大电流对顶出 1.65 V 半高电平！", v: "<strong>💥 硬件顶牛事故：</strong>不仅复位失败，还会产生数十毫安短路电流发热！共享低有效线（RST_N / I²C）<strong>必须配 <code>OD_DRIVESLOW</code> (模式 4)</strong>！", cls: "danger", stopAt: true }
        ],
        od_ok: [
          { x: 432, y: 84, t: "OD 写 0", tone: "ok", w: ["w-src-mux", "w-mux-drv", "w-drv-pad"], hsiom: "0 (GPIO)", drv: "OD_DRIVESLOW", inn: "回读 = 0", volt: "0.08 V (低)", cap: "第 0 步：开漏模式写 0 → 下管 NMOS 导通，可靠把共享复位线拉低！", v: "<strong>✓ 开漏拉低：</strong>此时上管 PMOS 永远不导通，绝不与任何外部器件打架。" },
          { x: 586, y: 84, t: "写 1 放手✓", tone: "ok", w: ["w-drv-pad", "w-pad-in"], hsiom: "0 (GPIO)", drv: "下管关断 (高阻)", inn: "回读 = 1", volt: "3.30 V (47kΩ上拉)", cap: "✓ 第 1 步：开漏写 1 → 上下管全关断放手，由板上 47 kΩ 外部上拉温柔拉高到 3.3 V！", v: "<strong>✓ 完美线与通信：</strong>任意一方想拉低都能随时接管，绝无半高电平！注意外部上拉 RC 上升时间 τ，写 1 后别立刻同拍回读。" }
        ],
        adc_leak: [
          { x: 586, y: 126, t: "1.65V 模拟", tone: "warn", w: ["w-pad-in"], hsiom: "0 (模拟脚)", drv: "误开内部下拉 ❌", inn: "IN_EN=1 ❌", volt: "分压被拉塌!", cap: "💥 模拟采样踩坑：P18.1 测电池分压却忘了关 IN_EN 且开了内部下拉，产生直通漏电并并联分压电阻！", v: "<strong>💥 电池电压偏低 13%~37% 真凶：</strong>① 中间电平令数字输入缓冲上下管同时微导通产生直通电流（crowbar current）；② 内部 25–100 kΩ 下拉并联进分压网！<strong>模拟脚必须 HIGHZ + IN_EN=0 + 关上下拉！</strong>", cls: "danger", stopAt: true }
        ],
        swd_lost: [
          { x: 256, y: 84, t: "改 HSIOM=0!", tone: "err", w: ["w-src-mux"], hsiom: "29(SWD)→0 ❌", drv: "SWD 断开!", inn: "调试口失联", volt: "💥 调试器掉线!", cap: "💥 调试断联惨案：Port_Init 误把 P23.6/P23.7 的 HSIOM 从 29 (DS#1 SWD) 改成了 GPIO/LIN！", v: "<strong>💥 程序一跑调试器就掉线：</strong>P23.4–P23.7 复位后由 Flash Boot 配成 <code>HSIOM=29</code>；一旦用户 Port_Init 覆盖它，调试器瞬间失联，须用 Connect-Under-Reset 救砖！", cls: "danger", stopAt: true }
        ]
      };

      function render() {
        const sc = scSel ? scSel.value : "pushpull";
        const list = SC[sc] || SC.pushpull;
        if (step >= list.length) step = list.length - 1;
        const f = list[step];
        wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
        moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
        if (cap) cap.textContent = f.cap;
        metric(mHsiom, f.hsiom, f.hsiom.indexOf("❌") >= 0 ? "err" : "ok");
        metric(mDrv, f.drv, f.drv.indexOf("❌") >= 0 || f.drv.indexOf("顶") >= 0 ? "err" : "");
        metric(mIn, f.inn, f.inn.indexOf("❌") >= 0 ? "err" : "");
        metric(mVolt, f.volt, f.volt.indexOf("💥") >= 0 || f.volt.indexOf("塌") >= 0 ? "err" : (f.volt.indexOf("✓") >= 0 ? "ok" : ""));
        if (verdict) { verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : ""); verdict.innerHTML = f.v; }
        if (f.tone === "err") pulseEl(q("b-pad"), "v3-shake-now");
      }

      if (btnNext) btnNext.addEventListener("click", () => { stop(); const list = SC[scSel.value]; if (step < list.length - 1) { step++; render(); } });
      if (btnReset) btnReset.addEventListener("click", () => { stop(); step = 0; render(); });
      if (scSel) scSel.addEventListener("change", () => { stop(); step = 0; render(); });
      if (btnAuto) {
        btnAuto.addEventListener("click", () => {
          if (timer) { stop(); return; }
          step = 0; render();
          btnAuto.textContent = "⏸ 暂停演示";
          timer = setInterval(() => {
            const list = SC[scSel.value];
            if (step < list.length - 1) { step++; render(); } else stop();
          }, 1250);
        });
      }
      render();
    }

    const audit = document.getElementById("c06-port-audit");
    if (audit && V3.mountLineAuditor) {
      V3.mountLineAuditor(audit, {
        broken: [
          { code: "Port_Config[COPB_RST_N] = { HSIOM=0, DRIVE_MODE=STRONG, OUT=1 };", status: "bad", tag: "❌ 推挽顶牛风险!", msg: "COPB_RST_N 外部已有上拉且可能被调试器拉低，配 STRONG 推挽高电平会引发大电流半高电平！必须配 OD_DRIVESLOW (模式 4)！" },
          { code: "Port_Config[VBAT_ADC_P18_1] = { DRIVE_MODE=PULLDOWN, IN_EN=1 };", status: "bad", tag: "❌ ADC 读数狂漂!", msg: "开启数字输入缓冲 IN_EN=1 与内部下拉会在电池分压网络上产生直通漏电并拉低 13%~37% 采样值！必须 HIGHZ + IN_EN=0！" },
          { code: "GPIO_PRT7->OUT |= (1u << 1); /* 多任务/中断下读改写翻转引脚 */", status: "bad", tag: "❌ RMW 竞态丢写!", msg: "任务读出 OUT 后若被中断打断改了同端口 P7.2，回到任务写回旧值就把中断刚改的 P7.2 冲掉了！必须改用 OUT_SET / OUT_CLR！" },
          { code: "Port_Config[P13_0..3] = { HSIOM=19 (SCB3 SPI) }; /* 但板上 0Ω 贴的是 UART! */", status: "warn", tag: "⚠ 与硬件装配脱节!", msg: "HB-1 的 P13.0–P13.3 经 0 Ω 电阻在 UART(HSIOM=17) 与 SPI(HSIOM=19) 间二选一，软件配置变体必须和 PCB 实贴 BOM 严格对齐！" }
        ],
        fixed: [
          { code: "Port_Config[COPB_RST_N] = { HSIOM=0, DRIVE_MODE=OD_DRIVESLOW, OUT=1 };", status: "ok", tag: "✓ 安全开漏线与", msg: "写 0 下管拉低复位，写 1 放手由外部上拉回高，绝不与外部器件对抗！" },
          { code: "Port_Config[VBAT_ADC_P18_1] = { DRIVE_MODE=HIGHZ, IN_EN=0 };", status: "ok", tag: "✓ 零直通纯净采样", msg: "上下管与数字输入缓冲全关，ADC 采样零分压误差！" },
          { code: "GPIO_PRT7->OUT_SET = (1u << 1); /* 单条写 1 置位，原子无锁 */", status: "ok", tag: "✓ 硬件单拍原子写", msg: "写 0 的位硬件完全忽略，同端口其他脚丝毫不受影响，满足 AUTOSAR Dio 原子要求！" },
          { code: "/* 明确构建变体：UART 贴装全选 ACT#5(17)，SPI 贴装全选 ACT#7(19) 同组 (0) */", status: "ok", tag: "✓ 软硬 BOM 一致", msg: "四根线全部来自同组 (0) 且与板上 0 Ω 贴装一一对账，零通信玄学！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
