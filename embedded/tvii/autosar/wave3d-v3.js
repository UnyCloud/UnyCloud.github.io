/* Wave 3D：AUTOSAR LIN/诊断监测/电源唤醒/硬件扩展（a12–a15）V3 显微镜剧场与逐行配置审计引擎 */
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

    /* ================= a12：LinSM → LinIf 调度表 → Lin Drv → 物理帧显微镜 ================= */
    mountMicroscope({
      id: "a12-lin-microscope", p: "a12",
      playLabel: "▶ 自动慢放调度表",
      wires: ["w-a12-1", "w-a12-2", "w-a12-3"],
      metrics: ["sm", "slot", "hdr", "chk"],
      shakeId: "b-a12-phy",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "LinSM 切调度表", tone: "ok", w: [], m: ["FULL_COM ✓", "Normal Table", "时隙 10ms 节拍", "主节点节拍器✓"], cap: "第 0 步：LIN 没有 CAN 的多主仲裁！全靠 LinSM 选定一张调度表，由 LinIf_MainFunction 按精确时隙逐格点名发帧头！", v: "<strong>LIN 第一核心概念：</strong>单主多从 + 确定性时间表！谁什么时候说话，完全写在 LinIf 调度表里！" },
          { x: 340, y: 86, t: "发 Break+0x55+PID", tone: "ok", w: ["w-a12-1", "w-a12-2"], m: ["Lin_SendFrame", "时隙槽 0 发出", "13位Break+PID✓", "从机响应跟上✓"], cap: "第 1 步：CYT2BL LIN 硬件发出 ≥13 位显性 Break + Sync(0x55) + 带 P0/P1 校验的 PID，被点名的从节点立即填数据！", v: "<strong>✓ ISO 17987 校验和规则：</strong>普通帧(ID 0x00–0x3B)常用增强校验和(含 PID)，诊断帧(0x3C/0x3D)强制经典校验和(不含 PID)！" },
          { x: 584, y: 86, t: "收妥回 Com ✓", tone: "ok", w: ["w-a12-1", "w-a12-2", "w-a12-3"], m: ["LIN_RX_OK ✓", "时隙零重叠 ✓", "校验和匹配 ✓", "上报 PduR/Com✓"], cap: "✓ 第 2 步：下个时隙前完成接收并校验通过，LinIf 把有效字节递交 PduR→Com，精准进入下一个调度表项！", v: "<strong>🎉 成本与确定性兼得：</strong>1 根 12V 单线 + 硬件自动波特率同步，轻松搞定车窗/雨刮/氛围灯等低速子网。" }
        ],
        slot_short: [
          { x: 340, y: 86, t: "时隙太短撞帧!", tone: "err", w: ["w-a12-1", "w-a12-2"], m: ["19.2 kbps 8B帧", "💥 帧长 ~10ms!", "时隙配了 5ms!", "💥 下帧头撞烂!"], cap: "💥 惨案 1：19.2 kbps 发 8 字节满帧含帧间隔理论最长约 9–10ms，调度表却配了 5ms 时隙——上一帧还没传完就被下个 Break 打断！", v: "<strong>💥 必算最大帧时 T_Frame_Max：</strong>调度表每个 Entry 的延迟必须严格 ≥ <code>1.4 × T_Frame_Nominal</code> 留足余量！", cls: "danger" }
        ],
        chk_mismatch: [
          { x: 584, y: 86, t: "增强/经典配反!", tone: "err", w: ["w-a12-1", "w-a12-2", "w-a12-3"], m: ["收到全部字节", "PID 正确 ✓", "💥 0x3C 用增强!", "💥 全帧被丢弃!"], cap: "💥 惨案 2：诊断帧 0x3C/0x3D 误配成 Enhanced Checksum（带 PID 计算），从机发的是 Classic Checksum——校验永远不通过！", v: "<strong>💥 铁规查表：</strong>0x3C/0x3D 诊断帧在 ISO 17987 / LIN 2.1+ 中固定采用 Classic Checksum，绝不能勾成 Enhanced！", cls: "danger" }
        ],
        no_hw: [
          { x: 584, y: 86, t: "板卡无 LIN 收发器!", tone: "err", w: ["w-a12-2", "w-a12-3"], m: ["芯片有 LIN IP✓", "封装已引出 ✓", "💥 板上没焊芯片!", "💥 四层断在第3层!"], cap: "💥 惨案 3：看到 CYT2BL 支持 LIN 就直接把 Lin/LinIf 全配进工程——结果课堂板 HB-1 根本没焊 LIN 12V 收发器与 1kΩ 主上拉！", v: "<strong>🛡 四层可用性核对法：</strong>芯片有 IP ≠ 封装引出 ≠ 板卡焊了收发器 ≠ 软件可收发；无硬件时务必清理空模块防超时误报！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a12-audit"), {
        good: [
          { code: "LinIfFrameId = 0x3C; LinIfChecksumType = CLASSIC; /* ISO 17987 诊断帧强制经典校验 */", tag: "校验类型精准", status: "ok", msg: "严格区分普通信号帧（LIN 2.x 增强）与 0x3C/0x3D 诊断帧（经典）。" },
          { code: "LinIfDelay = 15ms; /* 19.2kbps 8B帧 T_Frame_Max≈9.5ms，留足 50%+ 裕量 */", tag: "时隙安全不撞帧", status: "ok", msg: "保证主节点帧头 + 从节点响应 + 字节间裕量全部落在当前时隙内。" },
          { code: "/* 无 LIN 物理通道的板型直接裁剪 Lin/LinIf/LinSM，不留空跑调度表 */", tag: "按板卡真实裁剪", status: "ok", msg: "避免无意义的周期超时错误与代码/RAM 空间浪费。" }
        ],
        bad: [
          { code: "LinIfDelay = 5ms; /* 9600 bps 发 8 字节满帧需近 20ms! */", tag: "💥 必发帧碰撞", status: "bad", msg: "下一时隙的 Break 直接砸在上一帧的数据区上，总线永久报帧错误！" },
          { code: "/* 试图由从节点主动发 Break 抢占总线 */", tag: "💥 违背 LIN 协议", status: "bad", msg: "从节点只能在睡眠态发唤醒脉冲，运行期绝对无权发帧头，只能等主节点点名！" },
          { code: "/* 忘记调用 LinIf_MainFunction() 或调用周期远慢于时隙精度 */", tag: "⚠ 调度表漂移", status: "warn", msg: "LinIf_MainFunction 周期就是调度表最小时间刻度（TimeBase），须与表项延迟整数倍对齐。" }
        ]
      }, "good", 0);
    }

    /* ================= a13：Det + Dem (防抖/DTC/冻结帧) + WdgM 监控显微镜 ================= */
    mountMicroscope({
      id: "a13-dem-wdgm-microscope", p: "a13",
      playLabel: "▶ 自动慢放监测链",
      wires: ["w-a13-1", "w-a13-2", "w-a13-3"],
      metrics: ["det", "fdc", "dtc", "wdgm"],
      shakeId: "b-a13-wdgm",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "SE 上报 PREFAILED", tone: "ok", w: [], m: ["Det 0 违规 ✓", "FDC +20 → 计数", "尚未拍板故障", "抗偶发毛刺 ✓"], cap: "第 0 步：传感器抖动 1 次上报 DEM_EVENT_STATUS_PREFAILED，Dem 防抖计数器 FDC 步进但不立刻点亮故障灯！", v: "<strong>Det vs Dem 一句话分清：</strong>Det 抓程序员写的非法参数/空指针（开发期）；Dem 管整车运行时硬件故障与 DTC 诊断码！" },
          { x: 340, y: 86, t: "FDC=127 确认 DTC!", tone: "warn", w: ["w-a13-1", "w-a13-2"], m: ["连续异常确认", "FDC 达 +127!", "抓冻结帧+写NvM✓", "UDS $19 可读✓"], cap: "第 1 步：连续异常让 FDC 撞到 +127 阈值，Dem 正式确认 DTC、拍下车速/电压冻结帧快照并触发 NvM 持久化！", v: "<strong>✓ 为什么需要冻结帧：</strong>记录“出事那一秒的电压、温度与里程”，让 4S 店和研发一眼还原故障现场！" },
          { x: 584, y: 86, t: "WdgM 活/截/逻辑✓", tone: "ok", w: ["w-a13-1", "w-a13-2", "w-a13-3"], m: ["Alive 次数准✓", "Deadline 准时✓", "Logical 路线对✓", "准许 WdgIf 喂狗✓"], cap: "✓ 第 2 步：WdgM 核验关键任务检查点（Alive 频率、Deadline 耗时、Logical 路径）全部绿灯，才批准底层真喂狗！", v: "<strong>🎉 为什么不要在定时器中断里无脑喂狗：</strong>只有用 WdgM 确认核心任务真的活着且没跑偏才喂狗，才是真看门狗！" }
        ],
        blind_feed: [
          { x: 584, y: 86, t: "ISR 里无脑喂狗!", tone: "err", w: ["w-a13-3"], m: ["主任务已死锁!", "⚠ 1ms ISR 照常跑", "💥 照样喂 SBC 狗!", "💥 假活不复位!"], cap: "💥 惨案 1：在硬件定时器中断里无脑喂狗——主控制任务已经彻底卡死 10 分钟，中断还在开心地帮它续命，车子彻底变砖也不重启！", v: "<strong>💥 车规功能安全第一禁令：</strong>严禁在独立定时器中断里无条件喂狗；必须由 WdgM 汇总各关键任务 Checkpoint 健康度后统一触发！", cls: "danger" }
        ],
        det_loop: [
          { x: 96, y: 86, t: "Det 死循环在量产!", tone: "err", w: ["w-a13-1"], m: ["💥 量产未关 Hook", "偶发 API 报错", "卡死 while(1)!", "💥 偶发掉狗重启!"], cap: "💥 惨案 2：开发时在 Det_ReportError 里写了 while(1) 方便挂调试器断点，结果忘删发到量产——偶发一次边界参数直接冻死整颗 MCU！", v: "<strong>🛡 Det 正确姿势：</strong>开发期断点抓根因、记录环形缓冲日志；量产环境绝不可用无条件死循环挂死非致命错误！", cls: "danger" }
        ],
        nvm_flood: [
          { x: 340, y: 86, t: "无防抖狂写 Flash!", tone: "err", w: ["w-a13-1", "w-a13-2"], m: ["接触不良抖动", "💥 未配防抖+即写!", "每秒写 NvM!", "💥 磨穿 WorkFlash!"], cap: "💥 惨案 3：Dem 事件没配防抖也没开降频/下电落盘策略，线束接触不良一秒闪断几十次，疯狂触发 NvM 写 Work Flash 把寿命磨穿！", v: "<strong>🛡 Flash 寿命保卫战：</strong>务必配合理防抖参数（Counter/Time）+ 事件状态真正变化时才异步写盘，并优先在下电 <code>WriteAll</code> 落盘！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a13-audit"), {
        good: [
          { code: "WdgM_CheckpointReached(SE_MainCtrl, CP_Start); /* 关键路径 */ WdgM_CheckpointReached(SE_MainCtrl, CP_End);", tag: "活/截/逻辑三监", status: "ok", msg: "同时监控执行频率（Alive）、两检查点间隔（Deadline）和必经顺序（Logical）。" },
          { code: "Dem_SetEventStatus(DemConf_Event_CanBusOff, DEM_EVENT_STATUS_PREFAILED);", tag: "交给 Dem 防抖", status: "ok", msg: "由 Dem 统一按配置阈值防抖、记录老化计数器与冻结帧，避免业务散落手写计数。" },
          { code: "/* WdgM_MainFunction 仅在 GlobalStatus == WDGM_GLOBAL_STATUS_OK 时调 WdgIf_SetTriggerCondition */", tag: "健康才给续命", status: "ok", msg: "任意受监关键任务卡死或跑飞时自动停喂或设 0 超时触发安全复位。" }
        ],
        bad: [
          { code: "ISR_Timer1ms() { Wdg_SetTriggerCondition(100); /* 盲目喂狗! */ }", tag: "💥 看门狗形同虚设", status: "bad", msg: "即便所有 OS 任务全部死锁，1ms 硬件中断依旧不断续命，彻底失去看门狗意义！" },
          { code: "/* 把开发期 Det_ReportError 当运行时硬件故障码上报工具使用 */", tag: "⚠ 职责混淆", status: "warn", msg: "Det 针对软件开发/集成违规，且量产常关闭；运行时外部硬件/通信故障必须走 Dem！" },
          { code: "/* 在每次传感器读取时无论状态变不变都直接传 DEM_EVENT_STATUS_FAILED + 立即写盘 */", tag: "💥 无防抖且损寿命", status: "bad", msg: "单次电磁干扰就误报故障灯并频繁磨损 Work Flash。" }
        ]
      }, "good", 0);
    }

    /* ================= a14：EcuM 电源模式、唤醒验证与双看门狗显微镜 ================= */
    mountMicroscope({
      id: "a14-power-microscope", p: "a14",
      playLabel: "▶ 自动慢放睡与醒",
      wires: ["w-a14-1", "w-a14-2", "w-a14-3"],
      metrics: ["ecum", "wake", "mcu", "sbc"],
      shakeId: "b-a14-sbc",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "准备休眠 GO SLEEP", tone: "ok", w: [], m: ["ComM 全部 NO_COM", "NvM WriteAll ✓", "关外设+设唤醒", "调 Mcu_SetMode✓"], cap: "第 0 步：所有通信释放、NvM 落盘完毕后，EcuM 进入 GO SLEEP：配置唤醒引脚/收发器并切 SBC 与 MCU 进低功耗！", v: "<strong>睡得着的两个前提：</strong>① 软件无挂起请求与 NvM 写任务；② 硬件上 CM0+ 与 CM4 双核都进入 DeepSleep 且外设关断！" },
          { x: 340, y: 86, t: "唤醒源两步验证!", tone: "ok", w: ["w-a14-1", "w-a14-2"], m: ["PENDING 态", "核验真 CAN 帧✓", "防毛刺误醒 ✓", "VALIDATED ✓"], cap: "第 1 步：边沿触发唤醒后，EcuM 先报 PENDING 再启动校验窗口——确认是真报文而非总线毛刺才置 VALIDATED 并开网！", v: "<strong>🛡 为什么要“唤醒验证”：</strong>路边电磁毛刺可能抖一下引脚把 ECU 叫醒；验证不过就立刻睡回去，保住 12V 蓄电池不亏电！" },
          { x: 584, y: 86, t: "恢复主频+双狗✓", tone: "ok", w: ["w-a14-1", "w-a14-2", "w-a14-3"], m: ["RUN 恢复 ✓", "重锁 PLL 160M✓", "片内 WDT 恢复✓", "SBC 切 Normal✓"], cap: "✓ 第 2 步：醒来后立刻重锁 PLL 并分发时钟（防止回退 8MHz IMO），同步恢复片内 WDT 与 SBC 看门狗窗口！", v: "<strong>🎉 完整电源闭环：</strong>睡前落盘+设唤醒+降功耗，醒后验真+重锁时钟+恢复双看门狗，一气呵成！" }
        ],
        wake_imo: [
          { x: 340, y: 86, t: "醒来停在 8MHz!", tone: "err", w: ["w-a14-1", "w-a14-2"], m: ["DeepSleep 醒来", "PLL 硬件自动关!", "💥 忘重配时钟!", "💥 通信全乱码!"], cap: "💥 惨案 1：DeepSleep 时芯片硬件自动关闭 PLL，醒来默认跑在 8 MHz IMO——若没在唤醒回调里重锁并分发 PLL，醒后 CAN 全乱码！", v: "<strong>💥 TRAVEO T2G 低功耗头号坑：</strong>DeepSleep 唤醒后必须按序重启 ECO/PLL 并调用 <code>Mcu_DistributePllClock()</code>！", cls: "danger" }
        ],
        sbc_kill_sleep: [
          { x: 584, y: 86, t: "SBC 狗没关就睡!", tone: "err", w: ["w-a14-1", "w-a14-2", "w-a14-3"], m: ["MCU 已睡死", "💥 SBC 仍在 Normal!", "没人喂 SBC 狗!", "💥 100ms 拍重启!"], cap: "💥 惨案 2：MCU 自己开开心心进了 DeepSleep，却忘了通过 SPI 把 SBC 切到 Sleep/Standby 关停看门狗——100ms 后 SBC 一巴掌把板子拍重启！", v: "<strong>💥 MCU+SBC 协同铁律：</strong>休眠顺序必须由 MCU 先把 SBC 切进低功耗或长休眠窗，再立刻停机入睡；顺序反了必循环重启！", cls: "danger" }
        ],
        cm0_awake: [
          { x: 340, y: 86, t: "副核未睡漏 18mA!", tone: "err", w: ["w-a14-1", "w-a14-2"], m: ["CM4 已 DeepSleep", "💥 CM0+ 还在空转!", "全片拒进深睡!", "💥 静态电流 18mA!"], cap: "💥 惨案 3：CM4 调了 Mcu_SetMode(DeepSleep) 以为睡着了，但 CM0+ 还在跑——CYT2BL 硬件规定双核全睡才真正切整片电源域，结果漏电 18mA！", v: "<strong>💥 双核联合入睡：</strong>必须通过 IPC 通知 CM0+ 协同进入 DeepSleep，并用电流表实测静态电流作为唯一合格证据！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a14-audit"), {
        good: [
          { code: "/* 休眠序列 */ BswM_NvMWriteAll() -> CanTrcv(STANDBY) -> Sbc_SetSleep() -> Mcu_SetMode(DEEPSLEEP);", tag: "先外设再本芯", status: "ok", msg: "落盘、关收发器、切 SBC 看门狗、双核协同深睡，杜绝假睡与 SBC 误复位。" },
          { code: "/* 唤醒恢复 */ Mcu_InitClock(RUN_CFG); wait_pll(); Mcu_DistributePllClock(); EcuM_CheckWakeup(src);", tag: "重锁 PLL + 验真", status: "ok", msg: "第一时间恢复高频主时钟并验证唤醒源真伪，防 8MHz 乱码与毛刺误醒。" },
          { code: "/* 关闭调试器拔掉 SWD 线后，用高精度电流表实测静态电流 uA 级达标 */", tag: "真物理证据", status: "ok", msg: "插着仿真器时芯片调试域保持供电，测出的电流偏高数毫安，绝不能当量产结论！" }
        ],
        bad: [
          { code: "/* 未通知 CM0+ 就让 CM4 单独调用 Mcu_SetMode(DEEPSLEEP) */", tag: "💥 系统假深睡", status: "bad", msg: "整片时钟树和供电域降不下去，静态功耗超标几十倍把电瓶放亏！" },
          { code: "/* 休眠前漏切 CanTrcv/SBC 仅关 MCU，且 SBC 看门狗窗口仍打开 */", tag: "💥 睡完立刻被拍醒", status: "bad", msg: "MCU 停喂狗后被 SBC 当作死机直接拉 XRES_L 硬复位，形成无限睡-炸循环！" },
          { code: "/* 在挂起 NvM_WriteAll 未完成前就强行下电切断 SBC 3.3V */", tag: "💥 撕裂 Work Flash", status: "bad", msg: "Flash 擦写中途掉电会导致半写页 ECC 错误与配置数据丢失！" }
        ]
      }, "good", 0);
    }

    /* ================= a15：IoHwAb + CDD 合法边界与测试验证显微镜 ================= */
    mountMicroscope({
      id: "a15-cdd-test-microscope", p: "a15",
      playLabel: "▶ 自动慢放边界审计",
      wires: ["w-a15-1", "w-a15-2", "w-a15-3"],
      metrics: ["arch", "owner", "test", "claim"],
      shakeId: "b-a15-test",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "IoHwAb 屏蔽电路", tone: "ok", w: [], m: ["标准硬件抽象", "物理量 mV/℃ ✓", "换电阻不改 SWC", "职责清晰 ✓"], cap: "第 0 步：普通传感器/低有效输出收口在 IoHwAb：把 ADC 码值+分压电阻换算成毫伏再给 ASW，换硬件只改 IoHwAb！", v: "<strong>先问 IoHwAb 再想 CDD：</strong>凡是标准 Dio/Adc/Pwm/Spi 能组合搞定的板级差异，全放 IoHwAb 别乱建 CDD！" },
          { x: 340, y: 86, t: "受控 CDD 直通", tone: "ok", w: ["w-a15-1", "w-a15-2"], m: ["非标协处理器", "微秒级硬实时 ✓", "零冲突资源表 ✓", "通过 RTE 暴露✓"], cap: "第 1 步：只有面对非标外设（如私有协议无线协处理器）或微秒级时序时才用 CDD，且必须登记独占引脚/DMA/中断！", v: "<strong>✓ 合法 CDD 三条底线：</strong>① 绝不与 MCAL 争抢同一硬件通道；② 遵守 MemMap/SchM 临界区；③ 对上仍通过 RTE 对接 SWC！" },
          { x: 584, y: 86, t: "证据分级不夸大✓", tone: "ok", w: ["w-a15-1", "w-a15-2", "w-a15-3"], m: ["主机桩=逻辑 ✓", "HIL=接口时序✓", "实板=电气EMC✓", "结论不越界 ✓"], cap: "✓ 第 2 步：主机单元测试只证状态机逻辑、HIL 证总线交互、实板示波器才证电气与 Flash/掉电——绝不把主机桩测试吹成实板已验证！", v: "<strong>🎉 专家级工程素养：</strong>清楚每一层测试能证明什么、不能证明什么，是区分老手和“口头已测”的关键分水岭！" }
        ],
        stub_as_hw: [
          { x: 584, y: 86, t: "主机桩吹成上板通过!", tone: "err", w: ["w-a15-1", "w-a15-2", "w-a15-3"], m: ["PC 桩测 100%绿", "❌ 无真实时钟/ECC", "❌ 无真实 RWW 冲突", "💥 上板当场炸机!"], cap: "💥 惨案 1：在 PC 上用假 Flash 桩函数跑通了 OTA 状态机就宣称“全功能实板已验证”——一上真实 CYT2BL 立刻撞上 RWW BusFault 和 16B Seal 报错！", v: "<strong>💥 测试边界铁律：</strong>主机桩测试只证明软件逻辑流转无误，绝不能替代真实硅片上的 Flash、DMA、时钟、供电与掉电实测！", cls: "danger" }
        ],
        cdd_steal: [
          { x: 340, y: 86, t: "CDD 偷抢 MCAL 通道!", tone: "err", w: ["w-a15-1", "w-a15-2"], m: ["CDD 直改寄存器", "💥 撞车 MCAL Port!", "中断向量被覆写!", "💥 幽灵随机崩溃!"], cap: "💥 惨案 2：CDD 初始化函数偷偷改了整个 Port 寄存器和共享 DMA 通道，把隔壁标准 Spi/Can 的配置神不知鬼不觉洗掉了！", v: "<strong>💥 防撞车审计：</strong>任何 CDD 接入前，必须与 MCAL 签一份引脚、中断号、DMA 通道、时钟分频与内存段的排他资源清单！", cls: "danger" }
        ],
        dbg_probe_lie: [
          { x: 584, y: 86, t: "挂调试器测功耗/狗!", tone: "warn", w: ["w-a15-2", "w-a15-3"], m: ["⚠ SWD 线插着", "WDT 被调试冻结", "调试电源域常开", "💥 脱离后才复现!"], cap: "⚠ 惨案 3：插着调试器跑了一整天看门狗和低功耗都“正常”，一拔掉线装车就频繁复位且漏电——调试器悄悄冻结了看门狗和深睡！", v: "<strong>🛡 实板验收终极动作：</strong>看门狗、冷启动、休眠电流与掉电恢复必须“断电、拔调试器、独立上电”复测才算数！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a15-audit"), {
        good: [
          { code: "/* IoHwAb */ Std_ReturnType IoHwAb_GetSupplyVoltage_mV(uint16 *mv) { /* Adc码值→分压换算 */ }", tag: "物理量抽象", status: "ok", msg: "应用只拿毫伏数，板子换分压电阻只需改 IoHwAb 标定系数。" },
          { code: "/* CDD 独占清单 */ CDD_Uwb: SCB3_SPI + P13.0..3 + DW0_Ch8 + MemMap(CDD_UWB)", tag: "排他登记防冲突", status: "ok", msg: "硬件资源、临界区、内存段全量登记，与标准 BSW 和平共处。" },
          { code: "/* 测试报告明确分层：主机桩(逻辑PASS) / 台架HIL(协议PASS) / 实板脱机(电气&掉电PASS) */", tag: "证据诚实分级", status: "ok", msg: "每类测试只背书其能力范围内的结论，绝不以桩代板。" }
        ],
        bad: [
          { code: "/* 把普通 LED 闪烁、普通 ADC 读电压也做成 CDD 直写寄存器 */", tag: "💥 过度使用 CDD", status: "bad", msg: "标准 Dio/Adc + IoHwAb 一分钟搞定的事硬写 CDD，徒增维护成本和换芯债务！" },
          { code: "/* 仅跑过 PC 端 C 语言桩测试，就把“CYT2BL 双 Bank 掉电安全”勾选为已验证 */", tag: "💥 结论严重越界", status: "bad", msg: "主机环境没有物理 Flash 擦写半态、ECC、RWW 总线与真实掉电曲线，此宣称完全无效！" },
          { code: "/* 插着 J-Link/MiniProg4 测出的待机电流直接写进量产功耗报告 */", tag: "⚠ 测量条件污染", status: "warn", msg: "调试接口会阻止完整低功耗模式进入并引入额外漏电路径，必须脱机实测。" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
