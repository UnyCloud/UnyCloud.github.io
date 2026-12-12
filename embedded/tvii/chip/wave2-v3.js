/* Wave 2 芯片外设卷（c08–c18）统一 V3 显微镜剧场与逐行审计引擎（复用 shared/v3-stage.js） */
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

    /* ================= c08：CAN FD + 车规 SIC SBC 显微镜 ================= */
    mountMicroscope({
      id: "c08-can-microscope", p: "c08",
      playLabel: "▶ 自动慢放 CAN FD",
      wires: ["w-c8-1", "w-c8-2", "w-c8-3"],
      metrics: ["phase", "mram", "tdc", "err"],
      shakeId: "b-c8-phy",
      scenarios: {
        ok: [
          { x: 86, y: 84, t: "Tx Buf 写帧", tone: "ok", w: [], m: ["仲裁段 500k", "MRAM 独占 ✓", "待切 BRS", "TEC=0 Active✓"], cap: "第 0 步：CPU 将 64B CAN FD 报文写入共享消息 RAM 独占偏移区，并置位 TXBAR 请求发送。", v: "<strong>共享消息 RAM 规则：</strong>同组多通道共享一整块 MRAM，各通道 Filter/FIFO/Tx 偏移必须严格不重叠！" },
          { x: 342, y: 84, t: "BRS 切 2M!", tone: "ok", w: ["w-c8-1", "w-c8-2"], m: ["数据段 2 Mbps", "ECC 正常 ✓", "TDC+SSP 生效✓", "TEC=0 Active✓"], cap: "第 1 步：仲裁获胜后在 BRS 位瞬间变速至 2 Mbps；TDC 硬件自动测出环路延迟并把二次采样点 SSP 往后挪！", v: "<strong>✓ 高速 CAN FD 秘籍：</strong>数据段 ≥ 2 Mbps 时，收发器环路延迟超过半个位时间，必须开启 <code>DBTP.TDC=1</code>！" },
          { x: 598, y: 84, t: "SIC 稳发✓", tone: "ok", w: ["w-c8-1", "w-c8-2", "w-c8-3"], m: ["64B 稳定收发✓", "MRAM 零碰撞✓", "SSP 精准采样✓", "TEC=0 ✓"], cap: "✓ 第 2 步：车规 CAN FD SIC 收发器（如集成于 SBC 内）主动抑制总线振铃，对方精准回 ACK！", v: "<strong>🎉 车规 CAN FD 全通：</strong>SIC（信号改善能力）收发器能显著削平复杂拓扑反射振铃，轻松稳跑 2–5 Mbps！" }
        ],
        stb_sleep: [
          { x: 598, y: 84, t: "STB 未退出!", tone: "err", w: ["w-c8-1", "w-c8-2"], m: ["狂重发 ACK 错", "MRAM 正常", "收发器 Standby!", "💥 示波器一条直线!"], cap: "💥 惨案 1：HB-1 的 CANB 收发器待机脚 STB (P5.1) 没拉到 Normal 电平，TXD 有脉冲但 CANH/CANL 一条死直线！", v: "<strong>💥 示波器无差分波形第一排查：</strong>先量收发器供电与 <code>STB</code> 引脚（或通过 SPI 查 SBC 收发器是否处于 Normal 模式）！", cls: "danger" }
        ],
        no_tdc: [
          { x: 342, y: 84, t: "漏开 TDC!", tone: "err", w: ["w-c8-1", "w-c8-2"], m: ["2~5M 数据段!", "MRAM 正常", "❌ TDC=0 未开!", "💥 Bit Error 暴增!"], cap: "💥 惨案 2：低速 500 kbps 一切正常，一开 2–5 Mbps 数据段立刻狂报 Bit Error——收发器延迟 180ns 还没传回来，控制器就采样了！", v: "<strong>💥 高速数据段必开 TDC：</strong>让硬件测量实际 TX→RX 环路延迟 <code>TDCV</code> 再叠加偏移 <code>TDCO</code>，绝不能拿普通采样点硬扛 2–5 Mbps！", cls: "danger" }
        ],
        mram_overlap: [
          { x: 86, y: 84, t: "MRAM 撞车!", tone: "err", w: ["w-c8-1"], m: ["单测都好!", "💥 通道偏移重叠!", "ECC 报错触发!", "💥 秒退 INIT!"], cap: "💥 惨案 3：CANA 与 CANB 单独跑都完美，一起跑时通道 1 的 Tx 缓冲覆盖了通道 0 的 Rx FIFO，触发 ECC 不可纠错并掉进 INIT！", v: "<strong>💥 共享 MRAM 黄金审计法：</strong>画一张偏移账本把同组所有通道的起止字地址加总核对，严禁任何 1 字节重叠！", cls: "danger" }
        ],
        busoff: [
          { x: 342, y: 84, t: "TEC > 255!", tone: "err", w: ["w-c8-1", "w-c8-2"], m: ["💥 Bus-Off 脱网", "CCCR.INIT=1", "禁止干扰总线", "需 128×11 隐性恢复"], cap: "💥 惨案 4：总线短路或终端电阻缺失，TEC 飙升过 255，硬件自动置位 CCCR.INIT=1 强制脱网！", v: "<strong>🛡 ISO 11898-1 恢复铁律：</strong>软件不可盲目死循环瞬间重启；经 CanSM 延时策略清 <code>CCCR.INIT=0</code> 后须听满 <strong>128 × 11 连续隐性位</strong>才真正归队！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c08-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c08-audit"), {
        broken: [
          { code: "/* CAN FD 2 Mbps 数据段：DBTP.TDC = 0（未启用发送延迟补偿） */", status: "bad", tag: "❌ 高速必报 Bit Error!", msg: "2 Mbps 单个位仅 500 ns，收发器环路延迟 150–250 ns 足以让发送节点读回前一位电平，必须开 TDC！" },
          { code: "/* CAN1_CH0 RXFIFO=0x0000..0x0200；CAN1_CH2 TXBUF=0x0180..0x0300 */", status: "bad", tag: "❌ MRAM 偏移撞车!", msg: "同组通道共享消息 RAM，0x0180–0x01FF 重叠导致并发即互相踩踏并触发 ECC 退回 INIT！" },
          { code: "/* Can_Init 后未把外部收发器 STB 脚(P5.1)切入 Normal 就直接发帧 */", status: "warn", tag: "⚠ 收发器还在休眠!", msg: "控制器不断重发直到进入错误被动，总线上却看不到任何差分波形！" }
        ],
        fixed: [
          { code: "DBTP.TDC = 1; TDCR.TDCO = calc_ssp_offset(); /* 精准补偿环路延迟 */", status: "ok", tag: "✓ 2~5 Mbps 稳健采样", msg: "SSP 二次采样点随实际环路延迟自适应平移，完美消除高速位错误！" },
          { code: "/* 组内共享 MRAM 严格分区账本：CH0[0x0000..0x03FF], CH2[0x0400..0x07FF] */", status: "ok", tag: "✓ 零重叠安全隔离", msg: "多路并发零踩踏、ECC 零误报！" },
          { code: "CanTrcv_SetOpMode(CANB, NORMAL); /* 确保 SBC/独立收发器退出待机 */", status: "ok", tag: "✓ 物理层就绪再发帧", msg: "收发器与控制器状态机严格对齐，首次发帧即收 ACK！" }
        ]
      }, "broken", 0);
    }

    /* ================= c09：SCB + 片外 64 Mbit SPI NOR 显微镜 ================= */
    mountMicroscope({
      id: "c09-scb-microscope", p: "c09",
      playLabel: "▶ 自动慢放 SCB/NOR",
      wires: ["w-c9-1", "w-c9-2", "w-c9-3"],
      metrics: ["clk", "mode", "fifo", "nor"],
      shakeId: "b-c9-nor",
      scenarios: {
        ok: [
          { x: 86, y: 84, t: "WREN 0x06", tone: "ok", w: [], m: ["CLK_PERI 分频✓", "SPI Mode 0 (0,0)", "TX FIFO 装入", "WEL 写使能置 1✓"], cap: "第 0 步：SCB4 拉低片选向片外 64 Mbit SPI NOR 发送 0x06 (WREN)，解锁写使能锁存 WEL！", v: "<strong>SPI NOR 第一铁律：</strong>任何扇区擦除或页编程之前，都必须先发一次独立片选包裹的 <code>0x06 (WREN)</code>！" },
          { x: 342, y: 84, t: "PageProg 0x02", tone: "ok", w: ["w-c9-1", "w-c9-2"], m: ["OVS=4 高速✓", "LATE_MISO=1 ✓", "256B 整页突发", "写入页缓存中"], cap: "第 1 步：发 0x02 + 24 位页对齐地址 + ≤256B 数据；注意绝不可跨 256B 页边界，否则写指针会回绕覆写页首！", v: "<strong>✓ 高速采样提示：</strong>SPI 高速读写打开 <code>LATE_MISO_SAMPLE</code>，把 MISO 采样沿延迟半拍吃掉回程线延迟！" },
          { x: 598, y: 84, t: "WIP=0 ✓", tone: "ok", w: ["w-c9-1", "w-c9-2", "w-c9-3"], m: ["时钟稳定 ✓", "Mode 0 一致 ✓", "RX 读回状态字", "✓ WIP=0 落盘成功!"], cap: "✓ 第 2 步：循环发 0x05 (RDSR) 轮询 WIP(bit0) 直到归 0——数据安全落盘片外 NOR！", v: "<strong>🎉 片外 64 Mbit NOR 完美收官：</strong>记住擦/写完硬件会自动清 WEL，下一页必须重新发 <code>0x06</code>！" }
        ],
        cpol_wrong: [
          { x: 342, y: 84, t: "CPOL/CPHA 错!", tone: "err", w: ["w-c9-1", "w-c9-2"], m: ["时钟正常", "❌ 主Mode0/从Mode3", "移位沿采样!", "💥 错位 1bit / 0xFF!"], cap: "💥 惨案 1：同一条 SCB4 总线挂了 NOR (Mode 0) 和安全元件 (Mode 3)，切片选忘了切换 CPOL/CPHA，读回来全是 0xFF！", v: "<strong>💥 多从机共总线必查项：</strong>在移位沿采样会刚好采在电平跳变瞬间！每个从机 Job 必须带齐各自独立的 CPOL/CPHA 与波特率配置！", cls: "danger" }
        ],
        no_wip: [
          { x: 598, y: 84, t: "忘等 WIP=0!", tone: "err", w: ["w-c9-1", "w-c9-2", "w-c9-3"], m: ["时钟正常", "SPI 波形正常", "0x20 擦除中(忙)", "💥 后续写全被静默丢!"], cap: "💥 惨案 2：发完 0x20 (4KB 扇区擦除，需数十毫秒) 后没查 0x05 WIP 忙位，立刻狂发 0x02 页写——NOR 正在擦除直接忽略全部写命令！", v: "<strong>💥 读回全是 0xFF 真凶：</strong>SPI 示波器看波形一点毛病没有，问题出在没等 <code>RDSR.WIP==0</code> 就抢跑发写指令！", cls: "danger" }
        ],
        late_miso: [
          { x: 342, y: 84, t: "高速采晚了!", tone: "err", w: ["w-c9-1", "w-c9-2"], m: ["高速 SPI!", "⚠ LATE_MISO=0", "MISO 信号迟到", "💥 低速好/高速乱码!"], cap: "💥 惨案 3：降到 2 MHz 读得准准的，升到高速就开始随机跳错 1 bit——因为 Pad+走线+从机输出延迟叠加，正常采样沿还没稳住！", v: "<strong>💥 CYT2BL 硬件救星：</strong>开启 <code>SCB_SPI_CTRL.LATE_MISO_SAMPLE=1</code>，把采样点延后半个 SCLK 周期，直接吃掉往返延迟！", cls: "danger" }
        ],
        uart_drift: [
          { x: 86, y: 84, t: "IMO 跑串口!", tone: "err", w: ["w-c9-1"], m: ["⚠ 粗糙 IMO ±2%", "OVS 分频凑合", "停止位逐位漂移", "💥 换串口线就乱码!"], cap: "💥 惨案 4：用内部 ±2% IMO 给调试 UART 供钟，和另一端 USB 转串口误差一叠加超过 ~4.5%，第 10 位停止位采样点直接滑出窗外！", v: "<strong>💥 换根 USB 线乱码变多/消失之谜：</strong>双方误差方向相反就抵消、方向相同就超标！切到 16 MHz 晶体 + 小数分频器（16.5/24.5）彻底根治！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c09-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c09-audit"), {
        broken: [
          { code: "spi_send(0x20, addr); spi_send(0x02, addr, buf, 256); /* 没等 WIP 且漏 WREN */", status: "bad", tag: "❌ 写入静默丢失!", msg: "4KB 擦除期间 WIP=1 会丢弃所有写命令；且擦除完会自动清 WEL，页写前必须先等 WIP=0 再重发 WREN(0x06)！" },
          { code: "/* 从偏移 0x0000F0 起一口气用 0x02 写 64 字节（跨过 0x000100 页边界!） */", status: "bad", tag: "❌ 页内回绕覆写页首!", msg: "SPI NOR 页编程绝不可跨 256B 边界！超出部分会悄悄绕回 0x000000 把前 48 字节全覆盖毁掉！" },
          { code: "/* SCB I²C 模式 SDA/SCL 引脚配成 STRONG 推挽输出 */", status: "bad", tag: "❌ I²C 总线短路锁死!", msg: "I²C 是线与开漏总线，配推挽会与从机 ACK 下拉短路！必须配 OD_DRIVESLOW！" }
        ],
        fixed: [
          { code: "nor_wren(); nor_erase_4k(a); nor_wait_wip(); nor_wren(); nor_prog(a,b,n);", status: "ok", tag: "✓ 标准 NOR 状态机", msg: "严格遵循 WREN → 擦/写 → 轮询 WIP=0 闭环，零静默丢数！" },
          { code: "/* 驱动层自动按 256B 页边界切片，确保单次 0x02 绝不跨页回绕 */", status: "ok", tag: "✓ 跨页安全自动切块", msg: "按 min(remain, 256 - (addr & 0xFF)) 分片写入，永不覆写页首！" },
          { code: "/* I²C 引脚统一配 OD_DRIVESLOW + 合适外部上拉电阻 */", status: "ok", tag: "✓ 符合 I²C 电气规范", msg: "优雅线与仲裁，ACK/时钟延展零冲突！" }
        ]
      }, "broken", 0);
    }

    /* ================= c10：LIN 与 CXPI 显微镜 ================= */
    mountMicroscope({
      id: "c10-lin-microscope", p: "c10",
      playLabel: "▶ 自动慢放 LIN 帧",
      wires: ["w-c10-1", "w-c10-2", "w-c10-3"],
      metrics: ["field", "sync", "phy", "board"],
      shakeId: "b-c10-phy",
      scenarios: {
        ok: [
          { x: 86, y: 84, t: "Break ≥13b", tone: "ok", w: [], m: ["① Break 同步间隔", "≥13 位显性拉低", "主节点发帧头", "ISO 17987 标准✓"], cap: "第 0 步：主节点发 ≥13 位低电平 Break，强行唤醒并打断所有从机准备同步！", v: "<strong>为什么 LIN 省钱？</strong>单线 12V + 主节点主导帧头，从节点连外部晶振都省了！" },
          { x: 260, y: 84, t: "Sync 0x55", tone: "ok", w: ["w-c10-1"], m: ["② Sync 0x55", "5 个下降沿测速✓", "从机自动校准 RC", "波特率误差归零✓"], cap: "第 1 步：主节点发 0x55 (01010101)，从节点靠这 5 个均匀下降沿自动校准自己的低成本内部时钟！", v: "<strong>✓ 自动波特率同步：</strong>只要 Sync 场准确，从机内部 RC 偏差达 ±14% 也能稳稳对拍！" },
          { x: 598, y: 84, t: "PID+Data✓", tone: "ok", w: ["w-c10-1", "w-c10-2", "w-c10-3"], m: ["④ 应答+增强校验✓", "P0/P1 奇偶通过✓", "12V 1kΩ上拉 ✓", "✓ 一帧圆满收官!"], cap: "✓ 第 2 步：发 6 位 ID + P0/P1 奇偶 PID，指定从节点回 1–8B 数据 + 增强校验和（0x3C/3D 诊断帧除外）！", v: "<strong>🎉 LIN 2.x 完整闭环：</strong>硬件 LIN 控制器自动包办 Break/Sync/PID/校验和，大幅解放 CPU！" }
        ],
        no_pullup: [
          { x: 432, y: 84, t: "缺 1kΩ/EN!", tone: "err", w: ["w-c10-1", "w-c10-2"], m: ["MCU TX 有波形", "收发器 EN=0 ❌", "缺主节点 1kΩ上拉", "💥 12V 总线死寂!"], cap: "💥 惨案 1：示波器量 MCU 的 LIN_TX 脚脉冲漂亮得很，但 12V LIN 总线死寂——忘了拉高收发器 EN 脚，或主节点漏焊 1kΩ+二极管上拉！", v: "<strong>💥 LIN 主/从硬件硬差异：</strong>从节点内部约 30 kΩ 上拉，主节点必须在外部补 <strong>1 kΩ + 防倒灌二极管</strong>到 VBAT，否则上升沿慢到波形全塌！", cls: "danger" }
        ],
        hb1_unused: [
          { x: 598, y: 84, t: "四层排除✓", tone: "warn", w: ["w-c10-1"], m: ["芯片标 12 路", "64-LQFP 仅剩部分", "HB-1 无 LIN 收发器", "⚠ 删净 MCAL 残留!"], cap: "🛡 工程边界核查：Datasheet 写最多 12 路 LIN，但 HB-1 没贴 LIN 收发器——如果软件工程里残留了未删的 LIN 配置，会悄悄抢占 CAN/SPI 引脚！", v: "<strong>🛡 四层证据原则：</strong>芯片有 ≠ 封装引出 ≠ 引脚没冲突 ≠ 板上贴了收发器！不用的外设必须在配置器里彻底关闭并核对 Port 脚！", cls: "warn" }
        ]
      }
    });
    if (document.getElementById("c10-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c10-audit"), {
        broken: [
          { code: "/* 直接照搬评估板工程：HB-1 无 LIN 仍保留 Lin_Init 与对应 Port 复用 */", status: "bad", tag: "❌ 幽灵配置踩引脚!", msg: "未使用的 LIN 通道配置残留会覆盖同脚上的 CAN/SPI/GPIO HSIOM，引发莫名通信故障！" },
          { code: "/* LIN 诊断帧 0x3C / 0x3D 强行配置成 Enhanced Checksum（增强校验和） */", status: "bad", tag: "❌ 违反 ISO 17987!", msg: "ISO 17987 规定 0x3C 主请求帧与 0x3D 从响应帧必须始终使用经典校验和（Classic，不含 PID）！" },
          { code: "/* 用主节点跑 LIN 总线，却只靠收发器内部 30kΩ 从机上拉 */", status: "warn", tag: "⚠ 19.2kbps 波形塌陷!", msg: "30 kΩ 仅够从机，主节点必须外加 1 kΩ 上拉电阻 + 串联防倒灌二极管！" }
        ],
        fixed: [
          { code: "/* 核对原理图与封装：本板未用 LIN，MCAL 移除 Lin 模块并保持引脚按实际用途配置 */", status: "ok", tag: "✓ 零残留零踩踏", msg: "所有外设使能与原理图 BOM 一一对应，绝不留无主配置！" },
          { code: "/* 常规帧(0x00~0x3B)按 LDF 用增强校验，0x3C/0x3D 固定使用经典校验 */", status: "ok", tag: "✓ 协议完全合规", msg: "与标准 LIN 诊断测试仪无缝握手！" },
          { code: "/* 主节点补齐 1kΩ + 二极管到 VBAT，且软件拉高收发器 EN/NSLP */", status: "ok", tag: "✓ 12V 边沿陡峭清晰", msg: "全温区 19.2 kbps 采样裕量充足！" }
        ]
      }, "broken", 0);
    }

    /* ================= c11：TCPWM 硬件捕获与互补死区 PWM 显微镜 ================= */
    mountMicroscope({
      id: "c11-tcpwm-microscope", p: "c11",
      playLabel: "▶ 自动慢放 TCPWM",
      wires: ["w-c11-1", "w-c11-2", "w-c11-3"],
      metrics: ["mode", "cnt", "cc", "out"],
      shakeId: "b-c11-out",
      scenarios: {
        capture: [
          { x: 86, y: 84, t: "P14.2 边沿", tone: "ok", w: [], m: ["硬件捕获模式", "Grp2 32位计数✓", "等待心跳边沿", "CPU 占用 0% ✓"], cap: "第 0 步：HB-1 协处理器心跳线 P14.2 经触发矩阵 TR_MUX 接入 TCPWM 捕获输入，CPU 全程不用轮询！", v: "<strong>✓ 硬件拍表思路：</strong>边沿一到硬件自动把瞬时计数值锁进 CC0/CC1，彻底消除中断响应抖动误差！" },
          { x: 598, y: 84, t: "锁存周期✓", tone: "ok", w: ["w-c11-1", "w-c11-2", "w-c11-3"], m: ["捕获完成 ✓", "无 16位溢出 ✓", "ΔCC0 = 精确周期", "仅超时才中断 ✓"], cap: "✓ 第 1 步：上升沿与下降沿分别自动落表，软件随时相减得精准周期和占空比；心跳丢失触发 TC 超时报警！", v: "<strong>🎉 车规心跳监控标杆方案：</strong>省 CPU、微秒级精度、死机丢脉冲立刻由硬件超时兜底报警！" }
        ],
        deadtime_ok: [
          { x: 598, y: 84, t: "插入死区✓", tone: "ok", w: ["w-c11-1", "w-c11-2", "w-c11-3"], m: ["互补死区 PWM", "Grp1 电机增强", "CC0_BUFF 无毛刺", "上下桥零直通 ✓"], cap: "✓ 电机/电源半桥模式：LINE 关断后强行插入 Dead-Time 死区全关间隔，再打开互补管 LINE_COMPL，绝对安全！", v: "<strong>✓ 切占空比黄金法则：</strong>改占空比永远写影子寄存器 <code>CC0_BUFF</code>，让硬件在周期末无缝切换，杜绝半截毛刺脉冲！" }
        ],
        shoot_through: [
          { x: 598, y: 84, t: "💥 桥臂直通!", tone: "err", w: ["w-c11-1", "w-c11-2", "w-c11-3"], m: ["❌ 死区=0!", "功率管关断有延迟", "上下 MOS 同时导通!", "💥 电源短路炸管!"], cap: "💥 功率级噩梦：以为互补反相就行、把 Dead-Time 设为 0！实际 MOSFET 关断需要几十纳秒，瞬间上下桥同时导通直通炸管！", v: "<strong>💥 硬件防炸管硬要求：</strong>互补 PWM 必须选用支持死区的 TCPWM 模式并按功率管最慢关断时间留足死区裕量，配齐 Kill 急停保护！", cls: "danger" }
        ],
        ovf16: [
          { x: 260, y: 84, t: "💥 16位卷绕!", tone: "err", w: ["w-c11-1"], m: ["⚠ 16位 Grp0", "时钟太快 10MHz!", "6.55ms 就溢出!", "💥 测出假心跳周期!"], cap: "💥 经典计数溢出坑：心跳周期 20 ms，却给 16 位计数器喂了 10 MHz 时钟——6.55 ms 就从 65535 卷绕回 0，差值彻底算歪！", v: "<strong>💥 解决二选一：</strong>① 换用 <strong>Group 2 的 32 位计数器</strong>（10 MHz 能撑 429 秒不溢出！）；② 合理加大预分频器让单周期远大于最大脉宽！", cls: "danger" }
        ]
      }
    });
    if (document.getElementById("c11-audit") && V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("c11-audit"), {
        broken: [
          { code: "TCPWM_CNT->CC0 = new_duty; /* 周期跑到一半直接硬改 CC0! */", status: "bad", tag: "❌ 输出半截毛刺脉冲!", msg: "若新值刚好越过当前 COUNTER，本周期会丢失比较事件输出整拍 100% 满占空比！必须写 CC0_BUFF！" },
          { code: "/* 用 16 位计数器 + 10 MHz 时钟去测 20 ms 心跳周期 */", status: "bad", tag: "❌ 6.55ms 溢出卷绕!", msg: "65536 / 10MHz = 6.55 ms < 20 ms！计数卷绕 3 圈测出彻底错误的周期！须换 32 位 Group 2 或分频！" },
          { code: "/* 互补半桥 PWM 设置 DEAD_TIME = 0 */", status: "bad", tag: "❌ 上下桥臂直通炸管!", msg: "功率管关断存在延迟，0 死区必然导致电源到地瞬间大电流直通！" }
        ],
        fixed: [
          { code: "TCPWM_CNT->CC0_BUFF = new_duty; /* 等周期末 TC 自动原子交换 */", status: "ok", tag: "✓ 零毛刺平滑调宽", msg: "硬件在计数器归零瞬间同步更新 CC0，波形完美无畸变！" },
          { code: "/* 心跳捕获选用 Group 2 的 32 位计数器（或预分频确保满量程 > 2×最大周期） */", status: "ok", tag: "✓ 永不溢出精准捕获", msg: "轻松覆盖毫秒到秒级心跳脉宽，单次相减即得真值！" },
          { code: "/* 按驱动芯片与 MOSFET 最慢关断时间配置充足死区 + Kill 硬件急停 */", status: "ok", tag: "✓ 功率级本质安全", msg: "硬件级防直通与过流毫秒微秒关断，即使 CPU 死机仍受保护！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
