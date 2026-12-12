/* Wave 5A：配置实战前半卷（b00–b03）V3 硬件上电/双核/调度显微镜与逐行审计引擎 */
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

    /* ================= b00：上电前 8 点联合体检显微镜 ================= */
    mountMicroscope({
      id: "b00-power-microscope", p: "v3b00",
      playLabel: "▶ 自动慢放上电体检",
      wires: ["w-b0-1", "w-b0-2", "w-b0-3"],
      metrics: ["rail", "vccd", "xres", "swd"],
      shakeId: "b-b0-swd",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "限流12V→3.3V稳✓", tone: "ok", w: [], m: ["12V 限流 0.3A✓", "VDD=3.30V ✓", "断电电阻正常 ✓", "无短路冒烟 ✓"], cap: "第 0 步：先断电测 12V/3.3V/VCCD 对地阻抗，再开程控电源 12V 限流 300mA 上电——SBC 稳稳输出 3.30V！", v: "<strong>新板第一铁律：</strong>首次通电永远用限流稳压源！先测电源轨，再插昂贵调试器！" },
          { x: 340, y: 86, t: "VCCD 1.1V + XRES高", tone: "ok", w: ["w-b0-1", "w-b0-2"], m: ["VDD=3.30V ✓", "VCCD=1.10V ✓", "XRES_L=3.3V ✓", "片内稳压启动✓"], cap: "第 1 步：测 MCU 核心轨 VCCD=1.10V 干净无振荡，确认外部复位脚 XRES_L 已可靠释放为高电平！", v: "<strong>✓ 两根生死信号：</strong>VCCD 不到 1.1V 或 XRES_L 被死死拉低，MCU 永远连第一条指令都不会取！" },
          { x: 584, y: 86, t: "SWD 读出 IDCODE✓", tone: "ok", w: ["w-b0-1", "w-b0-2", "w-b0-3"], m: ["16MHz 晶振待命", "VCCD=1.10V ✓", "XRES_L 释放 ✓", "SWD 连上 ✓"], cap: "✓ 第 2 步：接上调试器共地连接 SWDIO/SWCLK，成功读出 ARM DAP IDCODE，宣告硬件具备软件烧录条件！", v: "<strong>🎉 上电体检全绿：</strong>8 点检查签字放行，现在才轮到下载代码和排查软件问题！" }
        ],
        vccd_short: [
          { x: 340, y: 86, t: "VCCD 滤波电容焊反!", tone: "err", w: ["w-b0-1"], m: ["12V 顶到限流!", "💥 VCCD = 0.08V!", "XRES_L 拉死低!", "💥 芯片发烫!"], cap: "💥 惨案 1：VCCD 旁的极性/去耦电容连锡短路到地——程控电源瞬间触发限流保护，救了芯片一命！", v: "<strong>🛡 限流电源立大功：</strong>没限流直接接 12V 车载电瓶的话，片内 1.1V LDO 0.5 秒直接炸黑！", cls: "danger" }
        ],
        xres_stuck: [
          { x: 340, y: 86, t: "SBC 看门狗反复拍复位!", tone: "err", w: ["w-b0-1", "w-b0-2"], m: ["VDD=3.30V ✓", "VCCD=1.10V ✓", "💥 XRES 周期脉冲!", "💥 SWD 反复断连!"], cap: "💥 惨案 2：空白 MCU 没喂 SBC 看门狗，SBC 每 100ms 拉低一次 XRES_L——导致调试器刚连上 0.1 秒就被踢断！", v: "<strong>💥 新板调试头号绊脚石：</strong>首版刷空片前先查原理图，必要时跳线/调试模式临时屏蔽 SBC 复位输出！", cls: "danger" }
        ],
        swd_swap: [
          { x: 584, y: 86, t: "SWDIO/SWCLK 接反!", tone: "err", w: ["w-b0-1", "w-b0-2", "w-b0-3"], m: ["电源全绿 ✓", "XRES=3.3V ✓", "💥 No Target!", "💥 线序反了/漏VREF"], cap: "💥 惨案 3：板子电源复位全正常，但调试器报 No Target Connected——一查转接座：SWDIO 与 SWCLK 接反或忘了接 VTref！", v: "<strong>🛡 4 线核对口诀：</strong>VTref(3.3V) + GND + SWDIO(P23.5) + SWCLK(P23.6) + XRES 逐针用万用表打通断！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b00-audit"), {
        good: [
          { code: "/* 步骤 1：断电蜂鸣档 */ 测 12V/3.3V/VCCD 对 GND 均 > 1kΩ，无死短路", tag: "先断电排雷", status: "ok", msg: "在通电前 10 秒拦下焊接连锡和电容反焊，避免烧毁首版稀缺样板。" },
          { code: "/* 步骤 2：限流上电 */ 程控电源设 12.0V / 0.30A 限流，确认 VDD=3.30V & VCCD=1.10V", tag: "带保险通电", status: "ok", msg: "电流平稳约 30~80mA 且核心稳压正常，说明供电链路健康。" },
          { code: "/* 步骤 3：复位与 SWD */ 示波器确认 XRES_L 持续高电平（无周期狗脉冲）→ 读出 DAP IDCODE", tag: "建立可信调试口", status: "ok", msg: "确认不是硬件掉电或外部狗捣乱，为后续 b01 启动取证扫清障碍。" }
        ],
        bad: [
          { code: "/* 拿到首版 SMT 样板直接插 12V/10A 开关电源并同时插上万把块调试器 */", tag: "💥 一烧烧一套", status: "bad", msg: "一旦电源轨对地连锡或 12V 串入 3.3V，MCU 和调试器瞬间双双报废！" },
          { code: "/* 连不上 SWD 就盲目重装驱动、怀疑电脑 USB 口，从不拿示波器看 XRES_L */", tag: "💥 漏看 SBC 周期复位", status: "bad", msg: "80% 的新板“连不上或刚连就断”都是因为 SBC 没喂狗在疯狂拉低 XRES_L！" },
          { code: "/* 只接 SWDIO 和 SWCLK，忘了接调试器参考电压 VTref 和共地 GND */", tag: "💥 电平识别失败", status: "bad", msg: "调试器读不到目标板参考电平，直接拒绝输出 SWD 时钟信号！" }
        ]
      }, "good", 0);
    }

    /* ================= b01：复位释放 → ROM/FlashBoot → CM0+ 取证显微镜 ================= */
    mountMicroscope({
      id: "b01-cm0-microscope", p: "v3b01",
      playLabel: "▶ 自动慢放 CM0+ 取证",
      wires: ["w-b1-1", "w-b1-2", "w-b1-3"],
      metrics: ["res", "boot", "pc", "ev"],
      shakeId: "b-b1-cm0",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "XRES 释放→ROMBoot", tone: "ok", w: [], m: ["RES_CAUSE 可读✓", "ROM Boot 起跑", "查 TOC2 指针 ✓", "切 Flash Boot ✓"], cap: "第 0 步：XRES_L 释放后硬件固定先启动 CM0+，ROM Boot 校验 SFlash TOC2 并交棒给 Flash Boot！", v: "<strong>首核永远是 CM0+：</strong>刚上电时 CM4 处于硬件复位冻结态，想看系统死在哪一步必须先附着 CM0+！" },
          { x: 340, y: 86, t: "FlashBoot 验向量表", tone: "ok", w: ["w-b1-1", "w-b1-2"], m: ["Listen 窗过去 ✓", "0x1000_0000 MSP✓", "Reset_Handler ✓", "转交用户 CM0+ ✓"], cap: "第 1 步：Flash Boot 校验 CM0+ 应用首地址的初始栈顶（合法 SRAM 地址）与复位向量（最低位 Thumb=1）后跳转！", v: "<strong>✓ 两项铁证：</strong>SP 必须落在合法 SRAM 区间、Reset_Handler 最低 bit 必须为 1（奇数地址），错一位就进死循环！" },
          { x: 584, y: 86, t: "CM0+ 断点命中 ✓", tone: "ok", w: ["w-b1-1", "w-b1-2", "w-b1-3"], m: ["RES_CAUSE=XRES✓", "FlashBoot=PASS✓", "PC=CM0+ main ✓", "双核地基稳 ✓"], cap: "✓ 第 2 步：调试器附着 CM0+ 看到 PC 稳稳停在用户 Reset_Handler/main，同时读出 IPC2/RES_CAUSE 确认启动链零错误！", v: "<strong>🎉 b01 验收达成：</strong>已拿到 CM0+ 真正跑进用户代码的硬证据，下一步可以放行 CM4 了！" }
        ],
        bad_vec: [
          { x: 340, y: 86, t: "空白 Flash / 错向量!", tone: "err", w: ["w-b1-1"], m: ["0x10000000=0xFF!", "💥 栈顶非法!", "FlashBoot 拒跳!", "💥 卡死错误码!"], cap: "💥 惨案 1：烧录地址错偏移或忘了烧 CM0+ 镜像，0x1000_0000 全是 0xFFFF_FFFF——Flash Boot 直接拒跳并卡在报错状态！", v: "<strong>💥 3 秒排查法：</strong>用调试器直接读内存 <code>0x1000_0000</code>（MSP）和 <code>0x1000_0004</code>（PC），是 0xFF 立刻破案！", cls: "danger" }
        ],
        wdt_loop: [
          { x: 584, y: 86, t: "刚进 main 被狗咬!", tone: "err", w: ["w-b1-1", "w-b1-2", "w-b1-3"], m: ["RES_CAUSE=WDT!", "💥 未关/未喂内部狗", "PC 循环回 0x0000", "💥 无限重启!"], cap: "💥 惨案 2：CM0+ 已经跑到用户代码了，但在长循环初始化前没处理片内看门狗，几毫秒后触发 WDT 复位反复重来！", v: "<strong>🛡 必看 RES_CAUSE：</strong>每次莫名重启第一眼读 <code>SRSS->RES_CAUSE</code>，瞬间分清是上电、XRES、WDT 还是 Lockup！", cls: "danger" }
        ],
        ecc_boot: [
          { x: 584, y: 86, t: "未建 SRAM ECC 读脏内存!", tone: "err", w: ["w-b1-1", "w-b1-2", "w-b1-3"], m: ["冷启 SRAM 随机态", "💥 没 64 位写清零", "读变量触发 ECC!", "💥 HardFault!"], cap: "💥 惨案 3：CM0+ 启动代码忘了对所用 SRAM 按 64 位对齐清零就读栈/变量，立刻触发不可纠正 ECC 错跳进 HardFault！", v: "<strong>💥 冷启硬规矩：</strong>在访问任何未初始化 SRAM 前，必须先由启动汇编按 64 位写穿清零建立正确 ECC 校验位！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b01-audit"), {
        good: [
          { code: "/* 取证 1：读 0x10000000 */ MSP = 0x0800_xxxx (合法 SRAM) & Reset_Vec = 0x1000_xxx1 (Thumb=1)", tag: "向量表合法", status: "ok", msg: "确保 Flash Boot 校验通过并把控制权顺利交给 CM0+ 用户入口。" },
          { code: "/* 取证 2：读复位源 */ uint32_t rc = SRSS->RES_CAUSE; /* 保存并清 RW1C 位供诊断 */", tag: "区分首次冷启与狗咬", status: "ok", msg: "不靠猜，直接用硬件复位锁存寄存器确认系统是不是陷入隐形重启循环。" },
          { code: "/* 取证 3：读 IPC2/状态 */ 确认 Flash Boot 无错误码且 CM0+ 已到达安全待命点", tag: "证据闭环", status: "ok", msg: "拿到可复现的调试器 PC 与内存证据，再进入 b02 放核阶段。" }
        ],
        bad: [
          { code: "/* 上电连不上 CM4 就以为整颗芯片坏了，从没去附着 CM0+ 看它卡在哪 */", tag: "💥 找错排查核", status: "bad", msg: "CM4 默认是冻结的！CM4 没启动时，真正的现场线索 100% 全在 CM0+ 身上！" },
          { code: "/* 用 8 位 memset() 去初始化冷启动后的原始 SRAM */", tag: "💥 读改写触发 ECC 炸机", status: "bad", msg: "非 64 位写会先读原脏内存引发 2-bit ECC BusFault！冷启建 ECC 必须 64 位整字写！" },
          { code: "/* 把 CM0+ 和 CM4 的 .ld Flash 地址段配成重叠区域，后烧的覆盖了前者 */", tag: "💥 向量表被踩烂", status: "bad", msg: "双核必须在同一张全局存储地图里划清独立 Flash 和 SRAM 边界！" }
        ]
      }, "good", 0);
    }

    /* ================= b02：CM0+ 放核 CM4 + IPC 双核握手显微镜 ================= */
    mountMicroscope({
      id: "b02-dualcore-microscope", p: "v3b02",
      playLabel: "▶ 自动慢放双核放核",
      wires: ["w-b2-1", "w-b2-2", "w-b2-3"],
      metrics: ["vtor", "pwr", "ipc", "state"],
      shakeId: "b-b2-cm4",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "写 CM4_VECTOR_TABLE", tone: "ok", w: [], m: ["BASE=0x10080000✓", "1024B 对齐 ✓", "CM4 仍在复位态", "先填表再上电 ✓"], cap: "第 0 步：CM0+ 先把 CM4 镜像入口写入 CPUSS->CM4_VECTOR_TABLE_BASE（严格 1024 字节对齐），绝不能顺序颠倒！", v: "<strong>放核第一步：</strong>必须先告诉硬件 CM4 的向量表在哪，再给 CM4 上电撤复位！" },
          { x: 340, y: 86, t: "0x05FA 密钥放核✓", tone: "ok", w: ["w-b2-1", "w-b2-2"], m: ["VTOR 就位 ✓", "KEY=0x05FA|3 ✓", "CM4 撤复位 ✓", "主核开始取指 ✓"], cap: "第 1 步：CM0+ 带合法密钥 0x05FA 写 CPUSS->CM4_PWR_CTL = ENABLED，CM4 瞬间苏醒并从指定向量表开跑！", v: "<strong>✓ 为什么需要 0x05FA：</strong>防止跑飞指针误关/误放主核！不带高 16 位密钥硬件会直接无视！" },
          { x: 584, y: 86, t: "IPC4 双核握手成功✓", tone: "ok", w: ["w-b2-1", "w-b2-2", "w-b2-3"], m: ["CM4 跑进 main ✓", "IPC4 Acquire ✓", "CM0+ 收到门铃✓", "双核协作贯通✓"], cap: "✓ 第 2 步：CM4 跑到应用后经 IPC_STRUCT4 发“就绪握手包”给 CM0+，双方读回状态并清 RW1C 门铃，双核打通！", v: "<strong>🎉 双核实战通关：</strong>CM0+ 守安全/SROM，CM4 跑主业务与 AUTOSAR，经 IPC + 划界共享内存井水不犯河水！" }
        ],
        no_key: [
          { x: 340, y: 86, t: "漏写 0x05FA 密钥!", tone: "err", w: ["w-b2-1"], m: ["VTOR 写对了 ✓", "💥 写 PWR_CTL=3!", "硬件静默丢弃!", "💥 CM4 永远睡死!"], cap: "💥 惨案 1：只写了低 2 位模式 3，漏了高 16 位密钥 0x05FA——寄存器回读纹丝不动，CM4 一辈子处于 Reset 状态！", v: "<strong>💥 核验口诀：</strong>写完 <code>CM4_PWR_CTL</code> 立刻回读 <code>CM4_STATUS</code>，确认 PWR_DONE=1 才算放核成功！", cls: "danger" }
        ],
        vtor_order: [
          { x: 584, y: 86, t: "先放核后填 VTOR!", tone: "err", w: ["w-b2-1", "w-b2-2", "w-b2-3"], m: ["💥 先给了上电!", "CM4 读旧默认地址!", "💥 立刻跑飞锁死!", "后填 VTOR 已晚!"], cap: "💥 惨案 2：顺序颠倒——先释放了 CM4 再去写 CM4_VECTOR_TABLE_BASE！CM4 在上电第 1 拍就拿错误向量跑进 HardFault！", v: "<strong>🛡 放核铁律顺序：</strong>① 写 VTOR → ② 读回确认 → ③ 带密钥写 PWR_CTL=ENABLED → ④ 轮询 STATUS！", cls: "danger" }
        ],
        ipc_clash: [
          { x: 584, y: 86, t: "强占系统 IPC0/1/2!", tone: "err", w: ["w-b2-1", "w-b2-2", "w-b2-3"], m: ["业务偷用 IPC1!", "💥 撞死 SROM 通道!", "Flash 擦写死锁!", "💥 系统假死!"], cap: "💥 惨案 3：双核应用图省事直接拿 IPC0/1/2 当业务信箱——正好跟系统 SROM API 通道撞车，一刷 Flash 双核当场互锁！", v: "<strong>💥 通道红线：</strong>IPC0/1/2 专留给系统 SROM，用户双核业务一律从 IPC3+（如 HB-1 约定 IPC4）分配！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b02-audit"), {
        good: [
          { code: "CPUSS->CM4_VECTOR_TABLE_BASE = 0x10080000UL; /* 1024B 对齐，放核前必须先写 */", tag: "先设向量表", status: "ok", msg: "保证 CM4 醒来的第一拍就能从正确地址取出初始 MSP 和 Reset_Handler。" },
          { code: "CPUSS->CM4_PWR_CTL = (0x05FAUL << 16) | 3UL; while ((CPUSS->CM4_STATUS & 1UL) == 0U) {}", tag: "密钥放核+状态回读", status: "ok", msg: "满足硬件防误写保护，并拿硬件状态位确认 CM4 真正进入运行态。" },
          { code: "/* 业务握手使用 IPC_STRUCT4，严禁触碰 SROM 专用的 IPC0/1/2 */", tag: "通道隔离不互锁", status: "ok", msg: "避免与 Flash 擦写、安全服务等底层 SROM 请求争抢同一把锁。" }
        ],
        bad: [
          { code: "CPUSS->CM4_PWR_CTL = 3UL; /* 漏写高 16 位 0x05FA 密钥，硬件静默忽略! */", tag: "💥 CM4 永远不醒", status: "bad", msg: "没有 0x05FA 密钥保护位，写操作直接被硬件吞掉，CM4 纹丝不动！" },
          { code: "/* CM0+ 和 CM4 链接脚本都把栈顶放在 0x0807_FFF0，一开跑互相踩栈! */", tag: "💥 双核栈区撞车", status: "bad", msg: "两颗核往同一片内存疯狂压栈，3 微秒内互相把返回地址写烂双双 HardFault！" },
          { code: "/* CM4 收到 IPC 通知后用 INTR |= mask 清门铃且没 Release 锁 */", tag: "💥 锁死+误清隔壁", status: "bad", msg: "既破坏 RW1C 规则又把 IPC 通道永远锁在 ACQUIRED 状态，下次通信彻底卡死！" }
        ]
      }, "good", 0);
    }

    /* ================= b03：AUTOSAR 初始化与周期调度实配显微镜 ================= */
    mountMicroscope({
      id: "b03-os-microscope", p: "v3b03",
      playLabel: "▶ 自动慢放 AUTOSAR 起跑",
      wires: ["w-b3-1", "w-b3-2", "w-b3-3"],
      metrics: ["preos", "os", "post", "proof"],
      shakeId: "b-b3-post",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "EcuM_Init (PreOS)", tone: "ok", w: [], m: ["Block 0/I 完成✓", "Mcu/Port/Det 就绪", "全局中断仍关 ✓", "准备 StartOS ✓"], cap: "第 0 步：进入 EcuM_Init()：先初始化 OS 依赖的最小硬件（Mcu 时钟、Port、基础中断表），严禁在 PreOS 里调 OS 服务！", v: "<strong>严格分阶段：</strong>PreOS 只做“没有它 OS 就起不来”的最少初始化，绝不把通信/NVM 全堆在这里！" },
          { x: 340, y: 86, t: "StartOS→InitTask", tone: "ok", w: ["w-b3-1", "w-b3-2"], m: ["OS 接管调度 ✓", "StartupHook OK✓", "自启 InitTask ✓", "EcuM_StartupTwo✓"], cap: "第 1 步：调用 StartOS(OSDEFAULTAPPMODE) 永不返回！OS 拉起最高优自启动 InitTask，执行 EcuM_StartupTwo() 与 BswM！", v: "<strong>✓ 控制权交接完成：</strong>从这一拍开始，所有周期 BSW 模块均由 SchM 与 OS Alarm 统一按拍驱动！" },
          { x: 584, y: 86, t: "5ms/10ms 周期稳跑✓", tone: "ok", w: ["w-b3-1", "w-b3-2", "w-b3-3"], m: ["Alarm 激活 ✓", "SchM 节拍稳 ✓", "计数+示波器5ms✓", "0 Det 报错 ✓"], cap: "✓ 第 2 步：示波器在测试引脚量出精准 5.00ms 翻转方波、调试器里周期计数稳步增长且 Det 零报错——AUTOSAR 最小骨架跑通！", v: "<strong>🎉 b03 硬核验收：</strong>同时拿到“软件计数增长 + 硬件示波器 5.00ms 方波 + 不被 SBC 复位”三重铁证！" }
        ],
        det_block: [
          { x: 96, y: 86, t: "PreOS 错调 OS/SchM!", tone: "err", w: ["w-b3-1"], m: ["OS 还没启动!", "💥 驱动调 GetResource!", "💥 进 Det/ErrorHook!", "卡死在 StartOS 前!"], cap: "💥 惨案 1：把依赖 OS 临界区或 SPI 异步队列的驱动放进了 Block I（StartOS 之前），一调就进 OS ErrorHook 卡死！", v: "<strong>💥 黄金边界：</strong>凡是需要 OS 锁、任务切换、异步回调的模块，一律挪到 <code>EcuM_StartupTwo()</code>（PostOS）里初始化！", cls: "danger" }
        ],
        wrong_mode: [
          { x: 340, y: 86, t: "AppMode 不匹配!", tone: "err", w: ["w-b3-1", "w-b3-2"], m: ["StartOS(Mode_A)", "💥 InitTask 配 Mode_B!", "💥 进 Idle 死循环!", "全系统一片死寂!"], cap: "💥 惨案 2：代码传给 StartOS 的 AppMode 与配置工具里 InitTask/Alarm 的 Autostart AppMode 名字对不上——OS 起来直接空转！", v: "<strong>🛡 30 秒定位法：</strong>核对 <code>StartOS(OSDEFAULTAPPMODE)</code> 与配置工具中所有自启动对象绑定的 AppMode 完全一致！", cls: "danger" }
        ],
        stack_ovf: [
          { x: 584, y: 86, t: "Task 栈太小溢出!", tone: "err", w: ["w-b3-1", "w-b3-2", "w-b3-3"], m: ["InitTask 栈仅 256B", "💥 深嵌套踩穿栈底!", "💥 覆盖隔壁任务控制块", "随机 HardFault!"], cap: "💥 惨案 3：任务栈配得太扣门（256B），初始化多层调用直接踩穿栈边界把隔壁任务的栈或 OS 控制块写烂，现象极度玄学！", v: "<strong>🛡 必开栈水印检测：</strong>开发期填充 <code>0xA5</code> 水印并开启 OS Stack Monitoring，留足 ≥30% 栈余量！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("b03-audit"), {
        good: [
          { code: "/* PreOS (Block I) */ Mcu_Init(); Mcu_InitClock(); Port_Init(); /* 仅限最小硬件地基 */", tag: "PreOS 极简干净", status: "ok", msg: "不依赖 OS 调度器与异步中断，快速把时钟和基础引脚立起来后立刻 StartOS。" },
          { code: "/* PostOS (StartupTwo) */ SchM_Init(); BswM_Init(); Can_Init(); NvM_ReadAll();", tag: "OS 接管后全展开", status: "ok", msg: "此时任务调度、OS Resource 和异步中断全就绪，复杂协议栈可安全初始化。" },
          { code: "/* 实测核验 */ 5ms 任务内翻转测试脚，示波器量出 T = 5.00ms ± 0.02ms，Det 计数 = 0", tag: "软硬双重实证", status: "ok", msg: "直接排除时钟倍频错配、Alarm 漏自启和 Det 静默报错三大隐坑。" }
        ],
        bad: [
          { code: "/* 在 main() 里还没调 StartOS() 就提前调用 NvM_ReadAll() 并死等完成 */", tag: "💥 永远等不到回调", status: "bad", msg: "NvM 依赖周期 MainFunction 推进状态机，OS 都没起谁来调 MainFunction？！" },
          { code: "/* StartOS(OSDEFAULTAPPMODE); 后面的代码写了业务主循环 while(1) */", tag: "💥 死代码永不执行", status: "bad", msg: "正常情况下 StartOS() 永不返回，写在它后面的代码永远不会被执行！" },
          { code: "/* 关闭所有 Det_ReportError 钩子，初始化返回 E_NOT_OK 全部忽略继续跑 */", tag: "💥 掩耳盗铃埋大雷", status: "bad", msg: "底层驱动其实根本没初始化成功，后面业务报一堆莫名其妙的二阶故障！" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
