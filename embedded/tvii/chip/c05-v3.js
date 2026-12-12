/* c05 时钟树 · V3 16MHz→PLL→160MHz 时钟加压管网显微镜（复用 shared/v3-stage.js） */
(function () {
  "use strict";

  function init() {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};

    const lab = document.getElementById("c05-clk-microscope");
    if (lab) {
      const q = id => lab.querySelector(`#${id}`);
      const scSel = q("c05-sc");
      const btnAuto = q("c05-auto");
      const btnNext = q("c05-next");
      const btnReset = q("c05-reset");
      const orb = q("c05-orb"), orbTxt = q("c05-orb-txt");
      const cap = q("c05-svg-cap"), verdict = q("c05-verdict");
      const mFast = q("c05-m-fast"), mPeri = q("c05-m-peri"), mWs = q("c05-m-ws"), mLock = q("c05-m-lock");
      const wires = ["w-eco-pll", "w-pll-hf0", "w-hf0-fast", "w-hf0-peri"];

      let step = 0, timer = null;
      function stop() { if (timer) { clearInterval(timer); timer = null; } if (btnAuto) btnAuto.textContent = "▶ 自动慢放升频管网"; }
      function metric(el, v, cls) {
        if (!el) return;
        const st = el.querySelector("strong");
        if (st) st.textContent = v;
        el.className = "v3-metric" + (cls ? " " + cls : "");
      }

      const SC = {
        safe: [
          { x: 76, y: 92, t: "IMO 8M", tone: "ok", w: [], fast: "8 MHz", peri: "8 MHz", ws: "0 WS", lock: "PLL OFF", cap: "第 0 步：刚上电或刚唤醒，全系统稳妥跑在内部 8 MHz IMO 上。", v: "<strong>起点安全态：</strong>准备从 8 MHz 升压到 160 MHz（或 HB-1 120 MHz）。" },
          { x: 404, y: 92, t: "先设 WS=1", tone: "ok", w: ["w-hf0-fast"], fast: "8 MHz", peri: "8 MHz (÷2预设)", ws: "1 WS ✓", lock: "准备启振", cap: "第 1 步：先把 Flash MAIN_WS 设成 1 并读回，再把 PERI/SLOW 预设成 ÷2（垫高防洪堤！）", v: "<strong>✓ 黄金前置动作：</strong>高频水流还没来，先把 Flash 等待周期与外设分频提前设稳！" },
          { x: 242, y: 92, t: "PLL LOCK!", tone: "ok", w: ["w-eco-pll"], fast: "8 MHz", peri: "4 MHz", ws: "1 WS ✓", lock: "LOCKED 160M ✓", cap: "第 2 步：启动外部 16 MHz 晶体 ECO + PLL0，轮询等待 Mcu_GetPllStatus() == LOCKED！", v: "<strong>✓ 等待加压泵稳压：</strong><code>Mcu_InitClock()</code> 返回不代表锁定，必须轮询 <code>LOCK=1</code>！" },
          { x: 584, y: 92, t: "160M 通关!", tone: "ok", w: ["w-eco-pll", "w-pll-hf0", "w-hf0-fast", "w-hf0-peri"], fast: "160 MHz ✓", peri: "80 MHz ✓", ws: "1 WS ✓", lock: "LOCKED ✓", cap: "🎉 第 3 步：切换 CLK_HF0 到 PLL0！CM4 稳跑 160 MHz、CM0+/PERI 稳跑 80 MHz，CAN 精度 ±50 ppm！", v: "<strong>🎉 教科书级安全升频！</strong>每一级频率与等待周期均 100% 满足原厂电气红线！" }
        ],
        no_ws: [
          null,
          { x: 242, y: 92, t: "跳过 WS=1", tone: "warn", w: ["w-eco-pll"], fast: "8 MHz", peri: "4 MHz", ws: "0 WS ❌", lock: "LOCKED 160M", cap: "⚠ 跳过第 1 步：MAIN_WS 仍然停留在 0 WS（只允许 ≤100 MHz），直接准备切换 160 MHz……", v: "<strong>⚠ 危险逼近：</strong>Code Flash 读取时间来不及在 160 MHz 下 0 拍吐出指令！" },
          { x: 404, y: 92, t: "💥 HardFault!", tone: "err", w: ["w-eco-pll", "w-pll-hf0", "w-hf0-fast"], fast: "160 MHz 💥", peri: "80 MHz", ws: "0 WS 越红线!", lock: "取指崩塌!", cap: "💥 瞬间炸机：切完 CLK_HF0 的下一条指令就从 Flash 读出乱码，CPU 直接飞进 HardFault！", v: "<strong>💥 经典升频死法（触发 HardFault）：</strong><code>CLK_HF0 &gt; 100 MHz</code> 必先写 <code>MAIN_WS=1</code> 并读回确认，否则取指立刻 HardFault！降频时则完全相反：先降频，后减 WS！", cls: "danger", stopAt: true }
        ],
        no_peri_div: [
          null,
          { x: 584, y: 136, t: "PERI=160M!", tone: "err", w: ["w-eco-pll", "w-pll-hf0", "w-hf0-peri"], fast: "160 MHz", peri: "160 MHz 💥(>100M)", ws: "1 WS ✓", lock: "外设超频!", cap: "💥 隐蔽炸弹：改了 WS=1 却忘了先设 PERI ÷2！切频瞬间外设总线直接飙到 160 MHz（红线 100 MHz）！", v: "<strong>💥 瞬态超频暗坑：</strong>外设寄存器读写偶发乱码或锁死！切高频前必须先把 <code>PERI_INT_DIV</code> 与 <code>SLOW_INT_DIV</code> 设成 ÷2（寄存器写 <code>div-1 = 1</code>）！", cls: "danger", stopAt: true }
        ],
        no_lock: [
          null,
          { x: 242, y: 92, t: "未等 LOCK!", tone: "err", w: ["w-eco-pll", "w-pll-hf0"], fast: "频率飘移 💥", peri: "毛刺抖动", ws: "1 WS", lock: "UNLOCKED ❌", cap: "💥 盲切未锁 PLL：刚调完 Mcu_InitClock() 就立刻切 MUX，VCO 还在抖动扫频，CAN 波特率全废！", v: "<strong>💥 AUTOSAR SWS_Mcu_00137 必考坑：</strong><code>Mcu_InitClock()</code> 启动 PLL 后不等待锁定就返回，必须轮询 <code>Mcu_GetPllStatus()</code> 为 LOCKED 才能分发时钟！", cls: "danger", stopAt: true }
        ],
        deepsleep: [
          null,
          { x: 404, y: 92, t: "带PLL硬睡!", tone: "err", w: ["w-pll-hf0"], fast: "DeepSleep 断源!", peri: "失钟锁死", ws: "1 WS", lock: "ECO/PLL 断电 ❌", cap: "💥 休眠铁律违例：未把 CLK_HF0 切回 IMO 就直接 WFI 进 DeepSleep，唤醒时钟树行为异常！", v: "<strong>💥 TRM 表 17-3 硬规矩：</strong>进 DeepSleep 前必须先把 CLK_HF0 切回 8 MHz IMO 再关 PLL/ECO；而且<strong>醒来那一瞬间 CPU 是 8 MHz 而不是 160 MHz</strong>，须重新升频！", cls: "danger", stopAt: true }
        ]
      };

      function getF(sc, i) { const a = SC[sc] || SC.safe; return (a[i] && a[i] !== null) ? a[i] : SC.safe[i]; }
      function maxS(sc) { const a = SC[sc] || SC.safe; for (let i = 0; i < a.length; i++) if (a[i] && a[i].stopAt) return i; return 3; }

      function render() {
        const sc = scSel ? scSel.value : "safe";
        const mx = maxS(sc);
        if (step > mx) step = mx;
        const f = getF(sc, step);
        wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
        moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
        if (cap) cap.textContent = f.cap;
        metric(mFast, f.fast, f.fast.indexOf("💥") >= 0 ? "err" : (f.fast.indexOf("✓") >= 0 ? "ok" : ""));
        metric(mPeri, f.peri, f.peri.indexOf("💥") >= 0 ? "err" : (f.peri.indexOf("✓") >= 0 ? "ok" : ""));
        metric(mWs, f.ws, f.ws.indexOf("❌") >= 0 || f.ws.indexOf("越") >= 0 ? "err" : (f.ws.indexOf("✓") >= 0 ? "ok" : ""));
        metric(mLock, f.lock, f.lock.indexOf("❌") >= 0 || f.lock.indexOf("崩") >= 0 ? "err" : (f.lock.indexOf("✓") >= 0 ? "ok" : ""));
        if (verdict) { verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : ""); verdict.innerHTML = f.v; }
        if (f.tone === "err") pulseEl(q("b-hf0"), "v3-shake-now");
      }

      if (btnNext) btnNext.addEventListener("click", () => { stop(); const mx = maxS(scSel.value); if (step < mx) { step++; render(); } });
      if (btnReset) btnReset.addEventListener("click", () => { stop(); step = 0; render(); });
      if (scSel) scSel.addEventListener("change", () => { stop(); step = 0; render(); });
      if (btnAuto) {
        btnAuto.addEventListener("click", () => {
          if (timer) { stop(); return; }
          step = 0; render();
          btnAuto.textContent = "⏸ 暂停演示";
          timer = setInterval(() => {
            const mx = maxS(scSel.value);
            if (step < mx) { step++; render(); } else stop();
          }, 1200);
        });
      }
      render();
    }

    const audit = document.getElementById("c05-clk-audit");
    if (audit && V3.mountLineAuditor) {
      V3.mountLineAuditor(audit, {
        broken: [
          { code: "SRSS->CLK_ROOT_SELECT[0] = PLL0; FLASHC->FLASH_CTL |= MAIN_WS(1);", status: "bad", tag: "❌ 先切频后改 WS!", msg: "切频瞬间 Flash 仍处于 0 WS，第一条 160 MHz 指令取指直接 HardFault！必须先写 MAIN_WS=1 并读回再切频！" },
          { code: "CPUSS->CM0_CLOCK_CTL = PERI_DIV(2) | SLOW_DIV(2); /* 想做 2 分频 */", status: "bad", tag: "❌ 写成了 3 分频!", msg: "CYT2BL 的 PLL 字段写“除数本身”，但 CPU/PERI 分频字段写的是“除数 − 1”！写 2 实际变成 ÷3，全板波特率和定时器全错位！" },
          { code: "Mcu_InitClock(CLK_160M); Mcu_DistributePllClock(); /* 没等 LOCK */", status: "bad", tag: "❌ 违背 SWS_Mcu_00137!", msg: "Mcu_InitClock() 异步启振后即返回，不轮询 Mcu_GetPllStatus() == MCU_PLL_LOCKED 就分发，时钟输出严重抖动或仍为旁路时钟！" },
          { code: "/* 用内部 IMO 8 MHz (±2%) 直接驱动 2 Mbps CAN FD 数据段 */", status: "bad", tag: "❌ 晶振精度不达标!", msg: "ISO 11898-1 要求 CAN FD 时钟容差通常 ≤ ±0.5%，片内 IMO (±2%) 远超红线，必须使用外部 16 MHz 晶体 ECO (±50 ppm)！" }
        ],
        fixed: [
          { code: "FLASHC->FLASH_CTL = MAIN_WS(1); (void)FLASHC->FLASH_CTL; /* 先设并读回 */", status: "ok", tag: "✓ 先垫高 Flash WS", msg: "回读保证总线写已生效，再放心切换高频根时钟！" },
          { code: "CPUSS->CM0_CLOCK_CTL = PERI_DIV(2 - 1) | SLOW_DIV(2 - 1); /* 严格 div-1 */", status: "ok", tag: "✓ 精确 ÷2 分频", msg: "显式写成 (N - 1)，一眼防呆，160M/120M 切入时 PERI 绝不超过 100 MHz 红线！" },
          { code: "Mcu_InitClock(CLK_160M); while (Mcu_GetPllStatus() != MCU_PLL_LOCKED) {} Mcu_DistributePllClock();", status: "ok", tag: "✓ 标准 AUTOSAR 顺序", msg: "严格等待硬件锁相成功再切主干 MUX，并加超时防晶振焊坏死循环！" },
          { code: "/* CAN FD 使用 ECO 16 MHz → PLL0 → HF1/PERI 精确整数分频 (20/40/80 MHz) */", status: "ok", tag: "✓ 满足 CAN FD 精度", msg: "±50 ppm 车规外部晶体轻松满足 500 kbps 仲裁段 + 2 Mbps 数据段误差预算！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
