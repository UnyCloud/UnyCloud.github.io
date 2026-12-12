/* c04 复位与启动 · V3 芯片显微镜级四大互动动画引擎（复用 shared/v3-stage.js） */
(function () {
  "use strict";

  function initAll() {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};

    /* =====================================================================
     * 实验 ①：上电四棒接力芯片显微镜（680×210 动态 SVG + 5 套故障剧本）
     * ===================================================================== */
    const bootLab = document.getElementById("c04-boot-microscope");
    if (bootLab) {
      const q = id => bootLab.querySelector(`#${id}`);
      const scSel = q("c04-sc");
      const btnAuto = q("c04-auto");
      const btnNext = q("c04-next");
      const btnReset = q("c04-reset");
      const stageTxt = q("c04-stage-txt");
      const caption = q("c04-svg-cap");
      const verdict = q("c04-boot-verdict");

      const mClk = q("c04-m-clk"), mIpc = q("c04-m-ipc"), mCm4 = q("c04-m-cm4"), mSwd = q("c04-m-swd");
      const pkt = q("c04-orb"), pktTxt = q("c04-orb-txt");
      const wires = ["w-hw-rom", "w-rom-fb", "w-fb-m0", "w-m0-m4", "w-m4-ok"];
      const boxes = ["b-hw", "b-rom", "b-fb", "b-m0", "b-m4"];

      let step = 0;
      let timer = null;

      function stopAuto() {
        if (timer) { clearInterval(timer); timer = null; }
        if (btnAuto) btnAuto.textContent = "▶ 自动慢放四棒接力";
      }

      function setMetric(el, val, tone) {
        if (!el) return;
        const st = el.querySelector("strong");
        if (st) st.textContent = val;
        el.className = "v3-metric" + (tone ? " " + tone : "");
      }

      const SCENARIOS = {
        normal: [
          { x: 64, y: 112, orb: "断电", tone: "ok", w: [], clk: "0 MHz (断电)", ipc: "0x0000_0000", cm4: "OFF", swd: "未供电", cap: "待命：点击「▶ 自动慢放四棒接力」或「下一棒」，亲眼观察接力棒如何依次唤醒双核！", vCls: "", v: "<strong>阶段 0 / 5 · 上电前：</strong>全芯片断电，外部 16 MHz 晶体与主电源均未工作。" },
          { x: 64, y: 112, orb: "3.3V+XRES", tone: "ok", w: ["w-hw-rom"], clk: "IMO 8 MHz", ipc: "0x0000_0000", cm4: "RESET (关)", swd: "GPIO 默认态", cap: "起跑枪：VDDD 稳定且 XRES_L 释放 +265 µs，片内 IMO 8 MHz 自动起振，CM0+ 先起跑！", vCls: "", v: "<strong>阶段 1 / 5 · 硬件释放复位：</strong>电源监控通过、XRES_L 拉高 ≥0.7×VDDD，CM0+ 立即用内部 8 MHz IMO 从 <code>0x0000_0000</code> 取指，<strong>不需要外部晶振</strong>，CM4 仍保持复位锁死。" },
          { x: 196, y: 112, orb: "ROM Boot", tone: "ok", w: ["w-hw-rom", "w-rom-fb"], clk: "IMO+FLL 100MHz", ipc: "未写入", cm4: "RESET (关)", swd: "GPIO 默认态", cap: "第 1 棒 ROM Boot：核对生命周期与出厂修调，⚠ 顺手清零 SRAM 末尾 2 KB（Errata 138）！", vCls: "", v: "<strong>阶段 2 / 5 · ROM Boot（0x0000_0000）：</strong>CM0+ 执行固化 ROM 代码，加载校准参数，并按默认配置将时钟升至 100 MHz 后移交 SFlash。" },
          { x: 336, y: 112, orb: "TOC2+20ms", tone: "ok", w: ["w-rom-fb", "w-fb-m0"], clk: "100 MHz (TOC2)", ipc: "0xA100_0100 ✓", cm4: "RESET (关)", swd: "SWD 已开启 ✓", cap: "第 2 棒 Flash Boot：读 TOC2 (0x1700_7C00) → 开 SWD 引脚 → 等 20 ms 调试窗 → 写成功码到 IPC[2]！", vCls: "", v: "<strong>阶段 3 / 5 · Flash Boot（SFlash）：</strong>验证 TOC2 指向的 CM0+ 镜像合法，写 <code>0xA100_0100</code> 到 <code>IPC_STRUCT[2].DATA0</code>，正式跳入用户 <code>0x1000_0000</code>！" },
          { x: 476, y: 112, orb: "0x05FA_0003", tone: "ok", w: ["w-fb-m0", "w-m0-m4"], clk: "100 MHz", ipc: "已备份到 RAM", cm4: "释放中 → ON", swd: "SWD 已开启 ✓", cap: "第 3 棒 CM0+ Reset_Handler：备份 RES_CAUSE/IPC2 → 32 位全字清 SRAM 建 ECC → 带密钥 0x05FA 放行 CM4！", vCls: "", v: "<strong>阶段 4 / 5 · CM0+ 用户入口：</strong>先用汇编 32 位全字清零 SRAM 建立合法 7 位 ECC，再写 <code>CM4_VECTOR_TABLE_BASE</code>（1024 B 对齐）和 <code>CM4_PWR_CTL = 0x05FA_0003</code> 唤醒大哥 CM4F！" },
          { x: 614, y: 112, orb: "OS 160MHz!", tone: "ok", w: ["w-m0-m4", "w-m4-ok"], clk: "ECO+PLL 160MHz", ipc: "双核握手完成", cm4: "RUNNING ✓", swd: "SWD 正常", cap: "✓ 第 4 棒 CM4F main()：打开 16 MHz 外部晶振 + PLL 锁相 160 MHz → EcuM_Init → StartOS → 首个周期任务起跑！", vCls: "", v: "<strong>🎉 阶段 5 / 5 · 全链路通关！</strong>双核全部点亮运行，首个 AUTOSAR 周期任务准时激活！" }
        ],
        bad_sign: [
          null, null, null,
          { x: 336, y: 112, orb: "验签失败!", tone: "err", w: ["w-rom-fb"], clk: "100 MHz", ipc: "0xF100_0100 ❌", cm4: "RESET (死锁)", swd: "视保护态", cap: "💥 卡死在第 2 棒：SECURE 模式下 CM0+ 镜像签名校验失败，Flash Boot 写错码 0xF100_0100 并停机！", vCls: "danger", v: "<strong>💥 故障定位（第 2 棒 Flash Boot 拦截）：</strong>读 <code>IPC_STRUCT[2].DATA0 = 0xF100_0100 (CY_FB_ERROR_INVALID_APP_SIGN)</code>！用户代码一行都没执行，请检查烧录镜像签名或 TOC2 偏移，<strong>不要去查 main()！</strong>", stopAt: true }
        ],
        no_ecc: [
          null, null, null, null,
          { x: 476, y: 112, orb: "💥 ECC 炸机!", tone: "err", w: ["w-fb-m0"], clk: "100 MHz", ipc: "0xA100_0100 ✓", cm4: "RESET (未放行)", swd: "可连 CM0+", cap: "💥 卡死在第 3 棒：冷上电未先做 32 位全字清零 SRAM 就压栈/8 位写，瞬间触发 2-bit ECC HardFault！", vCls: "danger", v: "<strong>💥 故障定位（冷上电必死、热复位却正常）：</strong>Flash Boot 已经成功（<code>IPC2=0xA100_0100</code>），但 CM0+ 入口跳过了 32 位全字清 SRAM ECC，冷上电直接撞进 HardFault，根本来不及放行 CM4！", stopAt: true }
        ],
        no_key: [
          null, null, null, null,
          { x: 476, y: 112, orb: "漏 0x05FA!", tone: "warn", w: ["w-fb-m0"], clk: "100 MHz", ipc: "0xA100_0100 ✓", cm4: "睡死 (OFF!)", swd: "CM4 断点永不中", cap: "⚠ 卡死在交接门：CM0+ 写 CM4_PWR_CTL = 0x0000_0003 漏了高 16 位密码 0x05FA，硬件静默丢弃！", vCls: "warn", v: "<strong>⚠ 故障定位（CM0+ 活蹦乱跳、CM4 断点永远不中）：</strong>写 <code>CM4_PWR_CTL</code> 必须带上高 16 位解锁密钥 <code>0x05FA</code>（即 <code>0x05FA_0003</code>），漏写密钥硬件不报错但完全忽略，CM4 永远停在 Reset！", stopAt: true }
        ],
        no_xtal: [
          null, null, null, null, null,
          { x: 614, y: 112, orb: "等 ECO 超时!", tone: "warn", w: ["w-m0-m4"], clk: "IMO 100MHz (ECO 死)", ipc: "0xA100_0100 ✓", cm4: "卡在 ECO_READY", swd: "双核均可连 ✓", cap: "⚠ 破除迷思：外部 16 MHz 晶振完全没焊，前 4 棒居然全跑通了！直到 CM4 开 ECO 才卡死在等待循环！", vCls: "warn", v: "<strong>⚠ 专家真相（进不了用户入口别先拆晶振！）：</strong>ROM Boot、Flash Boot、CM0+ 放核全部靠片内 IMO 运行！晶振坏了照样跑进 CM4，只会卡在 <code>Mcu_InitClock()</code> 等待 <code>ECO_READY</code> 的地方！", stopAt: true }
        ]
      };

      function getFrame(sc, idx) {
        const arr = SCENARIOS[sc] || SCENARIOS.normal;
        return (arr[idx] && arr[idx] !== null) ? arr[idx] : SCENARIOS.normal[idx];
      }

      function maxStepFor(sc) {
        const arr = SCENARIOS[sc] || SCENARIOS.normal;
        for (let i = 0; i < arr.length; i++) {
          if (arr[i] && arr[i].stopAt) return i;
        }
        return 5;
      }

      function render() {
        const sc = scSel ? scSel.value : "normal";
        const mx = maxStepFor(sc);
        if (step > mx) step = mx;
        const f = getFrame(sc, step);

        wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
        boxes.forEach((bid, idx) => {
          const el = q(bid);
          if (!el) return;
          el.classList.remove("v3-glow-ok", "v3-glow-err", "v3-shake-now");
          const rect = el.querySelector("rect");
          if (idx === step - 1) {
            if (f.tone === "err") {
              if (rect) rect.setAttribute("stroke", "#FF8585");
              el.classList.add("v3-glow-err");
              pulseEl(el, "v3-shake-now");
            } else if (f.tone === "warn") {
              if (rect) rect.setAttribute("stroke", "#F2C18B");
              pulseEl(el, "v3-shake-now");
            } else {
              if (rect) rect.setAttribute("stroke", "#3DDBD9");
              el.classList.add("v3-glow-ok");
            }
          } else {
            if (rect) rect.setAttribute("stroke", idx < step - 1 ? "#34D399" : "#3E5D7C");
          }
        });

        moveOrb(pkt, pktTxt, f.x, f.y, f.orb, f.tone, step > 0);
        if (stageTxt) stageTxt.textContent = `当前进度：第 ${step} / ${mx} 步`;
        if (caption) caption.textContent = f.cap;
        setMetric(mClk, f.clk, f.tone === "err" ? "err" : (step >= 5 && f.tone === "ok" ? "ok" : ""));
        setMetric(mIpc, f.ipc, f.ipc.indexOf("❌") >= 0 ? "err" : (f.ipc.indexOf("✓") >= 0 ? "ok" : ""));
        setMetric(mCm4, f.cm4, f.cm4.indexOf("RUNNING") >= 0 ? "ok" : (f.cm4.indexOf("死") >= 0 ? "err" : "warn"));
        setMetric(mSwd, f.swd, f.swd.indexOf("✓") >= 0 ? "ok" : "");
        if (verdict) {
          verdict.className = "v3-verdict" + (f.vCls ? " " + f.vCls : "");
          verdict.innerHTML = f.v;
        }
        if (btnNext) btnNext.setAttribute("aria-disabled", String(step >= mx));
      }

      if (btnNext) btnNext.addEventListener("click", () => { stopAuto(); const mx = maxStepFor(scSel.value); if (step < mx) { step++; render(); } });
      if (btnReset) btnReset.addEventListener("click", () => { stopAuto(); step = 0; render(); });
      if (scSel) scSel.addEventListener("change", () => { stopAuto(); step = 0; render(); });
      if (btnAuto) {
        btnAuto.addEventListener("click", () => {
          if (timer) { stopAuto(); return; }
          step = 0; render();
          btnAuto.textContent = "⏸ 暂停演示";
          timer = setInterval(() => {
            const mx = maxStepFor(scSel.value);
            if (step < mx) { step++; render(); }
            else stopAuto();
          }, 1200);
        });
      }
      render();
    }

    /* =====================================================================
     * 实验 ②：7 大复位源分层冲击波动画（冷复位 vs 热复位）
     * ===================================================================== */
    const rstLab = document.getElementById("c04-reset-lab");
    if (rstLab) {
      const q = id => rstLab.querySelector(`#${id}`);
      const chips = Array.from(rstLab.querySelectorAll("[data-rst]"));
      const dSram = q("rst-d-sram"), dRes = q("rst-d-res"), dSwd = q("rst-d-swd"), dClk = q("rst-d-clk"), dIo = q("rst-d-io");
      const out = q("rst-verdict");
      const wavePath = q("rst-wave-wire");
      const waveLbl = q("rst-svg-src");
      const waveKind = q("rst-svg-kind");

      const RSTS = {
        por:   { name: "POR 上电冷复位", kind: "高压冷复位域", sram: ["wiped", "随机雪花（ECC 失效!）"], res: ["wiped", "清空旧低压位"], swd: ["wiped", "退回 GPIO"], clk: ["wiped", "切回 IMO 8MHz"], io: ["wiped", "全回高阻"], cls: "danger", msg: "<strong>❄ POR 冷上电：破坏力最大！</strong>SRAM 断电后变成随机乱码，未经 32 位全字清零绝不能压栈或 8 位写；此前残留的 WDT/SW 原因位全部被清空。" },
        xres:  { name: "XRES_L 外部引脚复位", kind: "高压外部复位域", sram: ["partial", "供电未断常保留（但末尾 6KB 必覆写）"], res: ["wiped", "清空旧低压位 · 仅记 XRES"], swd: ["wiped", "退回 GPIO"], clk: ["wiped", "切回 IMO 8MHz"], io: ["wiped", "全回高阻"], cls: "warn", msg: "<strong>⚠ XRES_L 外部复位（HB-1 最易混淆）：</strong>SBC 看门狗超时、SBC 欠压、调试器按 Reset 全都会拉低 XRES_L！MCU 侧只能看到 <code>RESET_XRES</code> 且清掉了旧低压位，必须在 SPI 就绪后去读 SBC 寄存器查真凶！" },
        bod:   { name: "BOD 欠压掉电复位", kind: "高压供电监控域", sram: ["wiped", "内容不可信（按失效处理）"], res: ["wiped", "仅记 BODVDDD/VCCD"], swd: ["wiped", "退回 GPIO"], clk: ["wiped", "切回 IMO 8MHz"], io: ["wiped", "全回高阻"], cls: "danger", msg: "<strong>💥 BOD 欠压复位：</strong>供电跌破安全阈值被硬件强行拉停！必须按冷复位同等对待，严禁信任任何 SRAM 残留数据。" },
        wdt:   { name: "WDT 看门狗超时复位", kind: "低压逻辑热复位域", sram: ["kept", "大部保留（⚠ 末尾 6KB 仍覆写）"], res: ["kept", "累加置位 RESET_WDT（须写1清）"], swd: ["partial", "重跑 Flash Boot 复原"], clk: ["wiped", "退回 IMO → 重走启动"], io: ["wiped", "外设与 IO 复位"], cls: "", msg: "<strong>🔥 WDT 热复位：</strong>供电不断，<code>RES_CAUSE</code> 保留并累加 <code>RESET_WDT</code>（软件读完务必写 1 清除，否则下次误判！）；共享区旧 Ready=1 可能还在，必须用代次/魔数鉴别！" },
        mcwdt: { name: "MCWDT 多计数器看门狗复位", kind: "低压逻辑热复位域", sram: ["kept", "大部保留（⚠ 末尾 6KB 仍覆写）"], res: ["kept", "累加置位 MCWDT0/1 标志"], swd: ["partial", "重跑 Flash Boot 复原"], clk: ["wiped", "退回 IMO → 重走启动"], io: ["wiped", "外设与 IO 复位"], cls: "", msg: "<strong>🔥 MCWDT 热复位：</strong>每个核可配独立 MCWDT 监控任务死循环，定位方式与 WDT 相同：尽早读 <code>RES_CAUSE</code> 后写 1 清零，结合 <code>.noinit</code> 故障黑匣子记录卡死前的 PC/任务 ID。" },
        sw:    { name: "SW_RESET 软件主动复位", kind: "低压逻辑热复位域", sram: ["kept", "大部保留（OTA 切 Bank 常用）"], res: ["kept", "累加置位 RESET_SOFT"], swd: ["partial", "重跑 Flash Boot 复原"], clk: ["wiped", "退回 IMO → 重走启动"], io: ["wiped", "外设与 IO 复位"], cls: "", msg: "<strong>🔥 软件复位（如 UDS $11 01 / OTA 切 Bank）：</strong>通过向 <code>AIRCR.SYSRESETREQ</code> 写密钥触发；正是靠它热重启后保留 <code>.noinit</code> 里的升级请求标志，但切记避开 SRAM 末尾 6 KB（Errata 138）！" },
        csv:   { name: "CSV 时钟监控丢失复位", kind: "低压时钟故障域", sram: ["kept", "大部保留"], res: ["kept", "累加置位 RESET_CSV_HF/REF"], swd: ["partial", "重跑 Flash Boot 复原"], clk: ["wiped", "强制切回片内 IMO 救命"], io: ["wiped", "外设与 IO 复位"], cls: "warn", msg: "<strong>⚠ CSV 时钟丢失复位：</strong>当外部 16 MHz 晶体停振或 PLL 失锁，硬件时钟监控器触发复位并自动切回内部 IMO，第一时间在 <code>RES_CAUSE</code> 里记录 <code>CSV</code> 铁证！" }
      };

      function applyCard(el, pair) {
        if (!el) return;
        el.className = "rst-domain-card " + pair[0];
        el.querySelector("strong").textContent = pair[1];
        pulseEl(el, pair[0] === "wiped" ? "v3-shake-now" : "v3-pop-now");
      }

      function selectRst(key) {
        const d = RSTS[key] || RSTS.por;
        chips.forEach(c => c.classList.toggle("active", c.getAttribute("data-rst") === key));
        applyCard(dSram, d.sram);
        applyCard(dRes, d.res);
        applyCard(dSwd, d.swd);
        applyCard(dClk, d.clk);
        applyCard(dIo, d.io);
        if (waveLbl) waveLbl.textContent = d.name;
        if (waveKind) waveKind.textContent = d.kind;
        if (wavePath) {
          wavePath.setAttribute("stroke", d.cls === "danger" ? "#FF8585" : (d.cls === "warn" ? "#F2C18B" : "#3DDBD9"));
          setWire(wavePath, true, { fast: d.cls === "danger" });
        }
        if (out) {
          out.className = "v3-verdict" + (d.cls ? " " + d.cls : "");
          out.innerHTML = d.msg;
        }
      }

      chips.forEach(c => c.addEventListener("click", () => selectRst(c.getAttribute("data-rst"))));
      selectRst("por");
    }

    /* =====================================================================
     * 实验 ③：TOC2_FLAGS.CLOCK_CONFIG + IPC_STRUCT[2].DATA0 启动诊断解码仪
     * ===================================================================== */
    const tocLab = document.getElementById("c04-toc2-lab");
    if (tocLab) {
      const q = id => tocLab.querySelector(`#${id}`);
      const clkSel = q("toc2-clk-sel");
      const ipcSel = q("toc2-ipc-sel");
      const clkOut = q("toc2-clk-out");
      const ipcOut = q("toc2-ipc-out");

      const CLKS = {
        "0": ["IMO 8 MHz（最低功耗，最慢启动）", "启动交接时主频仅 8 MHz，若你的启动代码里要清零 512 KB SRAM 或做软件校验，耗时约比 100 MHz 慢 12 倍，须注意 SBC 看门狗窗口！"],
        "1": ["25 MHz（IMO + FLL）", "中等启动频率，折中电流与启动速度。"],
        "2": ["50 MHz（IMO + FLL）", "较快启动频率，适合中等启动时间预算。"],
        "3": ["100 MHz（ROM Boot 默认 · 最高效）", "CYT2BL Body Entry 出厂默认配置（TOC2_FLAGS[1:0] = 0b11），交接给 CM0+ 用户入口时已跑在 100 MHz，清零 SRAM 速度飞快！"]
      };
      const IPCS = {
        "0xA1000100": ["ok", "CY_FB_BOOT_OK · 正常启动成功！", "Flash Boot 已完整核对 TOC2 并成功移交 CM0+ 用户向量表。若此刻还进不了 main()，请把矛头转向用户启动代码（ECC 清零 / 栈 / CopyTable）！"],
        "0xF1000100": ["danger", "CY_FB_ERROR_INVALID_APP_SIGN · 应用镜像签名无效！", "SECURE 生命周期下 Flash Boot 验签失败，拒绝执行用户代码。检查签名私钥/公钥、镜像区间是否被改动或未烧录签名尾。"],
        "0xF1000102": ["danger", "CY_FB_ERROR_TOC_INVALID · TOC2 目录表校验失败！", "SFlash 0x1700_7C00 处的 TOC2 魔数、CRC 或地址字段损坏，芯片无法定位用户镜像入口。"],
        "0xF1000105": ["warn", "CY_FB_ERROR_APP_OUT_OF_RANGE · 应用入口越界！", "TOC2 中登记的 CM0+ 镜像地址超出了当前器件合法的 Code Flash 窗口范围。"],
        "0x00000000": ["warn", "未见有效状态码（或已被后续 IPC 覆写！）", "若程序正在跑却读到 0，极大可能是你在 CM0+ 启动后调用了其他 SROM/IPC API 把 IPC_STRUCT[2].DATA0 覆盖掉了！务必在 Reset_Handler 第一时间保存。"]
      };

      function updateToc() {
        const c = CLKS[clkSel.value] || CLKS["3"];
        const ip = IPCS[ipcSel.value] || IPCS["0xA1000100"];
        if (clkOut) clkOut.innerHTML = `<strong>${c[0]}</strong><br>${c[1]}`;
        if (ipcOut) {
          ipcOut.className = "v3-verdict" + (ip[0] === "danger" ? " danger" : (ip[0] === "warn" ? " warn" : ""));
          ipcOut.innerHTML = `<strong>${ipcSel.value} → ${ip[1]}</strong><br>${ip[2]}`;
        }
      }
      if (clkSel) clkSel.addEventListener("change", updateToc);
      if (ipcSel) ipcSel.addEventListener("change", updateToc);
      updateToc();
    }

    /* =====================================================================
     * 实验 ④：HB-1 启动汇编 & 放行 CM4 源码逐行点击审计器
     * ===================================================================== */
    const asmRoot = document.getElementById("c04-asm-audit");
    if (asmRoot && V3.mountLineAuditor) {
      V3.mountLineAuditor(asmRoot, {
        broken: [
          { code: "Reset_Handler:  BL   SystemInit_C          /* 直接调 C 函数压栈 */", status: "bad", tag: "❌ 未清 ECC 先压栈!", msg: "致命冷启动炸弹：冷上电 POR 后 SRAM 为随机雪花，BL 进 C 函数立刻执行 PUSH 压栈或读写局部字节，瞬间触发 2-bit ECC HardFault！必须先用纯汇编 32 位全字（STR）清完 SRAM！" },
          { code: "/* 缺失：未备份 SRSS->RES_CAUSE 和 IPC_STRUCT2->DATA0 */", status: "warn", tag: "⚠ 证据丢失!", msg: "等到 main() 或 SROM 调用之后再读 IPC_STRUCT[2].DATA0，早已被后续系统调用覆盖！必须在清完自身保留区后第一时间备份。" },
          { code: "CPUSS->CM4_VECTOR_TABLE_BASE = 0x10080100; /* 仅 256 B 对齐 */", status: "bad", tag: "❌ 未 1024 B 对齐!", msg: "CYT2BL 硬件规定 CM4_VECTOR_TABLE_BASE 必须 1024 字节对齐（低 10 位恒为 0，即 0x...000 / 400 / 800 / C00）！写 0x10080100 会被截断成 0x10080000，CM4 取错入口瞬间跑飞！" },
          { code: "CPUSS->CM4_PWR_CTL = 0x00000003;           /* 写 ENABLED 模式 */", status: "bad", tag: "❌ 漏写 0x05FA 密钥!", msg: "硬件防误触保护：写 CM4_PWR_CTL 必须在高 16 位写入解锁密钥 0x05FA（完整值 0x05FA0003）。漏写密钥时硬件静默丢弃，CM4 永远睡死在复位态！" },
          { code: "/* CM4 侧 Reset_Handler 又把 SHARED_RAM 加入自己的 ClearTable */", status: "bad", tag: "❌ 冲掉双核握手!", msg: "双核各清各的时，若 CM4 把共享内存也塞进自己的 .bss 清零表，会一脚把 CM0+ 刚写好的准备标志全部清零，导致双核永久死等！" }
        ],
        fixed: [
          { code: "Reset_Handler:  BL   Asm_ZeroSram32Bit     /* 纯寄存器 32 位全字清零 */", status: "ok", tag: "✓ 先建合法 ECC", msg: "不碰栈、只用通用寄存器循环执行 STR（32 位写）刷清可用 SRAM（避开前 2 KB 与末尾 6 KB），冷上电 100% 建立合法 7 位 ECC！" },
          { code: "g_boot_ipc2 = IPC_STRUCT2->DATA0; g_rst = SRSS->RES_CAUSE; SRSS->RES_CAUSE = g_rst;", status: "ok", tag: "✓ 抢救首手证据", msg: "在任何 SROM/IPC 调用之前保存 Flash Boot 结果码，并采用写 1 清零（RW1C）复位原因，彻底杜绝旧标志污染下次诊断。" },
          { code: "CPUSS->CM4_VECTOR_TABLE_BASE = 0x10080000; /* 严格 1024 B 对齐 */", status: "ok", tag: "✓ 对齐与前两字合规", msg: "0x1008_0000 低 10 位全 0，且核对镜像前两字：第 1 字=有效栈顶，第 2 字最低位=1（Thumb 状态奇数入口）。" },
          { code: "CPUSS->CM4_PWR_CTL = (0x05FAu << 16) | 3u; /* 密钥+ENABLED */", status: "ok", tag: "✓ 带密钥合法放核", msg: "高 16 位携带 0x05FA 密钥，硬件立即解锁并释放 CM4F 复位，随后 CM4F 按向量表准时起跑！" },
          { code: "/* SHARED_RAM 仅由 CM0+ 唯一初始化，写本次启动代次后再通知 CM4 */", status: "ok", tag: "✓ 单一初始化者 + 代次", msg: "彻底消除双核清零冲突，即使发生热复位也能通过启动代次辨别真假就绪状态！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
