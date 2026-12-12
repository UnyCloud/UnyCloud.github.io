/* c07 中断与异常 · V3 三级中断阀门、NVIC 抢占与 ACTLR 破案显微镜（复用 shared/v3-stage.js） */
(function () {
  "use strict";

  function init() {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};

    const lab = document.getElementById("c07-nvic-microscope");
    if (lab) {
      const q = id => lab.querySelector(`#${id}`);
      const scSel = q("c07-sc");
      const btnAuto = q("c07-auto");
      const btnNext = q("c07-next");
      const btnReset = q("c07-reset");
      const orb = q("c07-orb"), orbTxt = q("c07-orb-txt");
      const cap = q("c07-svg-cap"), verdict = q("c07-verdict");
      const mVal = q("c07-m-val"), mStk = q("c07-m-stk"), mCfsr = q("c07-m-cfsr"), mSt = q("c07-m-st");
      const wires = ["w-per-mux", "w-mux-nvic", "w-nvic-isr", "w-isr-ret"];

      let step = 0, timer = null;
      function stop() { if (timer) { clearInterval(timer); timer = null; } if (btnAuto) btnAuto.textContent = "▶ 自动慢放中断流"; }
      function metric(el, v, cls) {
        if (!el) return;
        const st = el.querySelector("strong");
        if (st) st.textContent = v;
        el.className = "v3-metric" + (cls ? " " + cls : "");
      }

      const SC = {
        normal: [
          { x: 82, y: 84, t: "SBC_INT_N↓", tone: "ok", w: [], val: "① 外设 MASK=1", stk: "main() 0 帧", cfsr: "0x0000_0000", st: "下降沿到来", cap: "第 0 步：HB-1 上 SBC 拉低 P2.1 (SBC_INT_N)，GPIO Port 2 置位 INTR[1] → SysInt #23！", v: "<strong>第 1 道阀门通过：</strong><code>GPIO_PRT2_INTR_MASK[1]=1</code> 已打开，中断请求送往 CPUSS！" },
          { x: 256, y: 84, t: "SysInt #23", tone: "ok", w: ["w-per-mux"], val: "② VALID=1, IRQ3", stk: "main() 0 帧", cfsr: "0x0000_0000", st: "总机转接 CM4", cap: "第 1 步：CPUSS_CM4_SYSTEM_INT_CTL[23] 启用并将 23 号源转接到 CM4 外部线 IRQ3！", v: "<strong>第 2 道阀门通过：</strong>240+ 源经总机精准归约到 CM4 的 8 根外部 IRQ 之一。" },
          { x: 432, y: 84, t: "压栈 8 字", tone: "ok", w: ["w-per-mux", "w-mux-nvic"], val: "③ NVIC ISER=1", stk: "硬件压 8 寄存器", cfsr: "0x0000_0000", st: "12 拍自动入栈", cap: "第 2 步：NVIC 核对优先级与 PRIMASK 放行，12 拍自动把 R0-R3/R12/LR/PC/xPSR 压栈！", v: "<strong>第 3 道阀门通过：</strong>硬件自动保存现场，软件 ISR 可直接用纯 C 函数编写！" },
          { x: 598, y: 84, t: "清标志+DSB✓", tone: "ok", w: ["w-mux-nvic", "w-nvic-isr", "w-isr-ret"], val: "三阀贯通 ✓", stk: "BX LR 弹回 main", cfsr: "0x0000_0000", st: "✓ 完美返回!", cap: "✓ 第 3 步：ISR 读 INT3_STATUS → 写 1 清 INTR → Dummy Read 回读 → BX LR 完美返回 main()！", v: "<strong>🎉 教科书级中断闭环：</strong>三道阀门齐全、清标志加回读防写缓冲回弹，零风暴、零丢中断！" }
        ],
        preempt: [
          null, null,
          { x: 598, y: 84, t: "Prio1 插队!", tone: "warn", w: ["w-mux-nvic", "w-nvic-isr"], val: "Prio 1 < Prio 5!", stk: "二次压栈 (16 字)", cfsr: "嵌套深度 = 2", st: "⚡ 高优先抢占中", cap: "⚡ 抢占演示：CAN_ISR (Prio=5) 跑到一半，FAULT_ISR (Prio=1) 到来——数值越小越牛，立刻插队二次压栈！", v: "<strong>⚡ 牢记 Arm NVIC 铁律：</strong>优先级数值<strong>越小权限越高（0 最高）</strong>！Prio=1 无条件打断 Prio=5！" },
          { x: 432, y: 84, t: "咬尾 6 拍✓", tone: "ok", w: ["w-nvic-isr", "w-isr-ret"], val: "Tail-Chaining", stk: "省掉弹栈再压栈!", cfsr: "延迟砍半 ✓", st: "✓ 咬尾无缝切换", cap: "✓ 咬尾优化：退出瞬间若隔壁 IRQ 已挂起，硬件跳过弹栈再压栈，6 拍直接切进下一个 ISR！", v: "<strong>✓ Cortex-M 实时秘籍：</strong>抢占 + 咬尾（Tail-Chaining）大幅压缩中断抖动，但务必把栈深按最大嵌套层数算足！" }
        ],
        storm: [
          null, null,
          { x: 598, y: 84, t: "忘清 INTR!", tone: "err", w: ["w-per-mux", "w-mux-nvic", "w-nvic-isr"], val: "电平线一直为高!", stk: "反复进出 ISR!", cfsr: "主循环 0% CPU 💥", st: "💥 电平中断风暴!", cap: "💥 中断风暴惨案：ISR 里忘了向外设 INTR 写 1 清除标志！NVIC 只认电平，BX LR 刚出立刻又冲回 ISR！", v: "<strong>💥 主循环彻底饿死真凶：</strong>清 NVIC ICPR 没用！外设标志不写 1 清除，中断线一直高电平，CPU 100% 死锁在反复进出同一个 ISR！", cls: "danger", stopAt: true }
        ],
        wbuf_bounce: [
          null, null, null,
          { x: 598, y: 84, t: "写缓冲延迟!", tone: "err", w: ["w-nvic-isr", "w-isr-ret"], val: "清标志还在路上!", stk: "莫名二次进 ISR!", cfsr: "写缓冲假重入 💥", st: "💥 幽灵二次触发!", cap: "💥 幽灵假重入：ISR 最后一行写 INTR=1<<1 后紧跟 BX LR，写操作还堵在总线写缓冲里没到外设，退出瞬间又进了一次！", v: "<strong>💥 专家必知一招根治：</strong>清完外设标志后，必须紧跟一次<strong>读回该外设寄存器（Dummy Read）或 <code>__DSB()</code></strong>，确保清零真正落盘再返回！", cls: "danger", stopAt: true }
        ],
        actlr_fault: [
          { x: 432, y: 84, t: "IMPRECISERR", tone: "warn", w: ["w-nvic-isr"], val: "写缓冲藏凶手", stk: "单步好·全速炸!", cfsr: "IMPRECISERR=1 ❌", st: "⚠ 无效 BFAR!", cap: "⚠ 偶发幽灵 HardFault：全速跑在 ISR 偶发 BusFault，CFSR.IMPRECISERR=1，栈里 PC 早已跑过肇事指令！", v: "<strong>⚠ 为什么单步不复现？</strong>因为 CPU 写缓冲把总线写延后执行，单步时每拍都排空，全速才暴露且隐去了真正肇事地址！" },
          { x: 598, y: 84, t: "DISDEFWBUF=1", tone: "ok", w: ["w-mux-nvic", "w-nvic-isr"], val: "关闭默认写缓冲", stk: "PRECISERR 抓现行!", cfsr: "BFAR=0x4024_0010 ✓", st: "🎯 凶手地址落网!", cap: "🎯 破案神器：临时置位 ACTLR.DISDEFWBUF (0xE000_E008 bit1)=1，立刻转成精确 BusFault，BFAR 直接吐出肇事寄存器地址！", v: "<strong>🎯 专家绝招（Armv7-M 公开标准）：</strong>已通过 <code>BFAR</code> 精准锁定肇事总线地址！定位完毕记得恢复 <code>ACTLR.DISDEFWBUF=0</code>，避免影响量产性能！", stopAt: true }
        ]
      };

      function getF(sc, i) { const a = SC[sc] || SC.normal; return (a[i] && a[i] !== null) ? a[i] : SC.normal[i]; }
      function maxS(sc) { const a = SC[sc] || SC.normal; for (let i = 0; i < a.length; i++) if (a[i] && a[i].stopAt) return i; return 3; }

      function render() {
        const sc = scSel ? scSel.value : "normal";
        const mx = maxS(sc);
        if (step > mx) step = mx;
        const f = getF(sc, step);
        wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
        moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
        if (cap) cap.textContent = f.cap;
        metric(mVal, f.val, f.tone === "err" ? "err" : "ok");
        metric(mStk, f.stk, f.stk.indexOf("二次") >= 0 ? "warn" : "");
        metric(mCfsr, f.cfsr, f.cfsr.indexOf("❌") >= 0 || f.cfsr.indexOf("💥") >= 0 ? "err" : (f.cfsr.indexOf("✓") >= 0 ? "ok" : ""));
        metric(mSt, f.st, f.tone === "err" ? "err" : (f.st.indexOf("✓") >= 0 || f.st.indexOf("🎯") >= 0 ? "ok" : "warn"));
        if (verdict) { verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : ""); verdict.innerHTML = f.v; }
        if (f.tone === "err") pulseEl(q("b-isr"), "v3-shake-now");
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

    const audit = document.getElementById("c07-isr-audit");
    if (audit && V3.mountLineAuditor) {
      V3.mountLineAuditor(audit, {
        broken: [
          { code: "NVIC_SetPriority(IRQ3, 7); /* 误以为 7 比 1 优先级更高! */", status: "bad", tag: "❌ 优先级搞反了!", msg: "Arm NVIC 中 0 是最高优先级、7 是最低优先级！写成 7 会让紧急故障中断被所有普通中断死死压住！" },
          { code: "void IRQ3_ISR(void) { NVIC_ClearPendingIRQ(3); /* 没清外设 INTR */ }", status: "bad", tag: "❌ 电平中断风暴!", msg: "NVIC 只认电平中断！外设 INTR 不写 1 清除，清完 NVIC Pending 下一拍立马重新拉起，主循环直接饿死！" },
          { code: "void IRQ3_ISR(void) { GPIO_PRT2->INTR = (1u<<1); return; /* 无回读 */ }", status: "warn", tag: "⚠ 写缓冲假重入!", msg: "写完清标志立刻退出，写操作还在总线写缓冲里未抵达外设，退出瞬间发生莫名其妙的二次进入 ISR！" },
          { code: "/* 多路系统源共用 IRQ5，ISR 却直接写死处理 GPIO2 不查 INT5_STATUS */", status: "bad", tag: "❌ 漏查二级分发!", msg: "当另一路挂在 IRQ5 上的 IPC/SPI 中断到来时，ISR 根本没清对源，立刻爆发中断风暴！" }
        ],
        fixed: [
          { code: "NVIC_SetPriority(IRQ3, 1); /* 0 最高、7 最低，高 3 位有效 */", status: "ok", tag: "✓ 优先级方向正确", msg: "明确按 CYT2BL CM4 8 级（0–7）规划，紧急故障级 1 稳稳抢占普通通信级 5。" },
          { code: "GPIO_PRT2->INTR = (1u << 1); /* RW1C 纯写 1 清对应脚标志 */", status: "ok", tag: "✓ 根除源头电平", msg: "不用读改写 |=，只清本脚中断位，不误伤同端口其他引脚事件。" },
          { code: "(void)GPIO_PRT2->INTR; __DSB(); /* 回读+屏障确保落盘再退出 */", status: "ok", tag: "✓ 彻底杜绝假重入", msg: "强制排空写缓冲，确保离开 ISR 前中断线已真实拉低！" },
          { code: "uint32_t idx = CPUSS->CM4_INT5_STATUS & 0x3FFu; dispatch(idx);", status: "ok", tag: "✓ 标准两级分发", msg: "先查 CPUSS_CM4_INTk_STATUS 定位真实响铃的系统源编号，再精准派发与清除！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
