/* c01 芯片总览与框图 · V3 双核总线矩阵与封装资源显微镜（复用 shared/v3-stage.js） */
(function () {
  "use strict";

  function init() {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};

    /* 实验 ①：双核多层 AHB 总线矩阵 & 封装剪裁显微镜 */
    const busLab = document.getElementById("c01-bus-microscope");
    if (busLab) {
      const q = id => busLab.querySelector(`#${id}`);
      const scSel = q("c01-bus-sc");
      const pkgSel = q("c01-pkg-sel");
      const btnAuto = q("c01-auto");
      const btnNext = q("c01-next");
      const btnReset = q("c01-reset");
      const cap = q("c01-svg-cap");
      const verdict = q("c01-bus-verdict");
      const orb = q("c01-orb"), orbTxt = q("c01-orb-txt");
      const mMst = q("c01-m-mst"), mSlv = q("c01-m-slv"), mPkg = q("c01-m-pkg"), mRisk = q("c01-m-risk");

      const wires = ["w-m4-bus", "w-m0-bus", "w-dma-bus", "w-bus-fls", "w-bus-ram", "w-bus-per"];
      let step = 0, timer = null;

      function stop() {
        if (timer) { clearInterval(timer); timer = null; }
        if (btnAuto) btnAuto.textContent = "▶ 自动慢放总线流";
      }
      function metric(el, v, cls) {
        if (!el) return;
        const st = el.querySelector("strong");
        if (st) st.textContent = v;
        el.className = "v3-metric" + (cls ? " " + cls : "");
      }

      const FLOWS = {
        cm4_fetch: [
          { x: 96, y: 54, t: "CM4 请求", tone: "ok", w: [], mst: "CM4F (Master 14)", slv: "待路由", cap: "第 0 步：CM4F 准备从 0x1000_0400 取下一条指令。", v: "<strong>待命：</strong>多层 AHB 总线矩阵随时待命，支持多主控并发访问不同从设备！" },
          { x: 320, y: 102, t: "AHB+SMPU", tone: "ok", w: ["w-m4-bus"], mst: "CM4F (PC=0)", slv: "总线矩阵审查", cap: "第 1 步：CM4F 请求进入多层 AHB 矩阵，SMPU 核对保护上下文 PC 权限放行！", v: "<strong>总线仲裁中：</strong>主设备号 <code>MS=14 (CM4)</code> 携带保护上下文通过矩阵。" },
          { x: 560, y: 52, t: "Flash 64b", tone: "ok", w: ["w-m4-bus", "w-bus-fls"], mst: "CM4F (160MHz)", slv: "Code Flash (4160KB)", cap: "✓ 第 2 步：命中 Code Flash 并经 8 KB 指令缓存送回 CM4F，同拍 CM0+ 仍可并发访问 SRAM！", v: "<strong>✓ 多层矩阵威力：</strong>CM4 取 Code Flash 与 CM0+ 访 SRAM 走两条独立从口，<strong>零互相堵车！</strong>" }
        ],
        dma_adc: [
          { x: 96, y: 152, t: "ADC 触发", tone: "ok", w: [], mst: "P-DMA0", slv: "SAR ADC → SRAM", cap: "第 0 步：SAR ADC 采样完毕，经触发多路器直接唤醒 P-DMA0（不打扰 CPU！）。", v: "<strong>零 CPU 干预启动：</strong>触发多路器硬连线唤醒 P-DMA0。" },
          { x: 320, y: 102, t: "DMA 搬运", tone: "ok", w: ["w-dma-bus", "w-bus-per"], mst: "P-DMA0 (硬件)", slv: "读 PERI ADC", cap: "第 1 步：P-DMA0 自动经 AHB 矩阵从外设子系统读取 12-bit ADC 采样结果。", v: "<strong>DMA 主控读外设：</strong>CM4F 仍在全速跑业务算法，完全无需进中断。" },
          { x: 560, y: 112, t: "写入 SRAM", tone: "ok", w: ["w-dma-bus", "w-bus-ram"], mst: "P-DMA0", slv: "SRAM0 缓冲区", cap: "✓ 第 2 步：P-DMA0 把采样值直接落盘 SRAM0 环形缓冲，凑满一帧再发一次中断！", v: "<strong>✓ 硬件吞吐优势：</strong>通过 P-DMA0 92 通道把高频小搬运卸载出 CPU。" }
        ],
        contention: [
          { x: 96, y: 80, t: "双核撞车!", tone: "warn", w: ["w-m4-bus", "w-m0-bus"], mst: "CM4 + CM0+ 同拍", slv: "同抢 SRAM0!", cap: "第 0 步：CM4F 与 CM0+ 在同一时钟沿同时读写同一片 SRAM0 共享区！", v: "<strong>⚠ 同一从口争抢：</strong>当两个主设备同时撞上同一片 SRAM0，多层矩阵也必须排队！" },
          { x: 320, y: 102, t: "矩阵仲裁", tone: "warn", w: ["w-m4-bus", "w-m0-bus", "w-bus-ram"], mst: "矩阵按优先级裁决", slv: "SRAM0 串行放行", cap: "第 1 步：总线矩阵裁决胜者先过、另一核插入等待周期——但这只保单次总线拍，不保逻辑原子！", v: "<strong>⚠ 专家警惕：</strong>总线仲裁只能保证不打架，<strong>不能保证“读-改-写”不被插队！</strong>跨核共享变量必须用 <code>IPC_STRUCT</code> 锁！" },
          { x: 560, y: 112, t: "需 IPC 锁!", tone: "err", w: ["w-m4-bus", "w-m0-bus", "w-bus-ram"], mst: "⚠ 数据覆盖风险", slv: "SRAM0 共享区", cap: "💥 第 2 步：若没加 IPC 硬件锁，两核交替“读-加1-写”直接丢计数！", v: "<strong>💥 架构定论：</strong>双核共享同一 512 KB SRAM 无硬隔离，必须靠 c02 的 IPC 锁与 c03 的链接脚本划分清晰边界！", cls: "danger" }
        ],
        scb5_trap: [
          { x: 320, y: 102, t: "查 64 脚", tone: "warn", w: ["w-m4-bus", "w-bus-per"], mst: "HB-1 (64-LQFP)", slv: "SCB5 外设", cap: "第 0 步：芯片内部确实有 SCB5 模块，原理图第 18/19/20 脚也印着 MISO/MOSI/CLK……", v: "<strong>新手迷局：</strong>看着 3 根 SPI 线都在，为何 HB-1 设计师只把 SCB5 当串口 UART 用？" },
          { x: 560, y: 168, t: "缺 SEL0!", tone: "err", w: ["w-bus-per"], mst: "64-LQFP 封装剪裁", slv: "HSIOM 缺片选脚", cap: "💥 第 1 步：查 D1 Table 2！64-LQFP 封装根本没把 SCB5_SEL0 引出来，缺脚做不成完整硬件 SPI！", v: "<strong>💥 四层漏斗破案：</strong>Datasheet 首页写“8 个 SCB”，64-LQFP 引出 7 个，但凑齐 4 线 SPI 的只有 <strong>SCB0 / SCB3 / SCB4</strong>！SCB5 只能退而求其次当 UART！", cls: "danger" }
        ]
      };

      function render() {
        const sc = scSel ? scSel.value : "cm4_fetch";
        const pkg = pkgSel ? pkgSel.value : "64";
        const list = FLOWS[sc] || FLOWS.cm4_fetch;
        if (step >= list.length) step = list.length - 1;
        const f = list[step];
        wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
        moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
        if (cap) cap.textContent = f.cap;
        metric(mMst, f.mst, f.tone === "err" ? "err" : "ok");
        metric(mSlv, f.slv, f.tone === "err" ? "err" : "");
        if (pkg === "64") {
          metric(mPkg, "64-LQFP (HB-1)：48 I/O · 5 CAN · 3 SPI", "warn");
          metric(mRisk, "SCB5 缺 SEL0 · 无 SMIF 外部口", "warn");
        } else {
          metric(mPkg, "176-LQFP (系列顶配)：152 I/O · 8 CAN · 8 SCB", "ok");
          metric(mRisk, "⚠ 不可直接套用于 64 脚板卡！", "err");
        }
        if (verdict) {
          verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : "");
          verdict.innerHTML = f.v;
        }
        if (f.tone === "err") pulseEl(q("b-per"), "v3-shake-now");
      }

      if (btnNext) btnNext.addEventListener("click", () => { stop(); const list = FLOWS[scSel.value]; step = (step + 1) % list.length; render(); });
      if (btnReset) btnReset.addEventListener("click", () => { stop(); step = 0; render(); });
      if (scSel) scSel.addEventListener("change", () => { stop(); step = 0; render(); });
      if (pkgSel) pkgSel.addEventListener("change", () => { render(); });
      if (btnAuto) {
        btnAuto.addEventListener("click", () => {
          if (timer) { stop(); return; }
          step = 0; render();
          btnAuto.textContent = "⏸ 暂停演示";
          timer = setInterval(() => {
            const list = FLOWS[scSel.value];
            if (step < list.length - 1) { step++; render(); } else stop();
          }, 1250);
        });
      }
      render();
    }

    /* 实验 ②：订货码逐位解码 & HB-1 资源评审审计器 */
    const pnRoot = document.getElementById("c01-pn-auditor");
    if (pnRoot && V3.mountLineAuditor) {
      V3.mountLineAuditor(pnRoot, {
        broken: [
          { code: "评审结论 1：手册首页写最多 8 路 CAN FD → 64 脚板还能随便再加 5 路 CAN！", status: "bad", tag: "❌ 套用系列上限!", msg: "致命低级错：8 路 CAN FD 是 176-LQFP 顶配数字！CYT2BL3CAS（64-LQFP）按 D1 Table 1 仅引出 5 路 CAN FD，扣掉 HB-1 已占 3 路后最多剩 2 路候选且还须查复用冲突！" },
          { code: "评审结论 2：D3 Architecture TRM 表 4-1 有 0x6000_0000 SMIF → 直接连外部 QSPI XIP！", status: "bad", tag: "❌ 跨文档幻觉!", msg: "Architecture TRM 是整个 Body Entry 家族共用手册！必须以 CYT2BL Datasheet (D1) 框图为准——CYT2BL 根本没有 SMIF 模块，外部 NOR Flash 只能经普通 SCB4 SPI 挂载！" },
          { code: "评审结论 3：看到 18/19/20 脚印着 SCB5_MISO/MOSI/CLK → 直接再挂一颗硬件 SPI 传感器！", status: "bad", tag: "❌ 缺 SEL0 残缺脚!", msg: "64-LQFP 封装并未引出 SCB5_SEL0 片选脚！查 Table 2 可知 64 脚仅 SCB0/SCB3/SCB4 具备完整 4 线 SPI 功能，SCB5 只能做 UART！" },
          { code: "评审结论 4：型号 CYT2BL3CAS 里带 'C' → 芯片出厂自带完整 HSM 固件直接就能验签！", status: "warn", tag: "⚠ 混淆硬件与固件!", msg: "D1 p10 脚注明确指出：'C' 仅代表硅片硬件支持 HSM/eSHE/RSA-2048，实际 CM0+ 跑不跑 HSM 服务取决于项目是否采购并烧录了第三方 HSM 固件！" }
        ],
        fixed: [
          { code: "合规核对 1：先按 '3' 锁定 64-LQFP 列 → 5 CAN / 7 SCB / 7 LIN / 27 ADC / 48 GPIO", status: "ok", tag: "✓ 精确到封装列", msg: "任何资源评审先做四层漏斗：系列上限 → 封装实际引出 → 完整功能脚核对 → 扣除原理图占用。" },
          { code: "合规核对 2：遵循 D1 管有无、D2 管寄存器、D3 管原理；无 SMIF 则用 SCB4 SPI 外挂 Flash", status: "ok", tag: "✓ 三册边界清晰", msg: "遇到 D3 与 D1 冲突时一律以 D1（具体器件 Datasheet）为准，彻底杜绝纸上谈兵。" },
          { code: "合规核对 3：SPI 仅在 SCB0/SCB3/SCB4 安排，多从设备通过 SCB4 多片选（SEL0/1/2）共享总线", status: "ok", tag: "✓ Table 2 对账通过", msg: "这正是课堂板 HB-1 的真实设计智慧：SCB4 用 3 个片选挂 3 颗 SPI 器件，把 SCB5 留给调试 UART！" },
          { code: "合规核对 4：查完整订货码（含温级 S=-40~105°C 与硅版本）并落实 HSM 固件归属", status: "ok", tag: "✓ 量产级闭环", msg: "核对 BOM 完整订货码 + 读 JTAG ID (0x1EA02069) + 明确 CM0+ 是否被 HSM 占用，一次过审！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
