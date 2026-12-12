/* Wave 4：最小系统收官（s05 周期调度 + s06 启动与休眠唤醒双循环）V3 显微镜与逐行审计引擎 */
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

    /* ================= s05：最小周期调度链（时基 → Counter → Alarm → Task）显微镜 ================= */
    mountMicroscope({
      id: "s05-sched-microscope", p: "s05",
      playLabel: "▶ 自动慢放周期链",
      wires: ["w-s5-1", "w-s5-2", "w-s5-3"],
      metrics: ["tick", "alarm", "task", "sbc"],
      shakeId: "b-s5-task",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "1ms 硬件滴答", tone: "ok", w: [], m: ["TCPWM/SysTick✓", "Counter +1", "OS 节拍跳动 ✓", "无资源冲突 ✓"], cap: "第 0 步：独占硬件定时器每 1ms 触发 OS 时基中断，推进 OsCounter 计数器稳稳往前走！", v: "<strong>周期调度的心脏：</strong>先确认硬件时基中断真的每 1ms 进来一次，否则上面所有 Alarm 全是摆设！" },
          { x: 340, y: 86, t: "Alarm 到点激活", tone: "ok", w: ["w-s5-1", "w-s5-2"], m: ["Counter 命中 ✓", "5ms/10ms Alarm", "ActivateTask ✓", "SchM 节拍稳 ✓"], cap: "第 1 步：OsAlarm 到点自动激活 Task_5ms / Task_10ms，按优先级调度各 BSW MainFunction 与应用！", v: "<strong>✓ 三层“能运行”通关：</strong>① 芯片取指 → ② StartOS 跑自启动任务 → ③ Counter/Alarm 真的驱动周期任务递增！" },
          { x: 584, y: 86, t: "负载余量+准时喂狗✓", tone: "ok", w: ["w-s5-1", "w-s5-2", "w-s5-3"], m: ["CPU 负载 <60%✓", "0 任务超时 ✓", "周期计数递增✓", "SBC 喂狗准时✓"], cap: "✓ 第 2 步：各任务 WCET 总负载留足安全余量，首个喂狗点稳稳落在 HB-1 SBC 超时窗之内，整板持续绿灯！", v: "<strong>🎉 最小调度闭环：</strong>拿“周期计数器稳步增长 + 不被 SBC 复位”作为最小 AUTOSAR 系统可运行的真实证据！" }
        ],
        no_autostart: [
          { x: 340, y: 86, t: "漏配 Autostart!", tone: "err", w: ["w-s5-1"], m: ["StartOS 已进 ✓", "❌ Alarm 未启动!", "周期计数=0 纹丝不动", "💥 假运行状态!"], cap: "💥 惨案 1：OS 的 StartupHook 进了，串口也打印了，但 Alarm 没配 Autostart（或 AppMode 不匹配）——周期任务永远是 0！", v: "<strong>💥 极常见排查点：</strong>核对 Alarm 的 <code>OsAlarmAutostart</code> 和 <code>AppMode</code>，并在任务里挂一个可见递增计数器！", cls: "danger" }
        ],
        task_overrun: [
          { x: 584, y: 86, t: "5ms 任务跑了 7ms!", tone: "err", w: ["w-s5-1", "w-s5-2", "w-s5-3"], m: ["1ms 滴答正常", "💥 下次激活撞车!", "低优任务饿死!", "💥 漂移+掉狗!"], cap: "💥 惨案 2：5ms 任务里塞了耗时 7ms 的阻塞轮询——CPU 占用率爆 100%，下拍激活丢失，低优先级的通信与喂狗任务彻底饿死！", v: "<strong>🛡 实时性算账法：</strong>所有周期任务必须算清最坏执行时间之和 Σ(C_i / T_i)，留出 ≥30% 裕量给中断与突发处理！", cls: "danger" }
        ],
        sbc_timeout: [
          { x: 584, y: 86, t: "启动慢于 SBC 窗口!", tone: "err", w: ["w-s5-1", "w-s5-2", "w-s5-3"], m: ["OS 还没启动完", "已耗时 35ms!", "💥 SBC 首窗超时!", "💥 拉 XRES 重启!"], cap: "💥 惨案 3：上电冷启清 SRAM + 等 PLL + OS 初始化花了 35ms，超出 SBC 首次看门狗窗口——每次冷上电都被拍重启一次！", v: "<strong>💥 硬外部约束：</strong>把冷启到首次喂狗的毫秒预算表画出来，必要时提前至 Block I 先完成首喂再进完整调度！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("s05-audit"), {
        good: [
          { code: "/* 最小调度核查 */ OsCounter(1ms TCPWM) -> Alarm_5ms(Autostart=OSDEFAULTAPPMODE) -> Task_5ms", tag: "全链路接通", status: "ok", msg: "硬件时基、Counter、Alarm 应用模式与目标任务四环相扣。" },
          { code: "/* 最小自证证据 */ volatile uint32 g_Tick5msCnt++; /* 示波器翻转测试脚验证真实 5.00ms */", tag: "硬实时实证", status: "ok", msg: "不仅看计数器自增，更用引脚翻转测出精确周期，一眼戳穿时钟配错 2 倍的坑！" },
          { code: "/* CPU 负载核算 */ U = (0.2/1) + (1.0/5) + (1.5/10) = 55% < 70% 工程安全线", tag: "调度裕量健康", status: "ok", msg: "留足空间应对突发 CAN 报文与诊断刷新，绝不饿死喂狗任务。" }
        ],
        bad: [
          { code: "/* 把 Gpt 业务通道和 OS 时基配置到同一块 TCPWM0_GRP0_CNT0 */", tag: "💥 时基被覆写停摆", status: "bad", msg: "Gpt 初始化把 OS 时基的计数器和中断覆写掉，整个操作系统的时间当场停摆！" },
          { code: "/* 只在 StartupHook 里打印了 \"OS OK\" 就认为所有周期任务都在跑 */", tag: "💥 停在第二层幻觉", status: "bad", msg: "进 StartupHook 只证明 OS 启了，完全不能证明 Alarm 开了或周期任务真的得到 CPU！" },
          { code: "/* 在最高优先级 1ms 任务里用 while 死等 10ms 外部响应 */", tag: "💥 锁死所有低优任务", status: "bad", msg: "高优任务永不释放 CPU，导致整个系统通信、存储和喂狗瞬间冻结！" }
        ]
      }, "good", 0);
    }

    /* ================= s06：上电启动 ↔ DeepSleep 休眠 ↔ 唤醒恢复双循环显微镜 ================= */
    mountMicroscope({
      id: "s06-lifecycle-microscope", p: "s06",
      playLabel: "▶ 自动慢放全生命周期",
      wires: ["w-s6-1", "w-s6-2", "w-s6-3"],
      metrics: ["phase", "core", "clk", "wake"],
      shakeId: "b-s6-wake",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "冷启→双核就绪", tone: "ok", w: [], m: ["BOOT → RUN", "CM0+ 放 CM4 ✓", "PLL 160MHz ✓", "OS 周期运行 ✓"], cap: "第 0 步：上电经 ROM Boot → Flash Boot → CM0+ 释放 CM4 → 建栈/ECC/时钟 → 进入 OS 正常周期运行态！", v: "<strong>完整生命轨起点：</strong>配合下方原版逐步执行器与压栈动画，既看清指令级动作，又看清整片系统态迁移！" },
          { x: 340, y: 86, t: "双核联合 DeepSleep", tone: "ok", w: ["w-s6-1", "w-s6-2"], m: ["GO SLEEP ✓", "CM4+CM0+ 全睡✓", "PLL 关/省电 ✓", "SRAM0 保持 ✓"], cap: "第 1 步：业务空闲且 NvM 落盘完毕 → 切收发器与 SBC 低功耗 → CM4 与 CM0+ 协同执行 WFI 进入真 DeepSleep！", v: "<strong>✓ 真深睡三条件：</strong>① 双核都进 DeepSleep；② 关外设+切 SBC；③ 仅保留必要唤醒源与 Retention SRAM！" },
          { x: 584, y: 86, t: "唤醒验真→重锁 PLL✓", tone: "ok", w: ["w-s6-1", "w-s6-2", "w-s6-3"], m: ["WAKE → RUN ✓", "从 WFI 续跑 ✓", "重锁 160M PLL✓", "零丢失续命 ✓"], cap: "✓ 第 2 步：CAN/GPIO 触发唤醒 → 芯片从 WFI 下条指令续跑 → 核验真唤醒 → 重锁 160MHz PLL 与双狗，重返全速！", v: "<strong>🎉 启动↔休眠↔唤醒无缝闭环：</strong>DeepSleep 保留 SRAM 与上下文从 WFI 续跑，Hibernate 则等同冷启从复位向量重走！" }
        ],
        hib_vs_ds: [
          { x: 340, y: 86, t: "Hibernate 丢 SRAM!", tone: "warn", w: ["w-s6-1", "w-s6-2"], m: ["⚠ Hibernate 态", "SRAM 全部断电!", "醒来走冷复位!", "必解 FREEZE_IO!"], cap: "⚠ 对比剧本：误把 Hibernate 当成 DeepSleep——Hibernate 下普通 SRAM 全部掉电丢失，醒来从头冷启动且必须清 FREEZE_IO 解冻引脚！", v: "<strong>🛡 模式选型分水岭：</strong>需要秒醒保状态选 DeepSleep；极致省电可接受冷启重来选 Hibernate（且切记解冻 IO）！", cls: "warn" }
        ],
        wake_no_pll: [
          { x: 584, y: 86, t: "醒后忘重锁 PLL!", tone: "err", w: ["w-s6-1", "w-s6-2", "w-s6-3"], m: ["从 WFI 醒来 ✓", "CM4 续跑 ✓", "💥 仍停 8MHz IMO!", "💥 CAN/定时全飘!"], cap: "💥 惨案 2：DeepSleep 期间硬件自动断掉了 PLL，醒来代码接着跑却忘了重锁并分发 PLL——整板瞬间降频 20 倍通信全挂！", v: "<strong>💥 唤醒第一要务：</strong>WFI 醒来后第一时间恢复 ECO/PLL 并切回 CLK_HF0，再恢复高速外设通信！", cls: "danger" }
        ],
        pending_wfi: [
          { x: 340, y: 86, t: "未清挂起中断秒醒!", tone: "err", w: ["w-s6-1", "w-s6-2"], m: ["刚执行 WFI!", "💥 NVIC 仍有 Pending", "0 微秒立刻弹出!", "💥 永远睡不下去!"], cap: "💥 惨案 3：进 WFI 前没清干净外设或 NVIC 的挂起中断标志——CPU 刚执行 WFI 就瞬间弹醒，在死循环里反复假睡狂耗电！", v: "<strong>🛡 睡前清场铁律：</strong>关闭无关定时源、清除外设与 NVIC Pending 标志，只保留合法唤醒中断再执行 WFI！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("s06-audit"), {
        good: [
          { code: "/* DeepSleep 睡前 */ stop_timers(); clear_pending_irqs(); notify_cm0_sleep(); __DSB(); __WFI();", tag: "干净入睡不秒弹", status: "ok", msg: "确保双核协同且无残留挂起中断，真真正正降入微安级深睡。" },
          { code: "/* DeepSleep 醒后 */ restore_eco_pll_160m(); verify_wakeup_source(); resume_wdg_and_com();", tag: "重锁高频+验真", status: "ok", msg: "第一时间从 8MHz IMO 切回 160MHz PLL，验证真唤醒后才恢复全网通信。" },
          { code: "/* Hibernate 醒后 */ if (is_hib_wake()) { unfreeze_io(); rebuild_sram_and_init(); }", tag: "解冻 IO + 重建态", status: "ok", msg: "区分 Hibernate 与 DeepSleep 唤醒路径，防 IO 永远锁死在旧电平。" }
        ],
        bad: [
          { code: "/* 醒来直接调 Can_Write()，完全没管 PLL 在 DeepSleep 时已被硬件关掉 */", tag: "💥 8MHz 龟速乱码", status: "bad", msg: "CAN 波特率差出 20 倍，往总线上猛发错误帧瞬间打进 Bus-Off！" },
          { code: "/* 没关 1ms SysTick 定时器就直接执行 __WFI() 进 DeepSleep */", tag: "💥 1ms 后立刻惊醒", status: "bad", msg: "芯片每 1ms 被自己的系统滴答叫醒一次，完全无法维持低功耗！" },
          { code: "/* 没等 CM0+ 进深睡，仅 CM4 执行 WFI 就宣称系统深睡达标 */", tag: "💥 单核假睡漏 18mA", status: "bad", msg: "整片主供电域降不下去，脱机接电流表立刻露馅！" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
