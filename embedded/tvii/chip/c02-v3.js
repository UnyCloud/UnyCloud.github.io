/* c02 双核与核间通信 · V3 IPC 硬件原子锁与双核竞态显微镜（复用 shared/v3-stage.js） */
(function () {
  "use strict";

  function init() {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};

    const lab = document.getElementById("c02-ipc-microscope");
    if (lab) {
      const q = id => lab.querySelector(`#${id}`);
      const scSel = q("c02-sc");
      const btnAuto = q("c02-auto");
      const btnNext = q("c02-next");
      const btnReset = q("c02-reset");
      const orb = q("c02-orb"), orbTxt = q("c02-orb-txt");
      const cap = q("c02-svg-cap"), verdict = q("c02-verdict");
      const mLock = q("c02-m-lock"), mData = q("c02-m-data"), mIntr = q("c02-m-intr"), mState = q("c02-m-state");
      const wires = ["w-m4-ipc", "w-ipc-int", "w-int-m0", "w-m0-ipc", "w-int-m4"];

      let step = 0, timer = null;
      function stop() { if (timer) { clearInterval(timer); timer = null; } if (btnAuto) btnAuto.textContent = "▶ 自动慢放 IPC 往返"; }
      function metric(el, v, cls) {
        if (!el) return;
        const st = el.querySelector("strong");
        if (st) st.textContent = v;
        el.className = "v3-metric" + (cls ? " " + cls : "");
      }

      const SC = {
        normal: [
          { x: 95, y: 88, t: "待命", tone: "ok", w: [], lock: "FREE (ACQ=0)", data: "0x0000_0000", intr: "无挂起", st: "通道空闲", cap: "第 0 步：IPC_STRUCT[4] 空闲，CM4F 准备请求 CM0+ 代写一页 Work Flash。", v: "<strong>初始状态：</strong>任何核都可尝试读 <code>ACQUIRE</code> 抢锁。" },
          { x: 265, y: 88, t: "ACQUIRE=1", tone: "ok", w: ["w-m4-ipc"], lock: "LOCKED (CM4)", data: "准备写入", intr: "无挂起", st: "CM4 原子持锁", cap: "第 1 步：CM4 读一次 ACQUIRE 寄存器，硬件单拍置锁并返回 SUCCESS=1！", v: "<strong>原子抢锁成功：</strong>此刻即使 CM0+ 来抢也会读到 <code>SUCCESS=0</code>，彻底防撞车！" },
          { x: 265, y: 88, t: "DATA0+铃", tone: "ok", w: ["w-m4-ipc", "w-ipc-int"], lock: "LOCKED (CM4)", data: "0x0800_4000 (参数)", intr: "NOTIFY[4]=1", st: "按响 CM0+ 门铃", cap: "第 2 步：CM4 把共享 SRAM 参数包指针写入 DATA0，再写 NOTIFY 触发 IPC_INTR 门铃！", v: "<strong>通知对方：</strong>IPC 本身不搬大块数据，只在 <code>DATA0</code> 递一张“共享区门牌号纸条”。" },
          { x: 585, y: 88, t: "CM0+ 执行", tone: "ok", w: ["w-ipc-int", "w-int-m0"], lock: "LOCKED (处理中)", data: "0x0800_4000", intr: "CM0+ 清 NOTIFY", st: "CM0+ 擦写 Flash", cap: "第 3 步：CM0+ 响应中断、写 1 清除 NOTIFY 位，读参数执行 SROM/Flash 操作。", v: "<strong>安全核代办：</strong>写 1 清中断位（RW1C），绝不可读改写以免误清别通道！" },
          { x: 430, y: 148, t: "RELEASE!", tone: "ok", w: ["w-m0-ipc", "w-int-m4"], lock: "FREE (已解锁)", data: "0xA000_0000 (OK)", intr: "RELEASE[4]=1", st: "✓ 往返闭环完成!", cap: "✓ 第 4 步：CM0+ 写回成功码并写 RELEASE 解锁回铃，CM4 收到中断取结果！", v: "<strong>🎉 完整闭环：</strong>锁已释放、CM4 拿到返回码，下一次调用可立即复用该通道！" }
        ],
        race: [
          null,
          { x: 265, y: 88, t: "双核同抢!", tone: "warn", w: ["w-m4-ipc", "w-m0-ipc"], lock: "硬件二选一裁决", data: "待写入", intr: "无挂起", st: "CM4=1 · CM0+=0", cap: "⚡ 竞态压测：CM4 与 CM0+ 在同一纳秒同时读 ACQUIRE——硬件原子门只让 CM4 读到 1，CM0+ 读到 0！", v: "<strong>✓ 硬件锁立大功：</strong>CM0+ 读到 <code>SUCCESS=0</code> 后退避重试，绝不会出现软件标志位那种双核同时进门惨剧！", cls: "warn" },
          { x: 585, y: 88, t: "退避等待", tone: "ok", w: ["w-m4-ipc"], lock: "LOCKED (CM4 独享)", data: "安全写入中", intr: "无冲突", st: "竞态完美化解 ✓", cap: "✓ 结论：CM0+ 没有 LDREX/STREX 指令，IPC_STRUCT.ACQUIRE 是双核间唯一硬件保证的原子锁！", v: "<strong>✓ 避坑收获：</strong>千万别在双核间指望 <code>__disable_irq()</code> 或普通 <code>volatile flag</code> 当互斥锁！", stopAt: true }
        ],
        leak: [
          null, null, null,
          { x: 585, y: 88, t: "出错早退!", tone: "err", w: ["w-int-m0"], lock: "LOCKED (永久死锁!)", data: "参数无效", intr: "无 RELEASE 回铃", st: "💥 通道永久锁死!", cap: "💥 惨案现场：CM0+ 发现参数非法直接 return，忘了写 RELEASE！通道锁死直到看门狗重启！", v: "<strong>💥 量产高发死锁（90% 双核卡死真凶）：</strong>CM0+ 处理函数哪怕校验报错提前退出，也<strong>必须在统一出口写 <code>RELEASE</code></strong>！", cls: "danger", stopAt: true }
        ],
        dbg_peek: [
          null,
          { x: 265, y: 88, t: "内存窗偷看!", tone: "err", w: ["w-m4-ipc"], lock: "被偷偷上锁!", data: "0x0000_0000", intr: "无通知", st: "💥 业务永远抢不到锁!", cap: "💥 调试天坑：你在调试器脚本里“看了一眼” ACQUIRE 寄存器——读即上锁！正常业务永远返回 0！", v: "<strong>💥 读有副作用寄存器陷阱：</strong>查锁状态<strong>永远只能读 <code>LOCK_STATUS</code></strong>，严禁往监视窗口里加 <code>ACQUIRE</code>！", cls: "danger", stopAt: true }
        ],
        errata229: [
          null, null,
          { x: 265, y: 88, t: "末尾6KB!", tone: "err", w: ["w-m4-ipc"], lock: "LOCKED (CM4)", data: "0x0807_F800 ❌", intr: "NOTIFY 已发", st: "💥 Errata [229] 失败!", cap: "💥 踩中原厂勘误 [138]/[229]：参数缓冲落在了 SRAM 末尾 6 KB，SROM Flash 写入直接失败或被覆写！", v: "<strong>💥 原厂勘误铁律：</strong>所有跨核 IPC / SROM 参数结构体必须避开 SRAM 末尾 6 KB（<code>0x0807_E800–0x0807_FFFF</code>）！", cls: "danger", stopAt: true }
        ]
      };

      function getF(sc, i) { const a = SC[sc] || SC.normal; return (a[i] && a[i] !== null) ? a[i] : SC.normal[i]; }
      function maxS(sc) { const a = SC[sc] || SC.normal; for (let i = 0; i < a.length; i++) if (a[i] && a[i].stopAt) return i; return 4; }

      function render() {
        const sc = scSel ? scSel.value : "normal";
        const mx = maxS(sc);
        if (step > mx) step = mx;
        const f = getF(sc, step);
        wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
        moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
        if (cap) cap.textContent = f.cap;
        metric(mLock, f.lock, f.lock.indexOf("死锁") >= 0 || f.lock.indexOf("偷") >= 0 ? "err" : (f.lock.indexOf("FREE") >= 0 ? "ok" : "warn"));
        metric(mData, f.data, f.data.indexOf("❌") >= 0 ? "err" : "");
        metric(mIntr, f.intr, f.intr.indexOf("RELEASE") >= 0 ? "ok" : "");
        metric(mState, f.st, f.tone === "err" ? "err" : (f.st.indexOf("✓") >= 0 ? "ok" : ""));
        if (verdict) { verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : ""); verdict.innerHTML = f.v; }
        if (f.tone === "err") pulseEl(q("b-ipc"), "v3-shake-now");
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

    const audit = document.getElementById("c02-ipc-audit");
    if (audit && V3.mountLineAuditor) {
      V3.mountLineAuditor(audit, {
        broken: [
          { code: "__disable_irq(); g_shared_cnt++; __enable_irq(); /* 保护双核共享变量 */", status: "bad", tag: "❌ 锁不住隔壁核!", msg: "关中断只屏蔽当前核（CM4）的 NVIC，CM0+ 照样在隔壁总线全速并发修改 g_shared_cnt！双核共享必须用 IPC 硬件锁！" },
          { code: "if (IPC_STRUCT4->ACQUIRE & 0x80000000u) { /* 检查通道忙不忙 */ }", status: "bad", tag: "❌ 读 ACQUIRE 即上锁!", msg: "只想查锁状态却读了 ACQUIRE，如果通道原本空闲，这一眼就直接把它锁死了！查询状态必须读 LOCK_STATUS！" },
          { code: "IPC_INTR3->INTR |= (1u << 20); /* 读改写清除通道 4 通知 */", status: "bad", tag: "❌ 误清其他通道!", msg: "INTR 是写 1 清除（RW1C）！用 |= 读改写会把同时挂起的其他通道标志位一起写回 1 全部清掉，导致丢中断！" },
          { code: "if (param_invalid) return E_NOT_OK; /* 未写 RELEASE 就早退 */", status: "bad", tag: "❌ 通道永久死锁!", msg: "提前 return 没释放 IPC 锁，调用核永远等不到 RELEASE 回铃，通道锁死到重启！" }
        ],
        fixed: [
          { code: "while (!(IPC_STRUCT4->ACQUIRE & 0x80000000u)) {} /* 硬件原子锁 */", status: "ok", tag: "✓ 真·双核原子互斥", msg: "由硬件总线矩阵裁决，两核同时读只有一个能拿到 SUCCESS=1。" },
          { code: "bool busy = (IPC_STRUCT4->LOCK_STATUS & 0x80000000u) != 0u;", status: "ok", tag: "✓ 无副作用查询", msg: "读 LOCK_STATUS 纯只读、绝不改锁态，安全用于调试与状态监测。" },
          { code: "IPC_INTR3->INTR = (1u << 20); /* 纯写 1 清除单 bit */", status: "ok", tag: "✓ 合规 RW1C 清除", msg: "只向目标位写 1、其余位写 0，丝毫不影响隔壁通道的并发事件！" },
          { code: "IPC_STRUCT4->DATA0 = rc; IPC_STRUCT4->RELEASE = (1u << 4); /* 统一出口 */", status: "ok", tag: "✓ 永不死锁闭环", msg: "无论成功还是报错都在统一出口写回状态码并释放锁，杜绝死锁！" }
        ]
      }, "broken", 0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
