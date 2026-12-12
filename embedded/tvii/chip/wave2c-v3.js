/* Wave 2 收官批（c16、c17、c18、minimum/s04）V3 显微镜剧场与逐行审计引擎 */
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
    const scSel = q(`${cfg.p}-sc`), btnAuto = q(`${cfg.p}-auto`), btnNext = q(`${cfg.p}-next`), btnReset = q(`${cfg.p}-reset`);
    const orb = q(`${cfg.p}-orb`), orbTxt = q(`${cfg.p}-orb-txt`), cap = q(`${cfg.p}-svg-cap`), verdict = q(`${cfg.p}-verdict`);
    const mEls = cfg.metrics.map(k => q(`${cfg.p}-m-${k}`));
    let step = 0, timer = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; } if (btnAuto) btnAuto.textContent = cfg.playLabel || "▶ 自动慢放"; }
    function setM(el, v, cls) { if (!el) return; const s = el.querySelector("strong"); if (s) s.textContent = v; el.className = "v3-metric" + (cls ? " " + cls : ""); }
    function render() {
      const list = cfg.scenarios[scSel.value] || cfg.scenarios[Object.keys(cfg.scenarios)[0]];
      if (step >= list.length) step = list.length - 1;
      const f = list[step];
      cfg.wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
      moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
      if (cap) cap.textContent = f.cap;
      mEls.forEach((el, i) => {
        const val = f.m[i] || "—";
        const cls = val.indexOf("💥") >= 0 || val.indexOf("❌") >= 0 ? "err" : (val.indexOf("✓") >= 0 ? "ok" : (val.indexOf("⚠") >= 0 ? "warn" : ""));
        setM(el, val, cls);
      });
      if (verdict) { verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : ""); verdict.innerHTML = f.v; }
      if (f.tone === "err" && cfg.shakeId) pulseEl(q(cfg.shakeId), "v3-shake-now");
    }
    if (btnNext) btnNext.addEventListener("click", () => { stop(); const l = cfg.scenarios[scSel.value]; if (step < l.length - 1) { step++; render(); } });
    if (btnReset) btnReset.addEventListener("click", () => { stop(); step = 0; render(); });
    if (scSel) scSel.addEventListener("change", () => { stop(); step = 0; render(); });
    if (btnAuto) btnAuto.addEventListener("click", () => {
      if (timer) { stop(); return; }
      step = 0; render(); btnAuto.textContent = "⏸ 暂停演示";
      timer = setInterval(() => { const l = cfg.scenarios[scSel.value]; if (step < l.length - 1) { step++; render(); } else stop(); }, 1200);
    });
    render();
  }

  function init() {
    const V3 = window.TVII_V3 || {};

    /* ================= c16：双 Bank Flash RWW 与安全切换显微镜 ================= */
    mountMicroscope({
      id: "c16-flash-microscope", p: "c16", playLabel: "▶ 自动慢放双 Bank",
      wires: ["w-c16-1", "w-c16-2", "w-c16-3"], metrics: ["act", "inact", "seal", "ver"], shakeId: "b-c16-bankb",
      scenarios: {
        ok: [
          { x: 100, y: 84, t: "正面跑 v1.0", tone: "ok", w: [], m: ["0x10xx 运行✓", "准备擦写 0x12xx", "跳过 16B Seal", "RWW 隔离 ✓"], cap: "第 0 步：CM4 稳稳在正面 Bank A (0x1000_0000) 跑 v1.0；经 IPC 交由 CM0+ SROM 擦写背面 Bank B (0x1200_0000)！", v: "<strong>旋转双面舞台铁律：</strong>业务只看正面 <code>0x10xx</code>，OTA 永远只碰背面 <code>0x12xx</code>，并跳过前 192KB HSM 区与首页 16B Seal 槽！" },
          { x: 580, y: 84, t: "验签→翻面✓", tone: "ok", w: ["w-c16-1", "w-c16-2", "w-c16-3"], m: ["即将切换 ✓", "512B全刷+清Cache✓", "验签过落 Seal ✓", "✓ 重启无缝跑 v2.0"], cap: "✓ 第 1 步：验签期间不持 Flash 锁免卡 NvM；验签通过后由 HSM 落 Seal、切 Bank 并核验，失败可 Revert 撤回！", v: "<strong>🎉 零变砖双 Bank OTA：</strong>全程不断电回滚兜底，清 8KB 只读 Cache 防止读回旧镜像残影！" }
        ],
        rww_fault: [
          { x: 342, y: 84, t: "💥 偷读背面!", tone: "err", w: ["w-c16-1", "w-c16-2"], m: ["正面正常", "❌ 擦写中读 0x12xx!", "违反 RWW 铁律!", "💥 瞬炸 BusFault!"], cap: "💥 惨案 1：SROM 正在擦除背面 Bank B，CM4 里的校验任务或 DMA 忍不住去读了一下 0x1200_xxxx——硬件立刻拍出 AHB BusFault！", v: "<strong>💥 RWW 物理底线：</strong>正在擦写的逻辑 Bank 严禁任何核（CM4/CM0+）或 DMA 访问，必须等 SROM 返回完成并失效 Cache 后再读！", cls: "danger" }
        ],
        work_ecc: [
          { x: 580, y: 84, t: "💥 Work 掉电烂块!", tone: "err", w: ["w-c16-1", "w-c16-2", "w-c16-3"], m: ["Work Flash", "❌ 未 BlankCheck 直读!", "擦一半掉电态!", "💥 ECC 不可纠错!"], cap: "💥 惨案 2：Fee/NvM 擦 Work Flash 到一半突然断电，下次上电驱动直接用普通读指针扫描该页——未擦净的 Work Flash 立刻触发 32+7 位 ECC 故障！", v: "<strong>💥 Work Flash 专属规矩：</strong>Work Flash 必须先用 SROM <code>BlankCheck</code> 探空白，绝不能靠直接读 <code>0xFFFFFFFF</code> 判空！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c16-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c16-audit"), {
        broken: [
          { code: "/* 假设非活动 Bank 全是 32KB 大扇区，一路循环擦到末尾 */", status: "bad", tag: "❌ 擦错末段 8KB 小扇区!", msg: "CYT2BL Code Flash 末段是 8 KB 小扇区布局；按 32 KB 静态步进会越界或误伤保留制造区！" },
          { code: "/* 验签（耗时数秒）期间一直锁死 Code/Work Flash 互斥锁 */", status: "bad", tag: "❌ 活活卡死 NvM 与喂狗!", msg: "验签只做只读计算，绝不该霸占 Flash 锁；只有真实擦写与落 Seal 阶段才短时上锁！" },
          { code: "/* 用 *(uint32_t*)work_addr == 0xFFFFFFFF 判断 Work Flash 是否为空 */", status: "bad", tag: "❌ 读空/半擦页即炸 ECC!", msg: "Work Flash 擦除态读出直接触发 ECC 报错；必须用硬件 BlankCheck API 检查空白！" }
        ],
        fixed: [
          { code: "/* 查物理扇区表：跳过前 192KB 安全区，大扇区按 32KB、末段按 8KB 精准擦除 */", status: "ok", tag: "✓ 物理几何 100% 精准", msg: "不误擦安全引导区、不越界，每扇区先锁再擦后释锁！" },
          { code: "/* 验签不持 Flash 锁；验签通过后先上锁落 16B Seal，再核验并切 Bank */", status: "ok", tag: "✓ NvM 与 OTA 和平共处", msg: "系统调度丝滑，看门狗与诊断 P2* 零超时！" },
          { code: "/* Work Flash 恢复扫描全程走 BlankCheck，并刷完 Code Flash 后失效 8KB Cache */", status: "ok", tag: "✓ 掉电鲁棒零脏读", msg: "彻底杜绝 Work ECC 误报与 Cache 读旧残影！" }
        ]
      }, "broken", 0);
    }

    /* ================= c17：四道安检门（MPU/SMPU/PPU/PC）显微镜 ================= */
    mountMicroscope({
      id: "c17-sec-microscope", p: "c17", playLabel: "▶ 自动慢放安检门",
      wires: ["w-c17-1", "w-c17-2", "w-c17-3"], metrics: ["pc", "mpu", "ppu", "res"], shakeId: "b-c17-ppu",
      scenarios: {
        ok: [
          { x: 100, y: 84, t: "OS 特权读 SCB5", tone: "ok", w: [], m: ["PC=5 · Privileged", "MPU 放行 ✓", "PPU 特权允许 ✓", "正常读出寄存器 ✓"], cap: "第 0 步：OS 初始化钩子在特权模式（Privileged）下访问 SCB5 状态寄存器，随身带着 PC 与特权徽章通过三道硬件安检！", v: "<strong>✓ 为什么同一行代码在 Init 钩子里好使？</strong>因为 Init 钩子跑在特权模式，刚好满足 PPU 的特权访问白名单！" },
          { x: 580, y: 84, t: "三门全通✓", tone: "ok", w: ["w-c17-1", "w-c17-2", "w-c17-3"], m: ["身份匹配 ✓", "SMPU 放行 ✓", "PPU 放行 ✓", "✓ 零故障安全返回"], cap: "✓ 第 1 步：MPU、SMPU、PPU 三重硬件门卫串联比对全通过，总线交易顺畅完成！", v: "<strong>🎉 硬件级纵深防御：</strong>哪怕软件有 Bug，也无法越权篡改 HSM 私密区或其他安全分区的外设！" }
        ],
        user_scb5: [
          { x: 432, y: 84, t: "💥 PPU 拦下用户态!", tone: "err", w: ["w-c17-1", "w-c17-2"], m: ["应用任务 User态!", "MPU 正常", "❌ PPU 禁 User 读!", "💥 秒进 BusFault!"], cap: "💥 破案现场：应用任务在非特权 User 态下“顺手”读了一下 SCB5 寄存器，PPU 一眼认出不是特权身份，当场驳回并往 Fault 结构记下凶手地址！", v: "<strong>💥 正确解法：</strong>非特权应用任务严禁直摸外设寄存器，应通过受信任服务（Trusted Function / RTE / MCAL）按规范访问！", cls: "danger" }
        ],
        hsm_wall: [
          { x: 260, y: 84, t: "🛡 SMPU 隔离 HSM!", tone: "warn", w: ["w-c17-1"], m: ["CM4 非安全核", "❌ 企图偷窥密钥区!", "SMPU 按 PC 拒之门外", "🛡 密钥绝对安全 ✓"], cap: "🛡 硬件铁壁：CM4 试图直接读 CM0+/HSM 专享的密钥 SRAM 或 Crypto 槽位，SMPU 比对保护上下文 PC 不符直接拦截！", v: "<strong>🛡 HSM 信任根边界：</strong>业务核 CM4 只能通过标准 IPC 邮箱请求加解密/验签服务，永远接触不到原始私钥！", cls: "warn" }
        ]
      }
    });
    if (document.getElementById("c17-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c17-audit"), {
        broken: [
          { code: "/* 在非特权 AUTOSAR 应用任务中直接解引用指针读 SCB5->STATUS */", status: "bad", tag: "❌ 触发 PPU BusFault!", msg: "受保护外设的 PPU 通常拒绝 User 模式直接访问；请通过 MCAL/Trusted Function 访问！" },
          { code: "/* 为了图省事把所有内存和外设的 SMPU/PPU 全开成 PC 全放行 */", status: "bad", tag: "❌ 彻底丧失功能/信息安全隔离!", msg: "一处 QM 任务越界就会踩穿 ASIL 安全区或破坏通信外设，违背车规安全架构！" },
          { code: "/* 研发调试期随手执行烧写生命周期进 SECURE_DEAD 或禁用 SWD 熔丝 */", status: "bad", tag: "❌ 不可逆永久锁砖!", msg: "生命周期迁移与 eFuse 熔丝只能单向推进，必须走受控产线工具与双人复核！" }
        ],
        fixed: [
          { code: "/* 划分明确 PC 与 MPU/SMPU/PPU 边界：QM/ASIL/HSM 各居独立沙盒 */", status: "ok", tag: "✓ 硬件级免干扰隔离", msg: "任何越权读写毫秒级被硬件拦下并留存 Fault 证据，绝不扩散污染！" },
          { code: "/* 应用层经 RTE / Trusted Function / Crypto 服务接口访问受保护资源 */", status: "ok", tag: "✓ 权限最小化合规", msg: "开发调试与量产权限一致，告别“放进 Init 好使、放进任务崩”！" },
          { code: "/* 片内 HSM 守安全启动与车内验签，片外安全元件补齐硬件密钥隔离需求 */", status: "ok", tag: "✓ 架构分工清晰", msg: "不重复建设，既保信任根又满足车规认证要求！" }
        ]
      }, "broken", 0);
    }

    /* ================= c18：RTC、Smart I/O、eFuse 显微镜 ================= */
    mountMicroscope({
      id: "c18-misc-microscope", p: "c18", playLabel: "▶ 自动慢放小模块",
      wires: ["w-c18-1", "w-c18-2", "w-c18-3"], metrics: ["rtc", "sio", "efuse", "ver"], shakeId: "b-c18-efuse",
      scenarios: {
        ok: [
          { x: 100, y: 84, t: "备份域核查", tone: "ok", w: [], m: ["HB-1 无 32k 晶体", "ILO 误差 ±5%", "评估离线授时方案", "先写 WRITE 锁 ✓"], cap: "第 0 步：先查原理图确认 HB-1 未贴 WCO（32.768 kHz 晶体）：靠内部 ILO 记时每天可能飘 ~72 分钟，须靠总线校时或改板补晶体！", v: "<strong>✓ RTC 防撕裂写协议：</strong>改写 RTC 时间前必须先置位 <code>BACKUP_RTC_RW.WRITE=1</code>，写完再清 0，防止跨秒进位写坏日历！" },
          { x: 580, y: 84, t: "三模块合规✓", tone: "ok", w: ["w-c18-1", "w-c18-2", "w-c18-3"], m: ["总线授时补偿 ✓", "Smart I/O 零CPU✓", "eFuse 受控零误烧✓", "✓ 芯片卷完美收官!"], cap: "✓ 第 1 步：用 Smart I/O 在 DeepSleep 下做引脚门控/滤波，eFuse 严格留待受控产线工具！", v: "<strong>🎉 芯片卷 18 章收官里程碑：</strong>三大最容易“定板后追悔莫及”的小模块全盘掌握！" }
        ],
        no_wco: [
          { x: 100, y: 84, t: "💥 每天差 1 小时!", tone: "err", w: ["w-c18-1"], m: ["❌ 无 WCO 跑 ILO", "误差高达 ±5%!", "1天飘 ~72 分钟!", "💥 离线时钟彻底失准!"], cap: "💥 惨案 1：产品要求断电离线精准记时，硬件省掉了 32.768 kHz 晶体——软件想靠 RTC 数字校准硬拉 ILO，结果温漂远超校准范围，一天差出一小时！", v: "<strong>💥 现实结论：</strong>离线精准守时必须有 WCO 晶体（或外部 RTC 芯片），或者在联网醒来时靠 CAN/车载时间同步报文定期校时！", cls: "danger" }
        ],
        efuse_oops: [
          { x: 580, y: 84, t: "💥 熔丝误烧永久锁!", tone: "err", w: ["w-c18-1", "w-c18-2", "w-c18-3"], m: ["eFuse 只能 0→1", "❌ 误烧禁调试位!", "SWD 永久物理断连!", "💥 板子只能换芯片!"], cap: "💥 惨案 2：测试脚本写错熔丝位偏移，一发命令把芯片物理熔丝烧断——eFuse 无法擦回 0，板上的样品 MCU 瞬间永久锁死只能热风枪换片！", v: "<strong>💥 铁律红线：</strong>eFuse 烧写必须与常规刷写固件彻底物理隔离，只在量产受控产线执行！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c18-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c18-audit"), {
        broken: [
          { code: "/* 未置位 BACKUP_RTC_RW.WRITE 锁就直接写时/分/秒寄存器 */", status: "bad", tag: "❌ 写操作静默失效或撕裂!", msg: "CYT2BL RTC 要求显式置位 WRITE=1 冻结更新，写完再清 0 原子提交！" },
          { code: "/* VBAT 曾完全掉电，重启后未检查 RTC_STATUS 有效位就直接信日历 */", status: "warn", tag: "⚠ 读出乱码初始时间!", msg: "必须核查复位与备份域供电有效标志，不可信时标记未授时并等待总线同步！" },
          { code: "/* 把 eFuse 熔丝烧写代码混编进日常调试固件的 main() 里 */", status: "bad", tag: "❌ 一跑错就永毁样品芯片!", msg: "eFuse 是物理一次性熔断，绝不允许混入普通调试固件！" }
        ],
        fixed: [
          { code: "/* 严格执行 WRITE=1 → 写 TIME/DATE → WRITE=0 原子提交协议 */", status: "ok", tag: "✓ 日历读写零撕裂", msg: "保证跨午夜/跨秒进位时读出与写入都绝对一致！" },
          { code: "/* 上电校验备份域标志；HB-1 无 WCO 时采用上电车载时间同步策略 */", status: "ok", tag: "✓ 时间可信边界清晰", msg: "既不误信假时间，又能低成本满足业务时间戳需求！" },
          { code: "/* Smart I/O 仅配到手册支持端口；eFuse 严格归口产线安全烧录流程 */", status: "ok", tag: "✓ 零不可逆事故", msg: "开发调试永远安全可反复擦写！" }
        ]
      }, "broken", 0);
    }

    /* ================= minimum/s04：最小系统六关中断证据链显微镜 ================= */
    mountMicroscope({
      id: "s04-irq-microscope", p: "s04", playLabel: "▶ 自动慢放六关链",
      wires: ["w-s04-1", "w-s04-2", "w-s04-3"], metrics: ["pin", "route", "isr", "os"], shakeId: "b-s04-isr",
      scenarios: {
        ok: [
          { x: 100, y: 84, t: "SBC_INT_N ↓", tone: "ok", w: [], m: ["P 下降沿捕获✓", "表18系统源→CM4", "NVIC 使能就绪✓", "准备唤醒 OS 任务"], cap: "第 0 步：HB-1 的 SBC_INT_N 产生下降沿，经 GPIO 边沿检测触发系统中断源并路由到 CM4 的外部 IRQ0..7！", v: "<strong>记住三层不同编号：</strong>① 系统源号（表 18） ≠ ② CPU IRQ0..7 ≠ ③ 向量表异常号！" },
          { x: 580, y: 84, t: "清源→激活任务✓", tone: "ok", w: ["w-s04-1", "w-s04-2", "w-s04-3"], m: ["源标志已清 ✓", "路由核无误 ✓", "Cat2 ISR 极短 ✓", "✓ ActivateTask 读SBC!"], cap: "✓ 第 1 步：进入 AUTOSAR OS 封装的 Cat2 ISR，先清除 GPIO/外设源标志再 ActivateTask，把耗时 SPI 读 SBC 留给任务层！", v: "<strong>🎉 最短延迟、零漏采标杆：</strong>ISR 快进快出清源放人，把通信总线操作全部沉到任务里！" }
        ],
        wrong_core: [
          { x: 260, y: 84, t: "💥 路由错给 CM0+!", tone: "err", w: ["w-s04-1"], m: ["示波器沿清晰", "❌ 映射到了 CM0+!", "CM4 NVIC 死寂!", "💥 ISR 永远进不去!"], cap: "💥 惨案 1：示波器上 SBC_INT_N 脉冲清清楚楚，CM4 的 ISR 死活不进！排查 CPUSS_CM4_SYSTEM_INT_CTL 才发现映射有效位没开或配到了 CM0+！", v: "<strong>💥 双核路由第一核对点：</strong>CM0+ 和 CM4 各自拥有独立的系统源→IRQ 映射表，改一核不会自动同步给另一核！", cls: "danger" }
        ],
        no_ack: [
          { x: 432, y: 84, t: "💥 忘清外设源!", tone: "err", w: ["w-s04-1", "w-s04-2"], m: ["只清了 NVIC!", "外设源仍拉高!", "退出瞬秒又重进!", "💥 整颗核卡死风暴!"], cap: "💥 惨案 2：ISR 里只清了 NVIC Pending 位却忘了清 GPIO/外设本身的中断状态寄存器——一返回就被持续拉高的电平瞬间拉回 ISR，任务彻底饿死！", v: "<strong>💥 清源铁律：</strong>必须先清外设本体状态位（并做一次读回保证总线写完成），绝不能只清 NVIC！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("s04-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("s04-audit"), {
        broken: [
          { code: "/* ISR 里直接执行同步 SPI 轮询读 SBC 寄存器（耗时数百微秒） */", status: "bad", tag: "❌ 阻塞同/低优先级全线中断!", msg: "ISR 必须极短：只清外设中断源 + ActivateTask/SetEvent，把耗时 SPI 通信放到 OS 任务执行！" },
          { code: "/* 把 Datasheet 表 18 的系统中断源编号直接当作 NVIC IRQ 号去使能 */", status: "bad", tag: "❌ 两层编号完全错位!", msg: "CYT2BL 的系统源必须经 CPUSS 映射到该核的 IRQ0..7，表 18 编号不是 NVIC IRQ 号！" },
          { code: "/* 忘记清 GPIO/外设源状态寄存器，只调用 NVIC_ClearPendingIRQ() */", status: "bad", tag: "❌ 中断风暴彻底饿死主任务!", msg: "外设源保持有效会立刻再次拉高 NVIC Pending，退出 ISR 下一拍立刻重进！" }
        ],
        fixed: [
          { code: "/* Cat2 ISR：清 GPIO_INTR 并读回确认 → ActivateTask(Task_SbcRead) → 返回 */", status: "ok", tag: "✓ 微秒级快进快出", msg: "极大降低全系统中断最坏响应延迟，彻底告别偶发丢脉冲！" },
          { code: "/* 查表 18 源号 → 写 CM4_SYSTEM_INT_CTL 映射至 IRQ_x → 使能 CM4 NVIC IRQ_x */", status: "ok", tag: "✓ 三层编号一一闭环", msg: "外设、CPUSS、NVIC、OS 配置四处全对齐！" },
          { code: "/* 审视全站最长关中断临界区时长，确保最坏延迟小于 SBC 响应期限 */", status: "ok", tag: "✓ 时延账本可量化证明", msg: "把“偶尔慢半毫秒”拆成可测量、可验证的实时预算！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
