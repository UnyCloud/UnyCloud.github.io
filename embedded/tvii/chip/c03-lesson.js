/* c03 内存和地址空间 · 芯片显微镜级五大交互动画引擎（向后完全兼容 memorySnapshot 导出） */
function memorySnapshot(scenario, phase, writes = 0) {
  const flash = 7;
  const copied = phase >= 1 && scenario !== "no-copy";
  const counter = copied ? (scenario === "wrong-source" ? 9 : flash) + writes : null;
  const overlapDirty = scenario === "overlap" && phase === 1;
  const errors = phase >= 2 ? 0 : (overlapDirty ? "被越界踩脏!" : null);
  return {
    flash,
    counter,
    errors,
    overlapDirty,
    writable: phase === 3 && copied
  };
}

if (typeof module === "object" && module.exports) module.exports = memorySnapshot;

if (typeof document !== "undefined") {
  /* =====================================================================
   * 实验室 1：让 SRAM 里的变量变成 7（芯片内部总线显微镜 + 飞行粒子 + ALU 3拍周期）
   * ===================================================================== */
  const lab = document.getElementById("c03-memory-lab");
  if (lab) {
    const find = id => lab.querySelector(`#${id}`);
    const scenario = find("mem-scenario");
    const increment = find("mem-increment");
    const next = find("mem-step");
    const autoBtn = find("mem-auto");
    const labels = [
      "阶段 0 / 3 · 等待启动（仅 Flash 有原稿）",
      "阶段 1 / 3 · 搬运 .data 初值（Flash → CPU → SRAM）",
      "阶段 2 / 3 · 清零 .bss 区间（SRAM 刷 0）",
      "阶段 3 / 3 · 到达模拟 C 入口 main()"
    ];
    let phase = 0;
    let writes = 0;
    let autoTimer = null;
    let beatTimers = [];

    function clearBeats() {
      beatTimers.forEach(t => clearTimeout(t));
      beatTimers = [];
    }

    function toLeBytes(num) {
      if (typeof num !== "number") return ["??", "??", "??", "??"];
      const v = num >>> 0;
      return [
        (v & 0xff).toString(16).toUpperCase().padStart(2, "0"),
        ((v >>> 8) & 0xff).toString(16).toUpperCase().padStart(2, "0"),
        ((v >>> 16) & 0xff).toString(16).toUpperCase().padStart(2, "0"),
        ((v >>> 24) & 0xff).toString(16).toUpperCase().padStart(2, "0")
      ];
    }

    function renderBytes(elId, val, mode) {
      const box = find(elId);
      if (!box) return;
      const arr = typeof val === "number" ? toLeBytes(val) : (val === "BAD" ? ["AA", "BB", "CC", "DD"] : ["??", "??", "??", "??"]);
      box.innerHTML = arr.map((b, i) => {
        const cls = mode === "bad" ? "bad" : (mode === "dim" ? "dim" : (i === 0 && mode === "changed" ? "changed" : ""));
        return `<span class="byte-cell ${cls}" title="字节偏移 +${i}">${b}</span>`;
      }).join("");
    }

    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
      if (autoBtn) autoBtn.textContent = "▶ 自动慢放";
    }

    function setWire(id, active, rev = false) {
      const el = find(id);
      if (!el) return;
      el.classList.toggle("idle", !active);
      el.classList.toggle("rev", !!rev);
    }

    const SVG_NS = "http://www.w3.org/2000/svg";
    function svgNode(tag, attrs) {
      const el = document.createElementNS(SVG_NS, tag);
      Object.keys(attrs || {}).forEach(k => el.setAttribute(k, String(attrs[k])));
      return el;
    }

    let c03TrackMeta = null;
    function ensureBusTrack(pkt) {
      if (c03TrackMeta) return c03TrackMeta;
      const svg = pkt.closest("svg");
      if (!svg) return null;
      const boxes = [];
      let minContentY = Infinity;
      svg.querySelectorAll("rect").forEach(r => {
        if (pkt.contains(r) || r.closest(".c03-orb, .c03-focus-layer")) return;
        const cls = r.getAttribute("class") || "";
        const id = r.getAttribute("id") || "";
        if (cls.indexOf("wipe") >= 0 || id.indexOf("wipe") >= 0) return;
        const rx = parseFloat(r.getAttribute("x")) || 0;
        const ry = parseFloat(r.getAttribute("y")) || 0;
        const rw = parseFloat(r.getAttribute("width")) || 0;
        const rh = parseFloat(r.getAttribute("height")) || 0;
        const rad = parseFloat(r.getAttribute("rx")) || 8;
        if (rw <= 0 || rh <= 0 || rw >= 640) return;
        if (ry < minContentY) minContentY = ry;
        if (rw >= 48 && rh >= 22) {
          boxes.push({ x: rx, y: ry, w: rw, h: rh, rx: rad, cx: rx + rw / 2, cy: ry + rh / 2, area: rw * rh });
        }
      });
      if (!Number.isFinite(minContentY)) minContentY = 8;
      const railY = minContentY - 24;

      const rail = svgNode("line", { class: "c03-orb-rail", x1: 18, y1: railY, x2: 662, y2: railY });
      const focusLayer = svgNode("g", { class: "c03-focus-layer", "pointer-events": "none" });
      pkt.parentNode.insertBefore(rail, pkt);
      pkt.parentNode.insertBefore(focusLayer, pkt);

      let caret = pkt.querySelector(".c03-orb-caret");
      if (!caret) {
        caret = svgNode("polygon", { class: "c03-orb-caret", points: "-5,12 5,12 0,17" });
        pkt.insertBefore(caret, pkt.firstChild);
      }
      pkt.removeAttribute("transform");
      c03TrackMeta = { svg, railY, boxes, focusLayer, caret };
      return c03TrackMeta;
    }

    function moveOrb(x, y, text, color, show = true) {
      const pkt = find("bus-pkt");
      const txt = find("bus-pkt-txt");
      if (!pkt || !txt) return;
      const toneKey = color === "err" ? "err" : (color === "warn" ? "warn" : "ok");
      pkt.style.opacity = show ? "1" : "0";
      txt.textContent = text;
      txt.setAttribute("y", "4");

      const palette = toneKey === "err"
        ? { fill: "#6B1D28", stroke: "#FF8585" }
        : (toneKey === "warn"
          ? { fill: "#614217", stroke: "#F2C18B" }
          : { fill: "#156B70", stroke: "#8FE3C5" });

      const rect = pkt.querySelector("rect");
      if (rect) {
        rect.setAttribute("fill", palette.fill);
        rect.setAttribute("stroke", palette.stroke);
      }

      const meta = ensureBusTrack(pkt);
      if (!meta) {
        pkt.style.transform = `translate(${x}px, ${y}px)`;
        return;
      }

      meta.focusLayer.innerHTML = "";
      let targetBox = null;
      if (show) {
        const hits = meta.boxes.filter(b => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2);
        if (hits.length) {
          hits.sort((a, b) => a.area - b.area);
          targetBox = hits[0];
        }
        if (targetBox) {
          meta.focusLayer.appendChild(svgNode("rect", {
            class: `c03-focus-ring is-${toneKey}`,
            x: targetBox.x - 2.5,
            y: targetBox.y - 2.5,
            width: targetBox.w + 5,
            height: targetBox.h + 5,
            rx: (targetBox.rx || 7) + 2,
            fill: "none"
          }));
        }
      }

      let textW = 0;
      try { textW = txt.getComputedTextLength(); } catch (e) { textW = 0; }
      if (!textW || !Number.isFinite(textW)) {
        const s = String(text || "");
        for (let i = 0; i < s.length; i++) textW += s.charCodeAt(i) > 255 ? 11.2 : 6.6;
      }
      const pillW = Math.max(92, Math.min(240, Math.ceil(textW + 24)));
      const halfW = pillW / 2;
      if (rect) {
        rect.setAttribute("x", String(-halfW));
        rect.setAttribute("y", "-12");
        rect.setAttribute("width", String(pillW));
        rect.setAttribute("height", "24");
        rect.setAttribute("rx", "12");
      }

      const targetX = targetBox ? targetBox.cx : x;
      const clampedX = Math.max(halfW + 10, Math.min(680 - halfW - 10, targetX));
      if (meta.caret) {
        const caretDx = Math.max(-halfW + 14, Math.min(halfW - 14, targetX - clampedX));
        meta.caret.setAttribute("points", `${caretDx - 5},12 ${caretDx + 5},12 ${caretDx},17`);
        meta.caret.setAttribute("fill", palette.stroke);
      }
      if (!pkt._c03Placed) {
        pkt._c03Placed = true;
        pkt.style.transition = "none";
        pkt.style.transform = `translate(${clampedX}px, ${meta.railY}px)`;
        void pkt.getBoundingClientRect();
        pkt.style.transition = "";
      } else {
        pkt.style.transform = `translate(${clampedX}px, ${meta.railY}px)`;
      }
    }

    function pulseEl(el, cls) {
      if (!el) return;
      el.classList.remove(cls);
      void el.getBoundingClientRect();
      el.classList.add(cls);
    }

    function renderBus(state, triggerAlu = false) {
      clearBeats();
      const cpuOp = find("svg-cpu-op");
      const caption = find("bus-caption");
      const cntVal = find("svg-cnt-val");
      const cntHex = find("svg-cnt-hex");
      const errVal = find("svg-err-val");
      const errHex = find("svg-err-hex");
      const cntRect = find("svg-cnt-rect");
      const errRect = find("svg-err-rect");
      const wipe = find("svg-err-wipe");

      ["wire-flash-cpu", "wire-flash-wrong", "wire-cpu-cnt", "wire-cnt-cpu", "wire-cpu-err", "wire-overlap"]
        .forEach(w => setWire(w, false));
      if (wipe) wipe.classList.remove("run");

      if (cntVal && cntHex) {
        cntVal.textContent = state.counter ?? "未准备";
        cntVal.setAttribute("fill", state.counter === null ? "#7D96AE" : (scenario.value === "wrong-source" ? "#F2C18B" : "#8FE3C5"));
        cntHex.textContent = state.counter === null ? "?? ?? ?? ??" : toLeBytes(state.counter).join(" ");
      }
      if (errVal && errHex) {
        errVal.textContent = state.overlapDirty ? "被踩脏!" : (state.errors ?? "未准备");
        errVal.setAttribute("fill", state.overlapDirty ? "#FF9F9F" : (state.errors === 0 ? "#8FE3C5" : "#7D96AE"));
        errHex.textContent = state.overlapDirty ? "AA BB CC DD" : (state.errors === 0 ? "00 00 00 00" : "?? ?? ?? ??");
      }
      if (cntRect) cntRect.setAttribute("stroke", state.counter === null && phase >= 1 ? "#FF8585" : (phase >= 1 ? "#3DDBD9" : "#5B86AE"));
      if (errRect) errRect.setAttribute("stroke", state.overlapDirty ? "#FF8585" : (phase >= 2 ? "#3DDBD9" : "#5B86AE"));

      if (phase === 0) {
        if (cpuOp) cpuOp.textContent = "Reset_Handler 待命...";
        moveOrb(105, 129, "07 00", "ok", false);
        if (caption) caption.textContent = "总线待命：Flash 0x01000400 存着原稿 07 00 00 00，SRAM 尚未初始化。";
        return;
      }

      if (phase === 1) {
        if (scenario.value === "no-copy") {
          if (cpuOp) cpuOp.textContent = "⚠ 跳过 .data CopyTable！";
          moveOrb(340, 34, "已跳过!", "err", true);
          pulseEl(find("svg-sram-cnt"), "c03-shake-now");
          if (caption) caption.textContent = "⚠ 漏复制：启动代码跳过 .data 复制表，没有任何字节被送到 counter！";
        } else if (scenario.value === "wrong-source") {
          if (cpuOp) cpuOp.textContent = "LDR r0,[0x01000404] → STR counter";
          setWire("wire-flash-wrong", true);
          setWire("wire-cpu-cnt", true);
          moveOrb(110, 164, "09 00 00 00", "warn", true);
          beatTimers.push(setTimeout(() => moveOrb(340, 34, "错源 09", "warn", true), 320));
          beatTimers.push(setTimeout(() => moveOrb(360, 146, "写入 9", "warn", true), 680));
          if (caption) caption.textContent = "⚠ 错源搬运：光束从 0x01000404 误取了 09 00 00 00 写进 counter（原稿 7 未坏）！";
        } else if (scenario.value === "overlap") {
          if (cpuOp) cpuOp.textContent = "memcpy(counter, LMA, 0x20) 越界!";
          setWire("wire-flash-cpu", true);
          setWire("wire-cpu-cnt", true);
          setWire("wire-overlap", true);
          moveOrb(110, 129, "0x20 B!", "warn", true);
          beatTimers.push(setTimeout(() => moveOrb(360, 146, "写满 counter", "warn", true), 340));
          beatTimers.push(setTimeout(() => {
            moveOrb(565, 146, "💥 踩脏 .bss!", "err", true);
            pulseEl(find("svg-sram-err"), "c03-shake-now");
          }, 700));
          if (caption) caption.textContent = "⚠ 复制长度写大（0x20）：写满 counter 后红色越界冲击波直接踩碎了隔壁 errors！";
        } else {
          if (cpuOp) cpuOp.textContent = "CopyTable: Flash[0x01000400] → SRAM";
          setWire("wire-flash-cpu", true);
          setWire("wire-cpu-cnt", true);
          moveOrb(110, 129, "07 00 00 00", "ok", true);
          beatTimers.push(setTimeout(() => moveOrb(340, 34, "ALU 搬运 7", "ok", true), 320));
          beatTimers.push(setTimeout(() => moveOrb(360, 146, "落位 = 7", "ok", true), 680));
          if (caption) caption.textContent = "✓ 正在搬运：字节粒子 07 00 00 00 从 Flash 原稿飞经 CPU 精准落进 SRAM counter！";
        }
        return;
      }

      if (phase === 2) {
        if (cpuOp) cpuOp.textContent = "ClearTable: memset(.bss, 0, 0x20)";
        setWire("wire-cpu-err", true);
        moveOrb(340, 34, "清零 0x00", "ok", true);
        beatTimers.push(setTimeout(() => {
          moveOrb(575, 146, "00 00 00 00", "ok", true);
          if (wipe) { wipe.classList.remove("run"); void wipe.getBoundingClientRect(); wipe.classList.add("run"); }
        }, 340));
        if (caption) caption.textContent = scenario.value === "overlap"
          ? "⚠ 危险掩盖：清零光幕把刚才被踩脏的 errors 刷回了 0，表面正常但越界暗雷仍在！"
          : "✓ 正在清零：清零光幕扫过 .bss 区间，把 errors 4 字节全部刷成 00 00 00 00！";
        return;
      }

      // phase === 3
      if (triggerAlu && state.counter !== null) {
        const oldVal = state.counter - 1;
        if (cpuOp) cpuOp.textContent = `① LDR r0, [counter] (读 ${oldVal})`;
        setWire("wire-cnt-cpu", true);
        moveOrb(350, 146, `读出 ${oldVal}`, "ok", true);
        beatTimers.push(setTimeout(() => {
          if (cpuOp) cpuOp.textContent = `② ALU: ${oldVal} + 1 = ${state.counter}`;
          moveOrb(340, 34, `${oldVal} + 1 = ${state.counter}`, "ok", true);
          pulseEl(find("svg-cpu-box"), "c03-pop-now");
        }, 360));
        beatTimers.push(setTimeout(() => {
          setWire("wire-cnt-cpu", false);
          setWire("wire-cpu-cnt", true);
          if (cpuOp) cpuOp.textContent = `③ STR r0, [counter] (写回 ${state.counter})`;
          moveOrb(360, 146, `写回 ${state.counter}`, "ok", true);
        }, 760));
        if (caption) caption.textContent = `✓ ALU 3 拍读写周期：从 SRAM 读出 ${oldVal} → ALU 加一变 ${state.counter} → 写回 SRAM！左侧 Flash 原稿 7 纹丝不动！`;
      } else {
        if (cpuOp) cpuOp.textContent = state.counter === null ? "❌ main() 读到未定义 counter!" : "✓ 已进入 main()，可点「运行变量 +1」";
        moveOrb(340, 34, state.counter === null ? "未准备!" : "main() 就绪", state.counter === null ? "err" : "ok", true);
        if (caption) caption.textContent = state.counter === null
          ? "❌ 进入 main() 时 counter 仍是未定义随机值，继续读取会引发逻辑错或 ECC 异常！"
          : "✓ 已安全抵达 main()！点「运行变量 +1」亲眼看 3 拍 ALU 读写周期动画。";
      }
    }

    function render(triggerAlu = false) {
      const state = memorySnapshot(scenario.value, phase, writes);
      find("mem-stage").textContent = labels[phase];
      find("mem-flash").textContent = state.flash;
      find("mem-counter").textContent = state.counter ?? "未准备";
      find("mem-errors").textContent = state.errors ?? "未准备";

      const slotFlash = find("slot-flash");
      const slotCounter = find("slot-counter");
      const slotErrors = find("slot-errors");
      [slotFlash, slotCounter, slotErrors].forEach(el => {
        if (el) el.classList.remove("slot-active", "slot-err", "slot-warn");
      });

      if (phase === 1) {
        if (scenario.value === "no-copy") slotCounter?.classList.add("slot-err");
        else if (scenario.value === "wrong-source") slotCounter?.classList.add("slot-warn");
        else if (scenario.value === "overlap") {
          slotCounter?.classList.add("slot-warn");
          slotErrors?.classList.add("slot-err");
        } else slotCounter?.classList.add("slot-active");
      } else if (phase === 2) {
        slotErrors?.classList.add(scenario.value === "overlap" ? "slot-warn" : "slot-active");
      } else if (phase === 3) {
        if (state.counter === null) slotCounter?.classList.add("slot-err");
        else if (writes > 0) slotCounter?.classList.add("slot-active");
        else if (scenario.value === "wrong-source" || scenario.value === "overlap") slotCounter?.classList.add("slot-warn");
      }

      renderBytes("bytes-flash", state.flash, "normal");
      renderBytes("bytes-counter", state.counter, state.counter === null ? "dim" : (writes > 0 ? "changed" : (scenario.value === "wrong-source" ? "bad" : "normal")));
      renderBytes("bytes-errors", state.overlapDirty ? "BAD" : state.errors, state.overlapDirty ? "bad" : (state.errors === null ? "dim" : "normal"));

      find("mem-status").textContent = !phase ? "还没有观察结果；点「▶ 自动慢放」看全过程动画。" :
        state.counter === null ? "本次漏复制；不要读取尚未准备的 counter。" :
        scenario.value === "wrong-source" ? "复制的是后一字 0x01000404 的 9，Flash 原稿 7 未坏。" :
        scenario.value === "overlap" && phase === 1 ? "复制长度误填 0x20，越界 16 字节踩进了 errors！" :
        scenario.value === "overlap" && phase >= 2 ? "清零掩盖了越界痕迹，但复制表长度本身仍是严重 Bug！" :
        phase < 3 ? "继续查看下一个阶段。" :
        writes > 0 ? "修改的是 SRAM 工作副本，Flash 原稿始终不变。" :
        "现在点「运行变量 +1」看 ALU 读写动画。";

      increment.setAttribute("aria-disabled", String(!state.writable));
      next.setAttribute("aria-disabled", String(phase === 3));
      renderBus(state, triggerAlu);
    }

    function reset() {
      stopAuto();
      phase = 0;
      writes = 0;
      render(false);
    }

    scenario.addEventListener("change", reset);
    find("mem-reset").addEventListener("click", reset);
    find("mem-run").addEventListener("click", () => {
      stopAuto();
      phase = 3;
      writes = 0;
      render(false);
    });
    next.addEventListener("click", () => {
      stopAuto();
      if (phase < 3) {
        phase += 1;
        render(false);
      }
    });
    increment.addEventListener("click", () => {
      stopAuto();
      if (memorySnapshot(scenario.value, phase, writes).writable) {
        writes += 1;
        render(true);
      }
    });
    if (autoBtn) {
      autoBtn.addEventListener("click", () => {
        if (autoTimer) { stopAuto(); return; }
        phase = 0;
        writes = 0;
        render(false);
        autoBtn.textContent = "⏸ 暂停演示";
        autoTimer = setInterval(() => {
          if (phase < 3) {
            phase += 1;
            render(false);
          } else if (writes < 2 && memorySnapshot(scenario.value, phase, writes).writable) {
            writes += 1;
            render(true);
          } else {
            stopAuto();
          }
        }, 1450);
      });
    }
    reset();
    lab.hidden = false;
  }

  /* =====================================================================
   * 实验室 2：CYT2BL 32 位地址探针 + 双 Bank 交叉开关 SVG 活剧场 + RWW 演示
   * ===================================================================== */
  const addrLab = document.getElementById("c03-addr-lab");
  if (addrLab) {
    const input = addrLab.querySelector("#addr-input");
    const checkBtn = addrLab.querySelector("#addr-check");
    const verdict = addrLab.querySelector("#addr-verdict");
    const segs = Array.from(addrLab.querySelectorAll(".c03-seg"));
    const chips = Array.from(addrLab.querySelectorAll(".c03-chip[data-addr]"));
    const bankBtns = Array.from(addrLab.querySelectorAll("[data-bank-mode]"));
    const rwwBtn = addrLab.querySelector("#bank-rww-btn");
    const win0 = addrLab.querySelector("#bank-win-0");
    const win1 = addrLab.querySelector("#bank-win-1");
    const bankNote = addrLab.querySelector("#bank-mode-note");
    const wire0 = addrLab.querySelector("#bk-wire-0");
    const wire1 = addrLab.querySelector("#bk-wire-1");
    const muxTxt = addrLab.querySelector("#bk-mux-txt");
    const top1Sub = addrLab.querySelector("#bk-top1-sub");
    const phys0S = addrLab.querySelector("#bk-phys0-s");
    const phys1S = addrLab.querySelector("#bk-phys1-s");
    let bankMode = "dualA";
    let rwwTimer = null;

    function stopRww() {
      if (rwwTimer) { clearInterval(rwwTimer); rwwTimer = null; }
      if (rwwBtn) rwwBtn.textContent = "▶ 模拟后台 OTA 边读边写 (RWW)";
      if (wire1) wire1.classList.remove("fast");
    }

    function updateBankVisual(mode) {
      stopRww();
      bankMode = mode;
      bankBtns.forEach(b => b.classList.toggle("active", b.getAttribute("data-bank-mode") === mode));
      if (!win0 || !win1 || !bankNote) return;

      win0.classList.remove("half-b", "single", "swap-pop");
      win1.classList.remove("half-b", "single", "swap-pop");
      void win0.offsetWidth;

      if (mode === "single") {
        win0.classList.add("single", "swap-pop");
        win1.classList.add("single");
        win0.innerHTML = "<strong>物理整片 Code Flash（4160 KB 连续）</strong><br><small>126×32 KB 大扇区 + 16×8 KB 小扇区，占用 0x1000_0000 ~ 0x1040_FFFF</small>";
        win1.innerHTML = "<strong>单 Bank 模式下 0x1200_0000 窗口未启用</strong><br><small>全部容量已连续铺在 0x1000_0000 窗口，不能做 A/B 无缝回滚切换</small>";
        bankNote.textContent = "单 Bank 模式：容量仍是 4160 KB（不是变小，而是合二为一连续排布）。";
        if (wire0 && wire1) {
          wire0.setAttribute("d", "M 162 56 C 162 96, 162 96, 162 132");
          wire0.classList.remove("idle");
          wire1.setAttribute("d", "M 518 56 C 518 96, 518 96, 518 132");
          wire1.classList.add("idle");
        }
        if (muxTxt) muxTxt.textContent = "单 Bank 直通（窗 1 关闭）";
        if (top1Sub) top1Sub.textContent = "单 Bank 模式下已关闭";
        if (phys0S) phys0S.textContent = "合并为 4160 KB 连续运行区";
        if (phys1S) phys1S.textContent = "合并在 0x1000_0000 后半段";
      } else if (mode === "dualA") {
        win0.classList.add("swap-pop");
        win1.classList.add("half-b", "swap-pop");
        win0.innerHTML = "<strong>物理半区 0（2080 KB · 当前运行 v1.0 固件）</strong><br><small>63×32 KB + 8×8 KB · CPU 从 0x1000_0000 取指执行</small>";
        win1.innerHTML = "<strong>物理半区 1（2080 KB · 后台 OTA 待刷区）</strong><br><small>刷写地址 = 新镜像链接地址 + 0x0200_0000（支持 RWW 并行）</small>";
        bankNote.textContent = "双 Bank · 映射 A：逻辑 0x1000_0000 直连物理半区 0；逻辑 0x1200_0000 直连物理半区 1。";
        if (wire0 && wire1) {
          wire0.setAttribute("d", "M 162 56 C 162 96, 162 96, 162 132");
          wire0.classList.remove("idle");
          wire1.setAttribute("d", "M 518 56 C 518 96, 518 96, 518 132");
          wire1.classList.remove("idle");
        }
        if (muxTxt) muxTxt.textContent = "映射 A · 平行直连";
        if (top1Sub) top1Sub.textContent = "后台刷写目标 → 物理半区 1";
        if (phys0S) phys0S.textContent = "▶ 当前正在执行 (0x1000_0000)";
        if (phys1S) phys1S.textContent = "后台待刷写 (0x1200_0000)";
      } else {
        win0.classList.add("half-b", "swap-pop");
        win1.classList.add("swap-pop");
        win0.innerHTML = "<strong>物理半区 1（2080 KB · 刚刷好的 v2.0 新镜像原地起跑！）</strong><br><small>物理数据一字节没搬！硬件开关把半区 1 交叉映到了 0x1000_0000</small>";
        win1.innerHTML = "<strong>物理半区 0（2080 KB · 退居二线的 v1.0 旧镜像灾备）</strong><br><small>随时可回滚，下次 OTA 时再擦写这里</small>";
        bankNote.textContent = "双 Bank · 映射 B：切 Bank 复位后两条光路交叉对调！物理半区原地不动，总容量依然 4160 KB。";
        if (wire0 && wire1) {
          wire0.setAttribute("d", "M 162 56 C 162 104, 518 86, 518 132");
          wire0.classList.remove("idle");
          wire1.setAttribute("d", "M 518 56 C 518 104, 162 86, 162 132");
          wire1.classList.remove("idle");
        }
        if (muxTxt) muxTxt.textContent = "映射 B · X 形交叉互换!";
        if (top1Sub) top1Sub.textContent = "旧版灾备 → 物理半区 0";
        if (phys0S) phys0S.textContent = "退居灾备 (0x1200_0000)";
        if (phys1S) phys1S.textContent = "▶ v2.0 新镜像正在执行 (0x1000_0000)!";
      }
      inspectAddress(input.value);
    }

    if (rwwBtn) {
      rwwBtn.addEventListener("click", () => {
        if (rwwTimer) { stopRww(); return; }
        if (bankMode === "single") updateBankVisual("dualA");
        let pct = 0;
        rwwBtn.textContent = "⏸ 停止 OTA 刷写演示";
        if (wire1) wire1.classList.add("fast");
        rwwTimer = setInterval(() => {
          pct += 25;
          if (pct <= 100) {
            if (top1Sub) top1Sub.textContent = `⚡ RWW 后台写入中 ${pct}%（CPU 照常跑不卡顿！）`;
            bankNote.textContent = `RWW 并行演示：CPU 从逻辑窗 0 正常取指运行，同时后台经 0x1200_0000 刷写新固件：${pct}%`;
          } else {
            stopRww();
            if (top1Sub) top1Sub.textContent = "✓ 刷写+验签完成！请点「映射 B」切 Bank！";
            bankNote.textContent = "✓ 后台写入 100% 且 HSM 验签通过！现在点上方「双 Bank · 映射 B」看硬件交叉开关瞬间切过去！";
          }
        }, 700);
      });
    }

    function classify(raw) {
      const cleaned = raw.trim().replace(/_/g, "");
      if (!/^(0x)?[0-9a-fA-F]{1,8}$/.test(cleaned)) {
        return { seg: null, level: "danger", title: "地址格式不对", plain: "请输入合法的 32 位十六进制地址，例如 0x10000000 或 0x08000800。", hw: "—", access: "—", pitfall: "不要漏掉十六进制字符，也不要超过 8 位。" };
      }
      const a = parseInt(cleaned, 16) >>> 0;
      const hex = "0x" + a.toString(16).toUpperCase().padStart(8, "0");

      if (a <= 0x00007fff) {
        return { seg: "rom", level: "ok", title: `${hex} · 片内 ROM（32 KB 原厂固化引导区）`, plain: "出厂刻死在硅片里的只读程序，上电第一棒（ROM Boot）就跑在这里。", hw: "Boot ROM (0x0000_0000–0x0000_7FFF)", access: "只读执行（写操作无效/报错）", pitfall: "ROM 跑完不代表进入用户代码，后面还有 Flash Boot 和 CM0+ 启动代码！" };
      }
      if (a >= 0x08000000 && a <= 0x080007ff) {
        return { seg: "sram-rsv", level: "danger", title: `${hex} · ❌ SRAM 前 2 KB 原厂保留禁区！`, plain: "这是 CYT2BL 芯片原厂自留的 2 KB 内存（Datasheet 图 2 明确标注保留），绝不能把你自己的栈或变量放进去！", hw: "SRAM0 开头保留区 (0x0800_0000–0x0800_07FF)", access: "用户软件禁止分配", pitfall: "新手最常把链接脚本 SRAM 起点写成 0x08000000，正确用户起点至少应从 0x08000800 开始。" };
      }
      if (a >= 0x08000800 && a <= 0x0807e7ff) {
        const in32k = a <= 0x08007fff;
        return { seg: "sram", level: "ok", title: `${hex} · ✓ 片内可用 SRAM${in32k ? "（首 32 KB 供电要求区）" : (a >= 0x08040000 ? "（SRAM1 整体保持区）" : "（SRAM0 按 32 KB 保持区）")}`, plain: in32k ? "可用区，但 Datasheet 规定 SRAM0 首 32 KB 在指定电源模式下必须维持上电/保持。" : "常规可用片内 SRAM，供 CM0+ / CM4 放 .data、.bss、堆栈和共享缓冲。", hw: "SRAM0 / SRAM1（512 KB 总计，带 32+7 位 ECC）", access: "可读写 / 可执行（冷上电读前必须先 32 位写清 ECC）", pitfall: "冷上电未初始化直接 8 位写或读栈会瞬间触发 2-bit ECC HardFault！" };
      }
      if (a >= 0x0807e800 && a <= 0x0807ffff) {
        return { seg: "sram-tail", level: "warn", title: `${hex} · ⚠ SRAM 末尾 6 KB 勘误避让区（Errata [138]/[229]）`, plain: "物理上属于 SRAM 末尾，但 Infineon 官方勘误指出：ROM Boot 会清零末尾 2 KB，Flash Boot 覆写前 4 KB，且 SROM 系统调用缓冲落到末尾边界会导致 Flash 写入失败！", hw: "SRAM 末尾 6 KB (0x0807_E800–0x0807_FFFF)", access: "强烈建议在链接脚本中整体避开", pitfall: "不要把热复位保留变量或 SROM/IPC 参数缓冲放在这里，否则重启必被清或写 Flash 报错！" };
      }
      if (a >= 0x10000000 && a <= 0x1040ffff) {
        const inDual = a <= 0x10207fff;
        if (bankMode !== "single" && !inDual) {
          return { seg: "cflash0", level: "danger", title: `${hex} · ❌ 双 Bank 模式下超出第一窗口（2080 KB 上限 0x1020_7FFF）！`, plain: "单 Bank 时这个地址合法，但切到双 Bank 后第一窗口只剩一半（2080 KB），这里成了越界空洞！", hw: "Code Flash 超窗地址", access: "双 Bank 下不可访问（触发 BusFault）", pitfall: "双 Bank 只是把 4160 KB 拆成两半，切记核对链接脚本 LENGTH ≤ 0x00208000！" };
        }
        const phys = bankMode === "single" ? "完整 4160 KB Code Flash" : (bankMode === "dualA" ? "物理半区 0 (2080 KB)" : "物理半区 1 (2080 KB)");
        return { seg: "cflash0", level: "ok", title: `${hex} · ✓ Code Flash 逻辑运行窗（→ ${phys}）`, plain: "CPU 默认就地取指（XIP）与存放 .data 初值原稿的地方，断电不丢，带 64+8 位 ECC。", hw: `Code Flash 0x1000_0000 窗口 → ${phys}`, access: "直接只读/执行；擦写必须走 CM0+ SROM API", pitfall: "绝对不要试图用普通指针直接写 Code Flash 地址，也不要一边擦写一边读同一物理 Bank（RWW 冲突）！" };
      }
      if (a >= 0x12000000 && a <= 0x12207fff) {
        if (bankMode === "single") {
          return { seg: "cflash1", level: "danger", title: `${hex} · ❌ 单 Bank 模式下第二窗口未激活！`, plain: "当前处于单 Bank 模式，0x1200_0000 这扇窗户是关着的，访问会报总线错误。", hw: "Code Flash 第二逻辑窗（当前关闭）", access: "单 Bank 下非法", pitfall: "点下面切换到「双 Bank 映射 A / B」再观察这扇窗如何打开！" };
        }
        const phys = bankMode === "dualA" ? "物理半区 1 (2080 KB)" : "物理半区 0 (2080 KB)";
        return { seg: "cflash1", level: "ok", title: `${hex} · ✓ Code Flash 非活动/待刷窗（→ ${phys}）`, plain: "OTA 后台升级时，把按 0x10xx 链接的新镜像加上 +0x0200_0000 偏移写进这里，与当前运行的 0x1000_0000 窗口实现硬件 RWW 互不干扰！", hw: `Code Flash 0x1200_0000 窗口 → ${phys}`, access: "经 SROM API 擦写；读校验前须写 FLASHC_FLASH_CMD.INV=1 清缓存", pitfall: "切 Bank 复位后，这片物理半区就会被映射回 0x1000_0000！" };
      }
      if (a >= 0x14000000 && a <= 0x1401ffff) {
        return { seg: "wflash", level: "ok", title: `${hex} · ✓ Work Flash（128 KB 仿真 EEPROM 专用区）`, plain: "专为高频擦写小数据打造（48×2 KB 大扇区 + 256×128 B 小扇区），是 AUTOSAR Fee / NvM 的标准落脚点。", hw: "Work Flash (0x1400_0000–0x1401_FFFF，32+7 位 ECC)", access: "空白检查 + SROM 写入；严禁读已擦除空单元！", pitfall: "CYT2BL 的 Work Flash 只有 128 KB（止于 0x1401_FFFF），很多通用脚本误写 256 KB 导致越界；且读擦除态可能触发 ECC 错误！" };
      }
      if (a >= 0x17000000 && a <= 0x17007fff) {
        return { seg: "sflash", level: "warn", title: `${hex} · ⚠ Supervisory Flash (SFlash · 存放 TOC2 与安全配置)`, plain: "存放芯片引导目录 TOC2（0x1700_7C00）等关键系统配置，相当于芯片的“户口本”。", hw: "SFlash (32 KB)", access: "受保护只读；严禁随意修改", pitfall: "手滑改坏 TOC2 可能导致芯片再也无法连接调试器，必须走原厂授权流程！" };
      }
      if (a >= 0x40000000 && a <= 0x4fffffff) {
        return { seg: "peri", level: "warn", title: `${hex} · 外设寄存器窗口（MMIO 物理开关面板）`, plain: "这里不是普通内存，每个地址都是外设硬件的开关或状态灯（如 0x4024_0000 是 FLASHC 控制器）。", hw: "外设总线寄存器 (PERI / CPUSS / GPIO / SCB / CAN)", access: "受时钟门控与 PPU 保护，读操作可能自带清标志副作用！", pitfall: "访问未开时钟的外设组会被 PERI_GRx_TIMEOUT_CTL 直接踢进 BusFault；不要用调试器随意扫描读取！" };
      }
      if (a >= 0x60000000 && a <= 0x6fffffff) {
        return { seg: "smif", level: "danger", title: `${hex} · ❌ 外部 SMIF 窗口（CYT2BL 根本没有这个硬件！）`, plain: "通用家族手册写着 0x6000_0000 是 SMIF 外部存储映射，但 CYT2BL 硅片里没焊 SMIF 模块！HB-1 上的外部 SPI NOR 挂在 SCB4 SPI 上，不在这里！", hw: "不存在的硬件空洞", access: "访问必触发 BusFault / HardFault", pitfall: "绝对不能把外部 SPI NOR 写进链接脚本 MEMORY 或尝试 XIP 跳转执行！" };
      }
      return { seg: null, level: "danger", title: `${hex} · ❌ 保留空洞 / 未映射地址`, plain: "该地址不在 CYT2BL 有效存储或外设窗口内，CPU 发起访问会被总线矩阵直接拒绝。", hw: "保留地址空间", access: "非法访问 → BusFault / HardFault", pitfall: "野指针、栈溢出或链接脚本算错 LENGTH 最容易把 PC/指针甩进保留空洞。" };
    }

    function inspectAddress(val) {
      const res = classify(val);
      segs.forEach(s => s.classList.toggle("active", s.getAttribute("data-seg") === res.seg));
      chips.forEach(c => c.classList.toggle("active", c.getAttribute("data-addr").toLowerCase() === val.trim().toLowerCase()));
      verdict.className = "c03-verdict" + (res.level === "danger" ? " danger" : (res.level === "warn" ? " warn" : ""));
      verdict.innerHTML =
        `<strong>${res.title}</strong><br>${res.plain}` +
        `<div class="c03-verdict-grid">` +
          `<div class="c03-verdict-item"><small>① 指向什么硬件？</small>${res.hw}</div>` +
          `<div class="c03-verdict-item"><small>② 允许怎么访问？</small>${res.access}</div>` +
          `<div class="c03-verdict-item"><small>③ 专家避坑提醒</small>${res.pitfall}</div>` +
        `</div>`;
    }

    checkBtn.addEventListener("click", () => inspectAddress(input.value));
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); inspectAddress(input.value); } });
    chips.forEach(c => c.addEventListener("click", () => {
      input.value = c.getAttribute("data-addr");
      inspectAddress(input.value);
    }));
    segs.forEach(s => s.addEventListener("click", () => {
      const sample = s.getAttribute("data-sample");
      if (sample) { input.value = sample; inspectAddress(sample); }
    }));
    bankBtns.forEach(b => b.addEventListener("click", () => updateBankVisual(b.getAttribute("data-bank-mode"))));
    updateBankVisual("dualA");
    addrLab.hidden = false;
  }

  /* =====================================================================
   * 实验室 3：SRAM 32+7 位 ECC 硬件电路动画 + 互动位图
   * ===================================================================== */
  const eccLab = document.getElementById("c03-ecc-lab");
  if (eccLab) {
    const q = id => eccLab.querySelector(`#${id}`);
    const dataBox = q("ecc-data-panel");
    const chkBox = q("ecc-chk-panel");
    const dataBits = q("ecc-data-bits");
    const chkBits = q("ecc-chk-bits");
    const out = q("ecc-out");
    let eccState = "por";

    function renderEccSvg(cfg) {
      const dTxt = q("ecc-svg-data");
      const cTxt = q("ecc-svg-code");
      const syn = q("ecc-svg-syn");
      const verd = q("ecc-svg-verdict");
      const cpuTxt = q("ecc-svg-cpu-txt");
      const fltH = q("ecc-svg-flt-h");
      const fltT = q("ecc-svg-flt-t");
      const fltBox = q("ecc-svg-flt");
      const coreBox = q("ecc-svg-core-box");
      const wd = q("ecc-wire-d"), wc = q("ecc-wire-c"), wok = q("ecc-wire-ok"), wflt = q("ecc-wire-flt");
      if (!dTxt) return;

      dTxt.textContent = cfg.d;
      cTxt.textContent = cfg.c;
      syn.textContent = cfg.syn;
      verd.textContent = cfg.verd;
      cpuTxt.textContent = cfg.cpu;
      fltT.textContent = cfg.flt;

      [wd, wc, wok, wflt].forEach(w => { if (w) w.classList.remove("idle", "rev", "fast"); });
      coreBox.classList.remove("c03-glow-ok", "c03-glow-err", "c03-shake-now");
      fltBox.classList.remove("c03-glow-err");

      if (cfg.mode === "por") {
        dTxt.setAttribute("fill", "#FF9F9F"); cTxt.setAttribute("fill", "#FF9F9F");
        verd.setAttribute("fill", "#F2C18B"); coreBox.setAttribute("stroke", "#F2C18B");
        wok.classList.add("idle"); wflt.classList.add("idle");
        fltBox.setAttribute("fill", "#1D1720"); fltBox.setAttribute("stroke", "#4D4559"); fltH.setAttribute("fill", "#9CB4CC");
      } else if (cfg.mode === "crash") {
        dTxt.setAttribute("fill", "#FF9F9F"); cTxt.setAttribute("fill", "#FF9F9F");
        verd.setAttribute("fill", "#FF9F9F"); coreBox.setAttribute("stroke", "#FF8585");
        coreBox.classList.add("c03-glow-err", "c03-shake-now");
        wd.classList.add("fast"); wc.classList.add("fast");
        wok.classList.add("idle"); wflt.classList.add("fast");
        fltBox.setAttribute("fill", "#3D1720"); fltBox.setAttribute("stroke", "#FF8585"); fltBox.classList.add("c03-glow-err");
        fltH.setAttribute("fill", "#FF9F9F");
      } else if (cfg.mode === "clean") {
        dTxt.setAttribute("fill", "#8FE3C5"); cTxt.setAttribute("fill", "#8FE3C5");
        verd.setAttribute("fill", "#8FE3C5"); coreBox.setAttribute("stroke", "#3DDBD9");
        coreBox.classList.add("c03-glow-ok");
        wd.classList.add("rev"); wc.classList.add("rev"); wok.classList.add("rev");
        wflt.classList.add("idle");
        fltBox.setAttribute("fill", "#102C32"); fltBox.setAttribute("stroke", "#3DDBD9"); fltH.setAttribute("fill", "#8FE3C5");
      } else if (cfg.mode === "bit1") {
        dTxt.setAttribute("fill", "#F2C18B"); cTxt.setAttribute("fill", "#8FE3C5");
        verd.setAttribute("fill", "#F2C18B"); coreBox.setAttribute("stroke", "#F2C18B");
        fltBox.setAttribute("fill", "#2B2216"); fltBox.setAttribute("stroke", "#F2C18B"); fltH.setAttribute("fill", "#F2C18B");
      }
    }

    function renderEcc() {
      dataBox.className = "ecc-panel";
      chkBox.className = "ecc-panel";

      if (eccState === "por") {
        dataBox.classList.add("err"); chkBox.classList.add("err");
        dataBits.innerHTML = `<span class="ecc-bit flipped">0xA5</span><span class="ecc-bit flipped">0x3F</span><span class="ecc-bit flipped">0x91</span><span class="ecc-bit flipped">0xE2</span>`;
        chkBits.innerHTML = `<span class="ecc-bit flipped">ECC: 0b1011010 (随机!)</span>`;
        renderEccSvg({ mode: "por", d: "DATA: A5 3F 91 E2", c: "ECC(7b): 1011010", syn: "Syndrome: 失配!", verd: "冷上电随机态", cpu: "尚未读写", flt: "静默待雷..." });
        out.className = "c03-verdict warn";
        out.innerHTML = `<strong>⚡ 冷上电复位（POR）瞬间：数据和 ECC 都是随机乱码！</strong><br>芯片刚通电时，SRAM 里的 32 位数据和旁边 7 位 ECC 校验位是完全不匹配的随机雪花。点「② 直接 8 位写 / 读栈」观察信号进入 SECDED 如何瞬间拉爆右侧 HardFault！`;
      } else if (eccState === "rmw_crash") {
        dataBox.classList.add("err"); chkBox.classList.add("err");
        dataBits.innerHTML = `<span class="ecc-bit flipped">0x07 (欲写)</span><span class="ecc-bit flipped">0x3F?</span><span class="ecc-bit flipped">0x91?</span><span class="ecc-bit flipped">0xE2?</span>`;
        chkBits.innerHTML = `<span class="ecc-bit flipped">❌ 校验失败 (≥2 bit 错)</span>`;
        renderEccSvg({ mode: "crash", d: "RMW 读旧字: A5 3F...", c: "ECC 失配 ≥2 bit!", syn: "Syndrome: DED!", verd: "💥 不可纠正!", cpu: "访问被中止!", flt: "🚨 2-bit ECC HardFault!" });
        out.className = "c03-verdict danger";
        out.innerHTML = `<strong>💥 触发 SRAM 2-bit ECC HardFault！</strong><br>因为 SRAM ECC 按 32 位整字计算，做 8 位/16 位写时硬件必须先“读出整个 32 位旧字 → 改掉 1 字节 → 重算 ECC 写回（RMW）”。刚读旧字那一拍就撞上随机乱码 ECC，当场炸机！`;
      } else if (eccState === "clean") {
        dataBox.classList.add("ok"); chkBox.classList.add("ok");
        dataBits.innerHTML = `<span class="ecc-bit">0x00</span><span class="ecc-bit">0x00</span><span class="ecc-bit">0x00</span><span class="ecc-bit">0x00</span>`;
        chkBits.innerHTML = `<span class="ecc-bit">ECC: 0b0000000 (匹配 ✓)</span>`;
        renderEccSvg({ mode: "clean", d: "DATA: 00 00 00 00", c: "ECC(7b): 0000000 ✓", syn: "Syndrome: 0x00", verd: "✓ 32位写生成合法ECC", cpu: "STR 32-bit 全字刷清", flt: "✓ 全部正常" });
        out.className = "c03-verdict";
        out.innerHTML = `<strong>✓ 汇编 32 位全字清零完成：信号反向直接覆写并重算合法 7 位 ECC！</strong><br>32 位全字写（STR）不需要读旧值，直接建立合法校验位。现在可安全开栈、复制 .data，也可继续试试 ④ 1-bit / ⑤ 2-bit 翻转！`;
      } else if (eccState === "bit1") {
        dataBox.classList.add("warn"); chkBox.classList.add("warn");
        dataBits.innerHTML = `<span class="ecc-bit fixed">0x01 (bit0 翻转!)</span><span class="ecc-bit">0x00</span><span class="ecc-bit">0x00</span><span class="ecc-bit">0x00</span>`;
        chkBits.innerHTML = `<span class="ecc-bit fixed">SECDED 自动纠回 0x00</span>`;
        renderEccSvg({ mode: "bit1", d: "DATA: 01 00 00 00*", c: "ECC(7b): 0000000", syn: "Syndrome: bit0!", verd: "⚠ 自动纠正返回", cpu: "收到正确值 0x00 ✓", flt: "⚠ 上报 1-bit Fault (不回写)" });
        out.className = "c03-verdict warn";
        out.innerHTML = `<strong>⚠ 1-bit 单比特翻转：硬件自动纠正返回正确值 0x00，并同时点亮 Fault 报告！</strong><br><strong>专家提醒：</strong>SECDED 纠错只修正本次送给 CPU 的总线数据，<strong>不会自动把正确值写回物理 SRAM 单元</strong>！`;
      } else if (eccState === "bit2") {
        dataBox.classList.add("err"); chkBox.classList.add("err");
        dataBits.innerHTML = `<span class="ecc-bit flipped">0x03 (2 bit 翻转!)</span><span class="ecc-bit">0x00</span><span class="ecc-bit">0x00</span><span class="ecc-bit">0x00</span>`;
        chkBits.innerHTML = `<span class="ecc-bit flipped">❌ DED 不可纠正错误!</span>`;
        renderEccSvg({ mode: "crash", d: "DATA: 03 00 00 00!!", c: "ECC(7b): 0000000", syn: "Syndrome: 2-bit!", verd: "💥 DED 不可纠!", cpu: "拒绝返回脏数据!", flt: "🚨 BusFault / HardFault!" });
        out.className = "c03-verdict danger";
        out.innerHTML = `<strong>💥 2-bit 双比特错误：硬件查出损坏但无法推断原值 → 触发 BusFault / HardFault！</strong><br>宁可立刻报错进安全故障处理，绝不把错误的车速/刹车数据静默喂给控制算法！`;
      }
    }

    eccLab.querySelectorAll("[data-ecc-act]").forEach(btn => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-ecc-act");
        if (act === "rmw" && eccState !== "por") {
          out.className = "c03-verdict";
          out.innerHTML = `<strong>✓ 当前 ECC 已合法，8 位字节写安全通过！</strong><br>先点一次「① 冷上电（POR）」，再点「② 直接 8 位写 / 读栈」就能复现冷上电炸机现场！`;
          return;
        }
        eccState = act === "rmw" ? "rmw_crash" : act;
        renderEcc();
      });
    });
    renderEcc();
    eccLab.hidden = false;
  }

  /* =====================================================================
   * 实验室 4：HB-1 链接脚本逐行互动审计器（问题稿 ⇄ 合规修复版）
   * ===================================================================== */
  const ldLab = document.getElementById("c03-ld-lab");
  if (ldLab) {
    const listBox = ldLab.querySelector("#ld-audit-list");
    const detailBox = ldLab.querySelector("#ld-audit-detail");
    const modeBtns = Array.from(ldLab.querySelectorAll("[data-ld-mode]"));
    let ldMode = "broken";
    let selectedIdx = 2;

    const DATA = {
      broken: [
        { code: "CM0P_IMAGE : ORIGIN = 0x10000000, LENGTH = 0x00080000", status: "ok", tag: "✓ 合法", msg: "从 0x1000_0000 起 512 KB，正好落在 Code Flash 起点，Flash Boot 从这里读取 CM0+ 向量表。" },
        { code: "CM4_CODE   : ORIGIN = 0x10080000, LENGTH = 0x00300000", status: "ok", tag: "✓ 单 Bank 合法", msg: "单 Bank 下止于 0x1037_FFFF 合法（注意：若切换为双 Bank 模式则每半仅 2080 KB，须缩减到 0x1020_7FFF 以内！）。" },
        { code: "WORK_FLASH : ORIGIN = 0x14000000, LENGTH = 0x00040000", status: "bad", tag: "❌ 超出容量!", msg: "致命雷区：声明了 256 KB（0x40000），但 CYT2BL 的 Work Flash 实际只有 128 KB（0x20000，止于 0x1401_FFFF）！一旦有数据落入后半段直接越界触发 Fault。" },
        { code: "EXT_XIP    : ORIGIN = 0x60000000, LENGTH = 0x04000000", status: "bad", tag: "❌ 硬件不存在!", msg: "致命误导：这是家族通用模板残留的 SMIF 窗口。CYT2BL 根本没有 SMIF 模块，外部 SPI NOR 只能经 SCB4 SPI 访问，严禁写进 MEMORY！" },
        { code: "SRAM_CM0P  : ORIGIN = 0x08000000, LENGTH = 0x00010000", status: "bad", tag: "❌ 撞前 2 KB 保留!", msg: "致命冲突：从 0x0800_0000 直接起步，把原厂保留的开头 2 KB（0x0800_0000–0x0800_07FF）包了进来！起点必须后移到 0x0800_0800。" },
        { code: "SRAM_CM4   : ORIGIN = 0x08010000, LENGTH = 0x00070000", status: "warn", tag: "⚠ 含末尾 6 KB 勘误区", msg: "虽未超 512 KB 物理顶（0x0807_FFFF），但贴着 SRAM 末尾 6 KB（Errata [138]/[229]：ROM/Flash Boot 会覆写且 SROM 缓冲易失败），建议把 LENGTH 缩减 0x1800 留出安全裕量！" }
      ],
      fixed: [
        { code: "CM0P_IMAGE : ORIGIN = 0x10000000, LENGTH = 0x00080000", status: "ok", tag: "✓ 合法", msg: "位于 Code Flash 起点 512 KB，符合 Flash Boot 默认入口要求。" },
        { code: "CM4_CODE   : ORIGIN = 0x10080000, LENGTH = 0x00188000", status: "ok", tag: "✓ 双 Bank 兼容", msg: "修剪至 0x1020_7FFF 以内（含 CM0+ 共 2080 KB），单/双 Bank 均不越界，且 CM4 向量表按 1024 B 对齐。" },
        { code: "WORK_FLASH : ORIGIN = 0x14000000, LENGTH = 0x00020000", status: "ok", tag: "✓ 已修正 128 KB", msg: "严格对齐 CYT2BL Datasheet 实际容量 128 KB（0x1400_0000 ~ 0x1401_FFFF），绝不越界。" },
        { code: "/* EXT_XIP 已删除：外部 SPI NOR 走 SCB4 驱动，不进链接脚本 */", status: "ok", tag: "✓ 已清理空洞", msg: "杜绝任何段被误链接到不存在的 0x6000_0000 SMIF 窗口。" },
        { code: "SRAM_CM0P  : ORIGIN = 0x08000800, LENGTH = 0x0000F800", status: "ok", tag: "✓ 避开前 2 KB", msg: "起点后移至 0x0800_0800，完整让出前 2 KB 原厂保留区，同时覆盖首 32 KB 常供电区。" },
        { code: "SRAM_CM4   : ORIGIN = 0x08010000, LENGTH = 0x0006E800", status: "ok", tag: "✓ 避开末尾 6 KB", msg: "止于 0x0807_E7FF，主动避让末尾 6 KB（0x0807_E800–0x0807_FFFF），彻底免疫 Errata [138]/[229]！" }
      ]
    };

    function renderLd() {
      modeBtns.forEach(b => b.classList.toggle("active", b.getAttribute("data-ld-mode") === ldMode));
      const rows = DATA[ldMode];
      listBox.innerHTML = rows.map((r, i) =>
        `<button type="button" class="ld-line ${r.status === "bad" ? "is-bad" : (r.status === "ok" ? "is-ok" : "")} ${i === selectedIdx ? "selected" : ""}" data-ld-i="${i}">` +
          `<span>${r.code}</span><span class="ld-tag ${r.status}">${r.tag}</span>` +
        `</button>`
      ).join("");
      const cur = rows[selectedIdx];
      detailBox.className = "c03-verdict" + (cur.status === "bad" ? " danger" : (cur.status === "warn" ? " warn" : ""));
      detailBox.innerHTML = `<strong>逐行审计裁决：${cur.tag}</strong><br>${cur.msg}`;

      listBox.querySelectorAll("[data-ld-i]").forEach(btn => {
        btn.addEventListener("click", () => {
          selectedIdx = parseInt(btn.getAttribute("data-ld-i"), 10);
          renderLd();
        });
      });
    }

    modeBtns.forEach(b => b.addEventListener("click", () => {
      ldMode = b.getAttribute("data-ld-mode");
      renderLd();
    }));
    renderLd();
    ldLab.hidden = false;
  }

  /* =====================================================================
   * 实验室 5：满递减栈（Full-Descending SP）丝滑入栈 + 自动溢出灾难剧场
   * ===================================================================== */
  const stkLab = document.getElementById("c03-stack-lab");
  if (stkLab) {
    const tower = stkLab.querySelector("#stk-tower");
    const spEl = stkLab.querySelector("#stk-sp");
    const depthEl = stkLab.querySelector("#stk-depth");
    const outEl = stkLab.querySelector("#stk-out");
    const guardChk = stkLab.querySelector("#stk-guard");
    const autoBtn = stkLab.querySelector("#stk-auto");
    const BASE_SP = 0x08020000;
    const STEP = 0x40;
    let frames = [];
    let faulted = false;
    let stkTimer = null;

    function stopStkAuto() {
      if (stkTimer) { clearInterval(stkTimer); stkTimer = null; }
      if (autoBtn) autoBtn.textContent = "▶ 自动演示栈溢出";
    }

    function fmtHex(v) {
      return "0x" + (v >>> 0).toString(16).toUpperCase().padStart(8, "0");
    }

    function renderStack(animateNew = false) {
      const guardOn = guardChk && guardChk.checked;
      const usedCount = frames.length;
      const spAddr = BASE_SP - usedCount * STEP;
      const smashed = !guardOn && usedCount >= 7;

      const slots = [];
      for (let i = 0; i < 8; i++) {
        const hi = BASE_SP - i * STEP;
        const lo = hi - STEP;
        const addrTxt = `${fmtHex(lo)}–${fmtHex(hi - 1).slice(-4)}`;
        const isSp = (i === Math.min(usedCount - 1, 7)) && usedCount > 0;
        let cls = "stack-slot";
        let label = "空闲栈槽（尚未压栈）";

        if (i < usedCount) {
          const f = frames[i];
          if (i >= 6) {
            cls += " smashed";
            label = `💥 被 ${f.name} 踩爆的 .bss（原值 g_speed 被覆写!）`;
          } else if (i === 5 && guardOn) {
            cls += " smashed";
            label = `🛡️ MPU Guard 拦截 ${f.name} → 立即 MemManage Fault!`;
          } else {
            cls += f.kind === "isr" ? " isr" : " used";
            label = f.name;
          }
          if (animateNew && i === usedCount - 1) cls += " just-pushed";
        } else if (i === 5) {
          cls += guardOn ? " guard" : "";
          label = guardOn ? "🛡️ MPU 不可读写 Guard 保护页（32/64 B）" : "⚠ 栈底边界（无 MPU 保护，再往下就是 .bss!）";
        } else if (i === 6) {
          cls += " bss-ok";
          label = "全局 .bss · g_speed = 60 km/h";
        } else if (i === 7) {
          cls += " bss-ok";
          label = "全局 .bss · g_brake_ok = 1";
        }

        if (isSp) cls += " sp-here";
        slots.push(`<div class="${cls}"><span>${label}</span><code>${addrTxt}</code></div>`);
      }

      tower.innerHTML = slots.join("");
      spEl.textContent = fmtHex(spAddr);
      depthEl.textContent = `${usedCount * STEP} B / 320 B 预算`;
      spEl.parentElement.classList.toggle("danger", smashed || faulted);

      if (faulted) {
        outEl.className = "c03-verdict warn";
        outEl.innerHTML = `<strong>🛡️ MPU Guard 保护生效：栈一越界立刻抓现行（MemManage Fault）！</strong><br>硬件在写穿栈底的第一拍就触发精确异常，彻底阻止了栈帧污染下方的全局 <code>.bss</code> 变量（<code>g_speed</code> 完好无损）！`;
      } else if (smashed) {
        outEl.className = "c03-verdict danger";
        outEl.innerHTML = `<strong>💥 静默栈溢出灾难：全局 <code>.bss</code> 变量 <code>g_speed</code> 已被局部变量悄悄踩成乱码！</strong><br>因为没有 MPU 护栏，CPU 认为 <code>0x0801FE40</code> 也是合法 SRAM，写完根本不报错——这就是最难查的“幽灵 Bug”！勾上「开启 MPU Guard 护栏」再看一次！`;
      } else if (usedCount === 0) {
        outEl.className = "c03-verdict";
        outEl.innerHTML = `<strong>初始状态：SP 指向栈顶高地址 <code>${fmtHex(BASE_SP)}</code>。</strong><br>点<strong>「▶ 自动演示栈溢出」</strong>看栈帧如何一层层向下砸穿 <code>.bss</code>！`;
      } else {
        outEl.className = "c03-verdict";
        outEl.innerHTML = `<strong>当前已压栈 ${usedCount} 帧（SP 已向下递减到 <code>${fmtHex(spAddr)}</code>）。</strong><br>最新入栈：<code>${frames[usedCount - 1].name}</code>。${usedCount >= 5 ? "⚠ 已触及栈底边界！再来一个中断或大数组就会直接越界！" : "可继续压栈，或点「函数返回弹栈」观察 SP 回升。"}`;
      }
    }

    function pushFrame(name, kind) {
      if (faulted || frames.length >= 8) return false;
      const guardOn = guardChk && guardChk.checked;
      frames.push({ name, kind });
      if (guardOn && frames.length >= 6) {
        faulted = true;
      }
      renderStack(true);
      return true;
    }

    stkLab.querySelector("#stk-call").addEventListener("click", () => { stopStkAuto(); pushFrame(`函数帧 f${frames.length + 1}() · LR + 局部变量`, "fn"); });
    stkLab.querySelector("#stk-bigbuf").addEventListener("click", () => {
      stopStkAuto();
      pushFrame("大局部数组 uint8 tmp[128] (前 64B)", "fn");
      if (!faulted) pushFrame("大局部数组 uint8 tmp[128] (后 64B)", "fn");
    });
    stkLab.querySelector("#stk-isr").addEventListener("click", () => { stopStkAuto(); pushFrame("⚡ 中断硬件自动压栈 (R0-R3,R12,LR,PC,xPSR)", "isr"); });
    stkLab.querySelector("#stk-pop").addEventListener("click", () => {
      stopStkAuto();
      if (frames.length > 0) { frames.pop(); faulted = false; renderStack(false); }
    });
    stkLab.querySelector("#stk-reset").addEventListener("click", () => {
      stopStkAuto();
      frames = []; faulted = false; renderStack(false);
    });
    if (autoBtn) {
      autoBtn.addEventListener("click", () => {
        if (stkTimer) { stopStkAuto(); return; }
        frames = []; faulted = false; renderStack(false);
        autoBtn.textContent = "⏸ 暂停演示";
        const script = [
          ["main() → Task_10ms() 栈帧", "fn"],
          ["ParseDiagMsg() 局部帧", "fn"],
          ["大数组 uint8 tmp[128] (前 64B)", "fn"],
          ["大数组 uint8 tmp[128] (后 64B)", "fn"],
          ["⚡ CAN Rx 中断突发压栈!", "isr"],
          ["⚡ 高优先级 Timer 中断嵌套!", "isr"],
          ["💥 嵌套函数压穿栈底!", "fn"]
        ];
        let step = 0;
        stkTimer = setInterval(() => {
          if (step >= script.length || faulted) { stopStkAuto(); return; }
          const [name, kind] = script[step++];
          pushFrame(name, kind);
        }, 720);
      });
    }
    if (guardChk) guardChk.addEventListener("change", () => {
      stopStkAuto();
      faulted = guardChk.checked && frames.length >= 6;
      renderStack(false);
    });

    renderStack(false);
    stkLab.hidden = false;
  }
}
