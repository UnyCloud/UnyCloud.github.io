/* Wave 2 第二批（c12–c15）V3 显微镜剧场与逐行审计引擎 */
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

    /* ================= c12：SAR ADC 采样显微镜 ================= */
    mountMicroscope({
      id: "c12-sar-microscope", p: "c12", playLabel: "▶ 自动慢放 ADC",
      wires: ["w-c12-1", "w-c12-2", "w-c12-3"], metrics: ["vin", "pad", "cap", "code"], shakeId: "b-c12-sar",
      scenarios: {
        ok: [
          { x: 86, y: 84, t: "VBAT 分压", tone: "ok", w: [], m: ["12.0V → 2.00V", "HIGHZ_ANALOG ✓", "采样开关闭合", "准备充电"], cap: "第 0 步：HB-1 电池电压经高阻电阻分压与 1 nF 滤波电容送到 P18.1（数字输入缓冲与上拉全关）！", v: "<strong>模拟输入首要守则：</strong>模拟脚必须配 <code>HIGHZ_ANALOG</code>，关闭施密特输入缓冲与内部上/下拉，避免漏电流拉偏分压！" },
          { x: 598, y: 84, t: "充饱→2482✓", tone: "ok", w: ["w-c12-1", "w-c12-2", "w-c12-3"], m: ["2.000V 精准 ✓", "零漏电 ✓", "采样窗 ≥ 9τ ✓", "✓ 12位码 2482/4095"], cap: "✓ 第 1 步：采样窗拉够 ≥ 9×RC，内部采样电容充分充到 99.99% 精度，12 位逐次逼近输出精准码值！", v: "<strong>🎉 硬件级抗噪加分项：</strong>打开硬件多次平均（Averaging）与上下限 Range Detect，过压/欠压无需 CPU 轮询自动报警！" }
        ],
        short_win: [
          { x: 432, y: 84, t: "窗太短没充饱!", tone: "err", w: ["w-c12-1", "w-c12-2"], m: ["源阻抗 20kΩ!", "HIGHZ 正常", "⚠ 仅 600ns 窗!", "💥 读数偏低 80mV!"], cap: "💥 惨案 1：照抄手册最小采样时间 600 ns，却忘了外面是 20 kΩ 高阻分压！采样电容还没充饱开关就断开了，每次测都比万用表低几十 mV！", v: "<strong>💥 解决公式：</strong>12 位精度要求充电到 &lt;0.5 LSB，采样时间必须满足 <code>t_sample ≥ 9 × (R_source + R_mux) × C_hold</code>，或加 1 nF+ 电荷桶电容并放慢采样率！", cls: "danger" }
        ],
        pullup_leak: [
          { x: 260, y: 84, t: "误开上拉漏电!", tone: "err", w: ["w-c12-1"], m: ["12.0V 实测", "❌ 误开上拉电阻!", "5kΩ 并联进分压!", "💥 电压彻底读歪!"], cap: "💥 惨案 2：Port 工具把 P18.1 漏改成了普通数字输入带内部上拉，几 kΩ 内部上拉直接和外部高阻分压网络并联，电压基准瞬间全歪！", v: "<strong>💥 模拟脚核对铁律：</strong>凡 ADC 引脚一律检查驱动模式为 <code>HIGHZ_ANALOG</code> 且 <code>IN_EN=0</code>！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c12-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c12-audit"), {
        broken: [
          { code: "/* 高阻 20kΩ 电池分压，采样时间仍保持手册极限最小值 600 ns */", status: "bad", tag: "❌ 电容没充饱偏低!", msg: "高源阻抗下必须按 9×RC 重新核算采样周期数，绝不能无脑套用最小采样时间！" },
          { code: "/* P18.1 配为 GPIO PULLUP 数字输入，同时连给 SAR ADC */", status: "bad", tag: "❌ 内部电阻篡改分压比!", msg: "内部上下拉与外部几十 kΩ 分压电阻并联，会直接造成几百 mV 固定偏差！" },
          { code: "/* 未执行出厂偏移/增益校准，且直接把噪声电源 VDDA 当精密 VREFH */", status: "warn", tag: "⚠ 满量程随负载飘移!", msg: "参考电压飘 1%，所有 12 位读数同步飘 1%！须确保 VREFH 干净滤波并启用硬件校准！" }
        ],
        fixed: [
          { code: "/* 按实际源阻抗 R_s + 通道开关阻抗核算采样时间 ≥ 9τ（并留温漂裕量） */", status: "ok", tag: "✓ 12位精度稳达 <0.5 LSB", msg: "每次采样电容均充分建立，读数与高精度万用表高度吻合！" },
          { code: "/* Port 工具锁定 P18.1 = HIGHZ_ANALOG (IN_EN=0)，隔离数字缓冲 */", status: "ok", tag: "✓ 模拟输入零串扰", msg: "消除数字输入翻转漏电流与电阻并联误差！" },
          { code: "/* 上电执行 SAR 偏移/增益校准 + 启用硬件平均与 Range Detect 越限中断 */", status: "ok", tag: "✓ 车规级精准可靠", msg: "噪声抑制与过压/欠压硬保护一步到位！" }
        ]
      }, "broken", 0);
    }

    /* ================= c13：DMA 与触发矩阵显微镜 ================= */
    mountMicroscope({
      id: "c13-dma-microscope", p: "c13", playLabel: "▶ 自动慢放 DMA",
      wires: ["w-c13-1", "w-c13-2", "w-c13-3"], metrics: ["trig", "desc", "width", "sram"], shakeId: "b-c13-sram",
      scenarios: {
        ok: [
          { x: 86, y: 84, t: "SCB4 触发", tone: "ok", w: [], m: ["TR_MUX 硬件直连✓", "静态 2D/链表 ✓", "DATA=8b/BUS=32b✓", "CPU 占用 0% ✓"], cap: "第 0 步：SCB4 读片外 Flash 256B，RX FIFO 水位触发信号经 TR_MUX 直接捅醒 P-DMA 通道，CPU 继续跑别的任务！", v: "<strong>✓ 260B > 256 限制怎么破？</strong>P-DMA 单个 1D 描述符最多 256 次，用 <strong>2D 描述符</strong>或<strong>两段描述符链表</strong>（4B 命令头 → 256B 数据）轻松零缝拼接！" },
          { x: 598, y: 84, t: "整页搬完✓", tone: "ok", w: ["w-c13-1", "w-c13-2", "w-c13-3"], m: ["整页 256B 完成✓", "乒乓双缓冲切换✓", "零越界零撕裂 ✓", "仅发 1 次中断 ✓"], cap: "✓ 第 1 步：整页 256B 自动落入已建 ECC 的 SRAM 双缓冲 A，DMA 自动切链到缓冲 B 并只给 CPU 发 1 次完成中断！", v: "<strong>🎉 零 CPU 搬运闭环：</strong>外设→TR_MUX→P-DMA→乒乓 SRAM，把中断频率降低两个数量级！" }
        ],
        stack_desc: [
          { x: 342, y: 84, t: "💥 栈描述符被毁!", tone: "err", w: ["w-c13-1", "w-c13-2"], m: ["触发已发", "❌ 描述符在局部栈!", "函数返回栈复用!", "💥 DMA 写飞全片!"], cap: "💥 惨案 1：在函数里把 `cy_stc_dma_descriptor_t desc` 定义为局部变量！启动异步 DMA 后函数返回，栈空间被覆盖，DMA 读到乱码地址直接踩爆 SRAM！", v: "<strong>💥 DMA 第一铁律：</strong>所有 DMA 描述符与目标缓冲区必须放在 <code>static</code> / 全局持久段（且 4 字节对齐），绝不能放局部栈上！", cls: "danger" }
        ],
        bus_width: [
          { x: 598, y: 84, t: "💥 访问宽错配!", tone: "err", w: ["w-c13-1", "w-c13-2", "w-c13-3"], m: ["触发正常", "描述符有效", "❌ 写外设配 BYTE!", "💥 寄存器 BusFault!"], cap: "💥 惨案 2：只搬 1 字节数据到 SCB TX_FIFO_WR，却把总线访问宽度也设为 BYTE（而外设寄存器只接受 32 位 WORD 访问），立刻触发总线错误！", v: "<strong>💥 区分“数据宽度”与“总线访问宽度”：</strong>从 SRAM 读字节时可设 <code>DATA_SIZE=BYTE</code>，但写 32 位外设 FIFO 寄存器时必须保持 <code>DST_TRANSFER_SIZE=WORD</code>！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c13-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c13-audit"), {
        broken: [
          { code: "void start_spi_dma(void) { dma_desc_t desc; /* 局部变量在栈上! */ dma_go(&desc); }", status: "bad", tag: "❌ 异步搬运踩爆内存!", msg: "函数返回后 desc 栈帧立刻被后续调用覆写，DMA 硬件再去抓描述符就会读到随机野地址！" },
          { code: "/* 搬 8-bit 字节到 32-bit 外设寄存器，却把 DST_TRANSFER_SIZE 设为 DATA_SIZE(8b) */", status: "bad", tag: "❌ 触发外设总线故障!", msg: "大多数 32 位外设 FIFO 寄存器要求 32 位 WORD 访问，须区分数据宽度与总线访问宽度！" },
          { code: "/* 冷启后直接让 P-DMA 往未 64 位初始化的 SRAM 写字节 */", status: "warn", tag: "⚠ 触发 SRAM ECC 故障!", msg: "详见 c03：冷启未初始化 SRAM 的 7 位 ECC 校验位是随机值，子字写入读-改-写会炸 ECC！" }
        ],
        fixed: [
          { code: "static __attribute__((aligned(4))) dma_desc_t g_spi_desc; /* 全局持久 4B 对齐 */", status: "ok", tag: "✓ 生命周期绝对安全", msg: "描述符全程稳居 .bss/.data 段，支持链表循环永不悬空！" },
          { code: "/* DATA_SIZE = BYTE, SRC_XFER = DATA_SIZE, DST_XFER = WORD (写32b外设FIFO) */", status: "ok", tag: "✓ 总线访问完全合规", msg: "硬件自动零扩展为 32 位写入外设寄存器，零 BusFault！" },
          { code: "/* 启动汇编 64 位清零全量 SRAM 建齐 ECC 后，再交由 P-DMA 乒乓双缓冲 */", status: "ok", tag: "✓ ECC 零告警零撕裂", msg: "DMA 与 CPU 各自访问独立缓冲，安全高效！" }
        ]
      }, "broken", 0);
    }

    /* ================= c14：电源与低功耗显微镜 ================= */
    mountMicroscope({
      id: "c14-pwr-microscope", p: "c14", playLabel: "▶ 自动慢放休眠",
      wires: ["w-c14-1", "w-c14-2", "w-c14-3"], metrics: ["cm4", "cm0", "mode", "curr"], shakeId: "b-c14-pwr",
      scenarios: {
        ok: [
          { x: 100, y: 84, t: "双核发睡意", tone: "ok", w: [], m: ["CM4 SLEEPDEEP=1", "CM0+ 收到 IPC 通知", "准备停高频时钟", "几十 mA → 准备降"], cap: "第 0 步：应用核 CM4 关闭 CAN/SCB/TCPWM，经 IPC 通知安全核 CM0+ 准备同步进 DeepSleep！", v: "<strong>双核芯片最大休眠坑：</strong>只有 <strong>CM0+ 与 CM4 两颗核同时</strong> 置位 SLEEPDEEP 并执行 WFI，芯片硬件才会真正拉下高频域进入 DeepSleep！" },
          { x: 580, y: 84, t: "真深睡 µA✓", tone: "ok", w: ["w-c14-1", "w-c14-2", "w-c14-3"], m: ["CM4 深睡 ✓", "CM0+ 深睡 ✓", "DeepSleep 生效✓", "✓ 降至数十 µA!"], cap: "✓ 第 1 步：双核同睡后硬件自动停 PLL/Flash、保留 SRAM；当 GPIO/SCB0/RTC 唤醒到来时，从 WFI 下一条指令恢复并重锁 PLL！", v: "<strong>🎉 完美达标整车静态电流：</strong>唤醒后记得按序重启 ECO/PLL 并恢复外设时钟，绝不可在 IMO 下直接开 CAN！" }
        ],
        one_core_awake: [
          { x: 342, y: 84, t: "💥 CM0+ 没睡!", tone: "err", w: ["w-c14-1", "w-c14-2"], m: ["CM4 已 WFI", "❌ CM0+ 仍在死循环!", "压根没进 DeepSleep!", "💥 静态电流 18 mA!"], cap: "💥 惨案 1：工程师在 CM4 里写了整套 DeepSleep 代码，实测静态电流死活下不去——拆开一看 CM0+ 还在 Active 态跑空闲循环，整个主稳压器根本没关！", v: "<strong>💥 查电流下不去第一铁律：</strong>用 IPC 协同双核同步睡，并逐脚排查有没有浮空/外部反灌电的 GPIO！", cls: "danger" }
        ],
        hib_freeze: [
          { x: 580, y: 84, t: "💥 忘解 IO 冻结!", tone: "err", w: ["w-c14-1", "w-c14-2", "w-c14-3"], m: ["Hibernate 唤醒", "走复位重跑启动", "❌ 忘清 FREEZE_IO!", "💥 所有引脚死锁不动!"], cap: "💥 惨案 2：从 Hibernate 醒来走复位重跑了 main()，但 CAN/SPI/LED 全部毫无反应——因为 Hibernate 冻结了所有引脚锁存器，醒来忘了写解锁位！", v: "<strong>💥 Hibernate 唤醒必做项：</strong>启动检测为 Hibernate 唤醒时，须先按序重配各引脚状态，再清除 <code>PWR_HIBERNATE.FREEZE_IO</code> 解除锁存！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c14-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c14-audit"), {
        broken: [
          { code: "/* 仅在 CM4 调用 __WFI() 进 DeepSleep，未通知 CM0+ 同步入睡 */", status: "bad", tag: "❌ 根本进不去 DeepSleep!", msg: "双核任意一核未睡，系统仅停在 Sleep 态，高频域和稳压器照跑，电流高达十几毫安！" },
          { code: "/* DeepSleep 唤醒后直接开始发 CAN 报文（未等 ECO/PLL 重新锁定） */", status: "bad", tag: "❌ CAN 波特率全歪报 Bus-Off!", msg: "DeepSleep 唤醒默认先跑 IMO 内部时钟，必须等 ECO+PLL 重锁并切回高速时钟后再启用 CAN！" },
          { code: "/* 休眠前未把未用引脚/外设脚设成安全电平，对外设芯片造成 IO 反灌漏电 */", status: "warn", tag: "⚠ 静态电流超标几百 µA!", msg: "当外部芯片断电而 MCU 引脚仍输出 3.3V，电流会通过 ESD 保护二极管倒灌，彻底烧毁微安预算！" }
        ],
        fixed: [
          { code: "/* CM4 经 IPC 协调 CM0+ 双核协同置位 SLEEPDEEP + WFI 进入真 DeepSleep */", status: "ok", tag: "✓ 真正切入微安级深睡", msg: "主时钟与高频外设彻底关断，SRAM 内容完整保持！" },
          { code: "/* 唤醒回调中按序重起 ECO → 锁 PLL → 切 CLK_HF → 恢复外设通信 */", status: "ok", tag: "✓ 通信时钟零漂移", msg: "首帧 CAN 报文精准命中 500k/2M 采样点！" },
          { code: "/* 休眠前遍历 Port 表：对断电外设相连引脚切 HIGHZ/输出低防反灌 */", status: "ok", tag: "✓ 整板静流轻松达标", msg: "杜绝隐藏漏电路径，完美过车规熄火暗电流测试！" }
        ]
      }, "broken", 0);
    }

    /* ================= c15：看门狗与故障黑匣子显微镜 ================= */
    mountMicroscope({
      id: "c15-wdt-microscope", p: "c15", playLabel: "▶ 自动慢放 WDT",
      wires: ["w-c15-1", "w-c15-2", "w-c15-3"], metrics: ["win", "clk", "fault", "res"], shakeId: "b-c15-fault",
      scenarios: {
        ok: [
          { x: 100, y: 84, t: "窗口合法喂狗", tone: "ok", w: [], m: ["落入合法喂狗窗✓", "ILO ±5% 已折算✓", "Fault 无异常 ✓", "片内+SBC 双稳✓"], cap: "第 0 步：任务既不过早喂（躲开下限）也不过晚喂（留足 ILO ±5% 温漂与调度抖动裕量），安全通过片内 WDT 与片外 SBC 监督！", v: "<strong>✓ 窗口看门狗价值：</strong>普通看门狗只防“死循环不喂”，窗口看门狗同时抓出“程序跑飞狂喂”！" },
          { x: 580, y: 84, t: "黑匣子清零✓", tone: "ok", w: ["w-c15-1", "w-c15-2", "w-c15-3"], m: ["双狗同步在线 ✓", "CSV 盯紧 ECO ✓", "上电先读 Fault ✓", "✓ 读完清 RES_CAUSE!"], cap: "✓ 第 1 步：每次冷/热启动先将 RES_CAUSE 与 Fault DATA0..3 落盘快照，再写 1 清零粘滞位，保证下次复位证据 100% 干净！", v: "<strong>🎉 车规黑匣子铁律：</strong>有了干净的 Fault + RES_CAUSE 快照，台架偶发重启再也不是玄学！" }
        ],
        too_early: [
          { x: 342, y: 84, t: "💥 喂太早/低温漂!", tone: "err", w: ["w-c15-1", "w-c15-2"], m: ["❌ 踩穿窗口下限!", "低温 ILO -5% 变慢", "触发 WDT 复位!", "💥 接调试器不复现!"], cap: "💥 惨案 1：常温没事，进低温箱每几十分钟重启一次；接上 JTAG 调试器又永不复现！真相：低温 ILO 慢了 5% 导致软件喂狗踩进下限禁区，且 JTAG 暂停了 WDT！", v: "<strong>💥 破案钥匙：</strong>窗口下限按最慢时钟折算、上限按最快时钟折算，并留足 OS 调度抖动与 OTA 临界区裕量！", cls: "danger" }
        ],
        sticky_res: [
          { x: 580, y: 84, t: "💥 误拿旧案定罪!", tone: "err", w: ["w-c15-1", "w-c15-2", "w-c15-3"], m: ["本次是欠压/故障", "RES_CAUSE 没清!", "❌ 残留上周 WDT 位", "💥 狂改狗超时治标!"], cap: "💥 惨案 2：上电读 RES_CAUSE 忘了写 1 清除，上周留下的 WDT 粘滞位一直亮着！今天其实另有 Fault 故障，工程师却误判成看门狗狂改超时！", v: "<strong>💥 复位证据链硬规矩：</strong>启动阶段读完 <code>RES_CAUSE</code> 存入内存/NvM 后必须立即写 1 清零，且同步读 <code>FAULT_STRUCTx</code> 抓真凶！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c15-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c15-audit"), {
        broken: [
          { code: "uint32_t cause = SRSS->RES_CAUSE; /* 只读不写 1 清除粘滞位! */", status: "bad", tag: "❌ 旧复位位永久污染新案!", msg: "RES_CAUSE 跨非上电复位一直累加保留；读完不清零，今后每次重启都会看到满屏历史旧罪名！" },
          { code: "/* 在 100ms 同步擦写片内 Flash 临界区里死等，未同步喂片外 SBC 看门狗 */", status: "bad", tag: "❌ OTA 半路被 SBC 拍死!", msg: "片外 SBC 拥有独立时基，不知道 MCU 正在擦 Flash；超时直接拉低 XRES_L 导致刷写半途变砖风险！" },
          { code: "/* 按标称 ILO=32.768kHz 精准卡边设窗口，未计入 ±5% 全温漂移 */", status: "warn", tag: "⚠ 进高低温箱必偶发重启!", msg: "窗口上下限必须叠加最坏温漂 ±5% + 调度抖动，绝不可贴边设置！" }
        ],
        fixed: [
          { code: "g_boot_cause = SRSS->RES_CAUSE; SRSS->RES_CAUSE = g_boot_cause; /* 写1清零 */", status: "ok", tag: "✓ 每次复位证据 100% 干净", msg: "配合保存 FAULT_STRUCT STATUS/DATA0..3，精准还原案发现场！" },
          { code: "/* Flash 擦写走异步非阻塞状态机 + 独立高优先级喂狗窗口协调 SBC */", status: "ok", tag: "✓ OTA 与 WDT 永不打架", msg: "绝不阻塞喂狗任务，同时保住真死机时的安全复位能力！" },
          { code: "/* 窗口上下限按 ILO 最坏 ±5% 漂移 + 最大任务抖动留出 ≥20% 安全余量 */", status: "ok", tag: "✓ -40℃~+125℃ 全温零误杀", msg: "彻底终结“常温好、进温箱重启”的经典噩梦！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
