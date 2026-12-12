/* Wave 3C：AUTOSAR 内存/OS/SPI/CAN 网络管理（a08–a11）V3 显微镜剧场与逐行配置审计引擎 */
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

    /* ================= a08：MemMap.h → #pragma → 链接脚本 → 物理内存显微镜 ================= */
    mountMicroscope({
      id: "a08-memmap-microscope", p: "a08",
      playLabel: "▶ 自动慢放段映射",
      wires: ["w-a8-1", "w-a8-2", "w-a8-3"],
      metrics: ["macro", "sec", "ld", "chip"],
      shakeId: "b-a8-chip",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "START_SEC 贴标签", tone: "ok", w: [], m: ["#define START_SEC", "#include MemMap.h", "自动 #undef ✓", "编译器贴段名 ✓"], cap: "第 0 步：源码用 #define CAN_START_SEC_VAR_NO_INIT_32 + #include Can_MemMap.h，展开为编译器 #pragma 段指令并自动 #undef！", v: "<strong>为什么不直接写 __attribute__：</strong>换编译器（GCC/GHS/IAR）只换一份 MemMap.h，几万行 C 业务代码零改动！" },
          { x: 340, y: 86, t: ".ld 装进分区", tone: "ok", w: ["w-a8-1", "w-a8-2"], m: ["匹配通配段名", "MPU 32B 对齐✓", "LMA/VMA 清晰✓", "不与栈撞车 ✓"], cap: "第 1 步：链接脚本把 .bss.Can_NoInit_32 收口到不随热复位清零的 SRAM0 保留段，并满足 MPU 区域边界对齐！", v: "<strong>✓ 三方契约：</strong>源码贴逻辑标签 → MemMap 翻译物理段名 → 链接脚本决定放 Flash 还是 Retention SRAM！" },
          { x: 584, y: 86, t: "落位 .map 核验✓", tone: "ok", w: ["w-a8-1", "w-a8-2", "w-a8-3"], m: ["START/STOP 配对✓", "段名精准落位✓", "热复位不丢 ✓", "0 MPU 越权 ✓"], cap: "✓ 第 2 步：在 .map 文件中核实目标符号地址确实落在 0x0800_xxxx Retention 区，MemMap→链接→硅片三图合一！", v: "<strong>🎉 终极验收准则：</strong>不看 .map 文件永远别信“我觉得它放进去了”——.map 才是内存分布的唯一实证！" }
        ],
        miss_stop: [
          { x: 340, y: 86, t: "漏 STOP_SEC!", tone: "err", w: ["w-a8-1", "w-a8-2"], m: ["💥 段泄漏污染!", "后续变量全被吸走", "常量落进 RAM/反之", "💥 启动即炸!"], cap: "💥 惨案 1：写完 START_SEC_VAR_NO_INIT 后忘了配对 STOP_SEC——后面整个文件的普通变量全被塞进 NO_INIT 段，开机全是随机垃圾值！", v: "<strong>💥 MemMap 头号铁律：</strong>START_SEC 与 STOP_SEC 必须严格成对闭合，并在 MemMap.h 里用 <code>#error</code> 拦截未匹配宏！", cls: "danger" }
        ],
        typo_sec: [
          { x: 584, y: 86, t: "段名拼错被吞!", tone: "err", w: ["w-a8-1", "w-a8-2", "w-a8-3"], m: ["拼错 1 个字母", "💥 没匹配 .ld 规则", "掉进默认 .bss!", "💥 热复位全清零!"], cap: "💥 惨案 2：MemMap 展开段名拼成 .no_int 少了个 i——链接器悄悄把它塞进默认 .bss，每次休眠醒来关键数据全被清零！", v: "<strong>🛡 防静默吞段：</strong>链接脚本检查异常段名 + 编译后自动脚本扫 <code>.map</code> 验证关键变量起止地址！", cls: "danger" }
        ],
        no_ecc_noinit: [
          { x: 584, y: 86, t: "冷启未建 ECC!", tone: "err", w: ["w-a8-2", "w-a8-3"], m: ["NO_INIT 区 ✓", "冷上电随机态!", "💥 未 64位刷 ECC!", "💥 首读 BusFault!"], cap: "💥 惨案 3：给 NO_INIT 变量划了独立段但冷上电没按 64 位对齐清过 ECC——软件第一次读这个变量检查魔法数时当场 BusFault！", v: "<strong>💥 TRAVEO T2G 专属深坑：</strong>冷上电（POR）必须 64 位写初始化整块 SRAM ECC，仅在热复位时才跳过清零保留 NO_INIT 数据！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a08-audit"), {
        good: [
          { code: "#define SWC_START_SEC_VAR_NO_INIT_32\n#include \"Swc_MemMap.h\"\nstatic uint32 g_BootMagic;\n#define SWC_STOP_SEC_VAR_NO_INIT_32\n#include \"Swc_MemMap.h\"", tag: "成对严密闭合", status: "ok", msg: "START 与 STOP 一一配对，彻底杜绝段属性泄漏到后续函数或变量。" },
          { code: "/* MemMap.h 末尾 */ #ifdef MEMMAP_ERROR\n#error \"MemMap.h: unknown or unmatched section macro!\"\n#endif", tag: "编译期防拼错", status: "ok", msg: "任何宏名拼错立刻在编译阶段报错终止，绝不让隐患悄悄溜进固件！" },
          { code: "/* .ld 对齐 MPU 分区 */ .os_app_a (ALIGN(32)) : { *(.bss.AppA*) } > SRAM0", tag: "满足 MPU 粒度", status: "ok", msg: "Cortex-M MPU 区域基址和长度均须满足 2^N 对齐（最小 32B），链接期硬约束。" }
        ],
        bad: [
          { code: "#define SWC_START_SEC_CODE\n#include \"Swc_MemMap.h\"\nvoid Foo(void){}\n/* 漏写 STOP_SEC_CODE，紧接着定义变量! */", tag: "💥 变量掉进代码段", status: "bad", msg: "后续变量被编译器贴上代码段属性装进只读 Flash，运行时写变量直接触发 BusFault/HardFault！" },
          { code: "/* 混用裸 GCC __attribute__((section(\".ramfunc\"))) 绕开 MemMap */", tag: "⚠ 移植与隔离失控", status: "warn", msg: "绕过统一段命名会导致 MPU 分区账本漏统计或更换编译器时大片报错。" },
          { code: "/* 在未清零的 NO_INIT 段里，未区分冷启/热启直接读取变量 */", tag: "💥 冷启 ECC 炸机", status: "bad", msg: "CYT2BL 冷上电 SRAM 内容与 ECC 均为随机值，必须先 64 位对齐写入建立有效 ECC！" }
        ]
      }, "good", 0);
    }

    /* ================= a09：OS 任务 / Cat1 & Cat2 ISR / 临界区与防重入显微镜 ================= */
    mountMicroscope({
      id: "a09-os-microscope", p: "a09",
      playLabel: "▶ 自动慢放调度锁",
      wires: ["w-a9-1", "w-a9-2", "w-a9-3"],
      metrics: ["ctx", "lock", "stack", "misra"],
      shakeId: "b-a9-stack",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "Cat2 ISR→置事件", tone: "ok", w: [], m: ["Cat2 ISR (OS管)", "微秒快进快出 ✓", "SetEvent 唤醒", "无长关中断 ✓"], cap: "第 0 步：外设触发 Cat2 中断，受 OS 托管；ISR 里只清标志+置事件/激活任务，微秒级退出不抢占高优实时链。", v: "<strong>Cat1 vs Cat2 一句话：</strong>Cat1 绕开 OS 极快但不能调 OS API（如 ActivateTask）；Cat2 归 OS 管，可安全唤醒任务！" },
          { x: 340, y: 86, t: "SchM_Enter 短锁", tone: "ok", w: ["w-a9-1", "w-a9-2"], m: ["高优 Task 运行", "短临界区 <5μs✓", "数据原子一致 ✓", "立即 SchM_Exit✓"], cap: "第 1 步：操作共享队列时调用 SchM_Enter 短暂保护，拷贝完指针立刻 SchM_Exit，绝不在临界区里干重活！", v: "<strong>✓ 临界区最小化：</strong>锁只护住“读-改-写共享变量”的那几行微动作，绝不把 SPI/Flash/循环塞进锁里！" },
          { x: 584, y: 86, t: "driving 锁存零递归✓", tone: "ok", w: ["w-a9-1", "w-a9-2", "w-a9-3"], m: ["状态机驱动 ✓", "driving=TRUE ✓", "同步回调挂队列", "栈深恒定 O(1)✓"], cap: "✓ 第 2 步：底层同步回调在同调用栈弹回时，由 driving 标志锁存事件由外层 while 循环消化，栈深恒定不递归！", v: "<strong>🎉 MISRA Rule 17.2 教科书级实现：</strong>既满足车规零递归要求，又彻底消灭连续同步回调导致的爆栈惨案！" }
        ],
        cat1_osapi: [
          { x: 96, y: 86, t: "Cat1 调 OS API!", tone: "err", w: ["w-a9-1"], m: ["💥 Cat1 越权!", "❌ 调 ActivateTask", "打断 OS 内核态!", "💥 调度表写烂!"], cap: "💥 惨案 1：在 Cat1 中断里手滑调用了 ActivateTask/SetEvent——Cat1 可打断 OS 临界区，直接把就绪队列写烂随机死机！", v: "<strong>💥 OS 最高红线：</strong>Cat1 中断里只能调极其有限的关/开中断接口，严禁调用任何任务/事件/资源 OS API！", cls: "danger" }
        ],
        long_lock: [
          { x: 340, y: 86, t: "长关中断 2ms!", tone: "err", w: ["w-a9-1", "w-a9-2"], m: ["SuspendAllInt!", "💥 关中断 2ms!", "CAN FIFO 溢出!", "💥 丢帧+抖动!"], cap: "💥 惨案 2：为了省事用 SuspendAllInterrupts 包住一整段 CRC 计算——2ms 内所有 CAN/定时中断全被憋住，接收 FIFO 当场溢出！", v: "<strong>🛡 锁分级选用：</strong>同核仅任务间共享用 OS Resource/优先级天花板；必须和 ISR 共享才用极短关中断，且实测最大关中断时间！", cls: "danger" }
        ],
        reentry_boom: [
          { x: 584, y: 86, t: "同步回调递归爆栈!", tone: "err", w: ["w-a9-1", "w-a9-2", "w-a9-3"], m: ["💥 违 MISRA 17.2", "未设 driving 锁!", "栈帧连压 40 层!", "💥 踩爆相邻 RAM!"], cap: "💥 惨案 3：状态机调用下层节点，节点同步回调 OnDone，OnDone 又直接调下一步继续递归——20 步后直接踩爆任务栈！", v: "<strong>💥 防重入铁律：</strong>状态机入口设 <code>driving</code> 标志，若重入则仅把事件入队列立刻 return，由最外层循环平铺消费！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a09-audit"), {
        good: [
          { code: "SchM_Enter_Can_EA(); head = q.head; q.head = next; SchM_Exit_Can_EA();", tag: "微秒级短临界区", status: "ok", msg: "只包住必须原子的几行指令，绝不调用外部函数或等待硬件位。" },
          { code: "if (sm.driving) { enqueue(ev); return; } sm.driving = TRUE; while(pop(&e)) step(e); sm.driving = FALSE;", tag: "零递归防重入", status: "ok", msg: "把同步回调递归转化为单层 while 迭代，栈深永远 O(1) 且满足 MISRA 17.2。" },
          { code: "/* Cat2 ISR */ ClearHwFlag(); SetEvent(Task_App10ms, Ev_SbcInt);", tag: "ISR 极短化", status: "ok", msg: "先清外设中断源再发事件，把耗时通信留在任务态执行。" }
        ],
        bad: [
          { code: "ISR_Cat1() { ActivateTask(Task_Com); /* 致命违规! */ }", tag: "💥 破坏 OS 内核", status: "bad", msg: "Cat1 优先级高于 OS 调度锁，调用 OS 服务会直接并发踩烂任务控制块！" },
          { code: "SchM_Enter_MyEA(); if (err) return E_NOT_OK; /* 忘记 SchM_Exit! */", tag: "💥 永久关中断死机", status: "bad", msg: "提前 return 漏配对 Exit，导致中断永远打不开、OS 滴答停摆直至看门狗复位！" },
          { code: "/* 10ms 诊断任务与 5ms 刷写任务无保护并发写同一状态机结构 */", tag: "💥 数据竞争撕裂", status: "bad", msg: "高优任务打断低优任务写到一半的字段，产生不可能的幽灵状态组合！必须同任务串行化或加独占区。" }
        ]
      }, "good", 0);
    }

    /* ================= a10：Spi Sequence / Job / Channel 队列与片选仲裁显微镜 ================= */
    mountMicroscope({
      id: "a10-spi-microscope", p: "a10",
      playLabel: "▶ 自动慢放 SPI 排队",
      wires: ["w-a10-1", "w-a10-2", "w-a10-3"],
      metrics: ["seq", "cs", "bus", "mode"],
      shakeId: "b-a10-bus",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "双器件提交 Seq", tone: "ok", w: [], m: ["SBC Seq(高优)", "NOR Seq(低优)", "同挂 SCB4 总线", "队列仲裁 ✓"], cap: "第 0 步：HB-1 上 SBC 喂狗和片外 SPI NOR 共享 SCB4！AUTOSAR Spi 用 Sequence → Job → Channel 三层结构自动排队！", v: "<strong>为什么不能各写各的 SPI 驱动：</strong>共享物理总线必须由唯一大管家（MCAL Spi）按 Job 优先级排号防撞车！" },
          { x: 340, y: 86, t: "独占 CS 稳传✓", tone: "ok", w: ["w-a10-1", "w-a10-2"], m: ["SBC Job 先跑 ✓", "拉低 SBC_CS ✓", "NOR 安心排队 ✓", "极性自动切 ✓"], cap: "第 1 步：Spi 驱动先拉低 SBC 片选并按 SBC 的 CPOL/CPHA 速率发完喂狗帧，拉高 CS 后再无缝切到 NOR 的片选与时钟！", v: "<strong>✓ Job = 片选与波特率边界：</strong>同一 Job 内的多个 Channel 可保持片选连续拉低，不同 Job 间自动切换片选与模式！" },
          { x: 584, y: 86, t: "异步回调完成✓", tone: "ok", w: ["w-a10-1", "w-a10-2", "w-a10-3"], m: ["SBC SEQ_OK ✓", "NOR SEQ_OK ✓", "0 片选撞车 ✓", "DMA/IRQ 零卡顿✓"], cap: "✓ 第 2 步：双器件各自收到 SeqEndNotification 回调，SBC 准时喂狗、NOR 页写完整，共用一条 SCB4 井然有序！", v: "<strong>🎉 Level 2 最佳实践：</strong>HB-1 共享总线首选 Spi Level 2（同步+异步），PreOS 用同步首喂，运行期全切异步释放 CPU！" }
        ],
        cs_clash: [
          { x: 340, y: 86, t: "双 CS 同时拉低!", tone: "err", w: ["w-a10-1", "w-a10-2"], m: ["💥 CDD 绕开 Spi!", "SBC_CS + NOR_CS", "同为低电平!", "💥 MISO 总线打架!"], cap: "💥 惨案 1：有人用 Dio 偷偷拉低 NOR 片选发数，恰好遇上 Spi 驱动也在操作 SBC——两颗芯片同时往 MISO 上推高低电平，数据全废还烧口！", v: "<strong>💥 共享总线唯一主宰原则：</strong>挂在同一 SCB 上的所有从机，片选与发送必须全部纳入同一 MCAL Spi 实例管理！", cls: "danger" }
        ],
        eb_reuse: [
          { x: 96, y: 86, t: "异步未完改 EB!", tone: "err", w: ["w-a10-1"], m: ["Spi_SetupEB()", "AsyncTransmit()", "💥 传完前覆盖数组!", "发出半截脏帧!"], cap: "💥 惨案 2：Spi_SetupEB 传了栈上局部数组给 Spi_AsyncTransmit，函数一返回栈被别的调用覆盖——DMA 把垃圾字节发给了 SBC！", v: "<strong>💥 外部缓冲（EB）生命周期铁律：</strong>传给异步 SPI 的缓冲必须放在静态/全局对齐 RAM，且在 <code>SPI_SEQ_OK</code> 回调前严禁修改！", cls: "danger" }
        ],
        sync_in_task: [
          { x: 584, y: 86, t: "SyncTransmit 卡死!", tone: "err", w: ["w-a10-1", "w-a10-2", "w-a10-3"], m: ["读 4KB NOR 页", "💥 调 SyncTransmit!", "CPU 死等 4ms!", "💥 拖爆实时任务!"], cap: "💥 惨案 3：在周期任务里用 Spi_SyncTransmit 搬运片外 NOR 大块数据——CPU 原地死等几毫秒，后面一堆通信任务全超时！", v: "<strong>🛡 同步仅限极短/PreOS：</strong>运行期大块 SPI 传输务必走 <code>Spi_AsyncTransmit</code> + DMA/中断模式！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a10-audit"), {
        good: [
          { code: "static uint8 s_TxBuf[260], s_RxBuf[260]; /* 全局静态持久缓冲 */\nSpi_SetupEB(Ch_Nor, s_TxBuf, s_RxBuf, 260U); Spi_AsyncTransmit(Seq_Nor);", tag: "静态 EB + 异步", status: "ok", msg: "缓冲全程有效直到 Seq 结束回调，CPU 与总线并行运行无阻塞。" },
          { code: "/* Job_Sbc (Priority=3, CS=P10.3) & Job_Nor (Priority=1, CS=P10.4) 共挂 SCB4 */", tag: "高优喂狗插队", status: "ok", msg: "同一硬件单元上高优先级 SBC Job 可在 Job 边界优先执行，保底不漏喂狗。" },
          { code: "/* 轮询模式时周期调用 Spi_MainFunction_Handling() */", tag: "驱动状态推进", status: "ok", msg: "若选用 SPI_POLLING_MODE，必须确保 SchM 周期足够短以推进异步队列。" }
        ],
        bad: [
          { code: "void ReadNor(void) { uint8 local[64]; Spi_SetupEB(Ch, local, local, 64); Spi_AsyncTransmit(Seq); }", tag: "💥 栈悬空指针", status: "bad", msg: "函数退出瞬间 local 栈帧即失效，后续 DMA/中断读写将直接踩毁当前运行任务的栈！" },
          { code: "/* 同一 Sequence 中混入需长时间保持 CS 且不允许被抢占的跨器件操作 */", tag: "⚠ 饿死高优 SBC", status: "warn", msg: "若未开启 SpiInterruptibleSeqAllowed，超长 NOR 序列会挡住高优 SBC 喂狗作业！" },
          { code: "/* 配置 SPI_LEVEL_DELIVERED = 0（纯同步），却试图调用 Spi_AsyncTransmit */", tag: "💥 API 不可用/报错", status: "bad", msg: "Level 0 不支持异步，Level 1 不支持同步；兼顾 PreOS 与运行期需配置 Level 2。" }
        ]
      }, "good", 0);
    }

    /* ================= a11：ComM → CanSM → CanIf → CanTrcv 网络状态与 Bus-Off 显微镜 ================= */
    mountMicroscope({
      id: "a11-cansm-microscope", p: "a11",
      playLabel: "▶ 自动慢放网络状态",
      wires: ["w-a11-1", "w-a11-2", "w-a11-3"],
      metrics: ["comm", "cansm", "trcv", "busoff"],
      shakeId: "b-a11-trcv",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "ComM 请求 FULL", tone: "ok", w: [], m: ["NO→FULL_COM", "User 请求通信", "通知 CanSM ✓", "有序启动 ✓"], cap: "第 0 步：应用/诊断/唤醒源向 ComM 请求 COMM_FULL_COMMUNICATION，由 ComM 统一汇总并命令 CanSM 开网！", v: "<strong>为什么不能应用直接去开 Can 控制器：</strong>多个模块都要用网，只有 ComM 统一记账才不会“A 要睡、B 要发”打架！" },
          { x: 340, y: 86, t: "CanSM 唤醒链", tone: "ok", w: ["w-a11-1", "w-a11-2"], m: ["FULL_COM 启动", "先醒 CanTrcv ✓", "再启 Can Ctrl✓", "最后 ONLINE ✓"], cap: "第 1 步：CanSM 严格按序推进：先把收发器切 NORMAL → 再把 CAN 控制器切 STARTED → 最后打开 CanIf ONLINE 与 Com 组！", v: "<strong>✓ 开网铁序：</strong>收发器未醒绝不放行发送，避免开机第一批帧全部发成无人应答的错误帧！" },
          { x: 584, y: 86, t: "全通 / 优雅退网✓", tone: "ok", w: ["w-a11-1", "w-a11-2", "w-a11-3"], m: ["FULL_COM ✓", "ONLINE 收发 ✓", "CanTrcv NORMAL✓", "Bus-Off 托管 ✓"], cap: "✓ 第 2 步：通信全通；当所有 User 释放且 CanNm 退网超时，逆序停发→停控制器→收发器进 STANDBY 省电！", v: "<strong>🎉 网络生命周期闭环：</strong>ComM 管需求、CanNm 管整车协同睡眠、CanSM 管本通道控制器与 Bus-Off 恢复！" }
        ],
        busoff_l1l2: [
          { x: 340, y: 86, t: "Bus-Off 快慢恢复!", tone: "warn", w: ["w-a11-1", "w-a11-2", "w-a11-3"], m: ["SILENT_COM 停发", "L1 快恢复(如50ms)", "超阈值切 L2(1s)", "报 Dem 故障 ✓"], cap: "⚠ 场景 2：总线短路触发 Bus-Off！CanSM 立刻把 Tx 切离线防乱发，先按 L1 短周期重试几次，仍不通切 L2 慢恢复并向 Dem 报故障！", v: "<strong>🛡 L1/L2 恢复智慧：</strong>偶发干扰几十毫秒秒恢复；持续短路则降频到每秒重试一次，既不拖垮总线又留故障码！", cls: "warn" }
        ],
        trcv_spi_err: [
          { x: 584, y: 86, t: "SBC SPI 切模式败!", tone: "err", w: ["w-a11-1", "w-a11-2", "w-a11-3"], m: ["ComM 等 FULL!", "CanSM 重试超时", "💥 SBC 未进 NORMAL", "💥 永远卡死 SILENT!"], cap: "💥 惨案 3：HB-1 的 CANA 收发器在 SBC 内部靠 SPI 切换——若 Spi 还没就绪或 SBC 供电欠压拒切，CanSM 将反复重试卡在启动态！", v: "<strong>💥 查 SBC 型收发器要点：</strong>独立收发器看 STB 引脚电平，SBC 内置收发器必须查 Spi 队列状态与 SBC 模式寄存器！", cls: "danger" }
        ],
        wake_miss: [
          { x: 96, y: 86, t: "唤醒未报 ComM!", tone: "err", w: ["w-a11-3", "w-a11-2"], m: ["总线来唤醒帧", "MCU 醒了 ✓", "💥 漏调 PassiveWake!", "3秒后又睡死!"], cap: "💥 惨案 4：休眠时收发器收到特定帧把 MCU 叫醒了，但 EcuM 验证后忘了调 ComM_EcuM_WakeUpIndication——ComM 以为没人要通信，很快又把板子睡回去了！", v: "<strong>💥 唤醒接棒链：</strong>CanTrcv/ICU 检醒 → EcuM_SetWakeupEvent → 校验有效 → 通知 ComM_EcuM_WakeUpIndication 开网！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a11-audit"), {
        good: [
          { code: "ComM_RequestComMode(ComMUser_App, COMM_FULL_COMMUNICATION);", tag: "统一向 ComM 申请", status: "ok", msg: "由 ComM 与 CanSM 按标准状态机协调收发器、控制器和 PDU 开关，绝不私自越权。" },
          { code: "CanSMBorTimeL1 = 50ms; CanSMBorCounterL1ToL2 = 5; CanSMBorTimeL2 = 1000ms;", tag: "L1/L2 双级恢复", status: "ok", msg: "瞬时干扰快恢复，永久短路慢试探并上报 Dem，完全符合 OEM 网络测试规范。" },
          { code: "/* BswM 监听 BswM_CanSM_CurrentState(FULL_COM) -> 启动 Com I-PDU Group */", tag: "事件驱动开组", status: "ok", msg: "确保底层控制器与收发器 100% 就绪后才放行应用报文发送。" }
        ],
        bad: [
          { code: "/* 应用代码直接调用 Can_SetControllerMode(0, CAN_CS_STARTED) 绕过 CanSM */", tag: "💥 状态机撕裂", status: "bad", msg: "CanSM 仍以为通道在 NO_COM，随时可能把它关掉或在 Bus-Off 时拒绝恢复！" },
          { code: "CanSMBorTimeL1 = 0ms; /* 0ms 立即无限重连 Bus-Off! */", tag: "💥 炸毁整车总线", status: "bad", msg: "本节点硬件坏死却疯狂瞬间重连，持续向全车 CAN 总线灌错误帧拖死所有 ECU！" },
          { code: "/* 休眠前只停了 CAN 控制器，没把 CANB_STB (CanTrcv) 切到 STANDBY/SLEEP */", tag: "⚠ 静态电流超标", status: "warn", msg: "收发器自身维持正常模式会持续消耗数毫安电流，导致整车静态功耗测试直接不通过！" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
