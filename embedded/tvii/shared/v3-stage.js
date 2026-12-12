/* TVII 全站 V3 终极标杆共享交互舞台引擎（零外部依赖，兼容桌面/移动端与 prefers-reduced-motion） */
(function () {
  "use strict";

  function setWire(el, active, opts) {
    if (!el) return;
    const o = opts || {};
    el.classList.toggle("idle", !active);
    el.classList.toggle("rev", !!o.rev);
    el.classList.toggle("fast", !!o.fast);
  }

  const SVG_NS = "http://www.w3.org/2000/svg";

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(k => el.setAttribute(k, String(attrs[k])));
    }
    return el;
  }

  function parseViewBox(svg) {
    const raw = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    if (raw.length === 4 && raw.every(Number.isFinite)) return raw;
    const w = parseFloat(svg.getAttribute("width")) || 680;
    const h = parseFloat(svg.getAttribute("height")) || 172;
    return [0, 0, w, h];
  }

  function ensureStageMeta(svg, pktEl) {
    if (svg._v3TrackMeta) return svg._v3TrackMeta;

    let [vbX, vbY, vbW, vbH] = parseViewBox(svg);
    const boxes = [];
    let minContentY = Infinity;

    svg.querySelectorAll("rect").forEach(r => {
      if (pktEl.contains(r) || r.closest(".v3-orb, .c03-orb, .v3-focus-layer")) return;
      const cls = r.getAttribute("class") || "";
      const id = r.getAttribute("id") || "";
      if (cls.indexOf("wipe") >= 0 || id.indexOf("wipe") >= 0) return;

      const rx = parseFloat(r.getAttribute("x")) || 0;
      const ry = parseFloat(r.getAttribute("y")) || 0;
      const rw = parseFloat(r.getAttribute("width")) || 0;
      const rh = parseFloat(r.getAttribute("height")) || 0;
      const rad = parseFloat(r.getAttribute("rx")) || 8;

      if (rw <= 0 || rh <= 0) return;
      // Ignore full-canvas background rects
      if (rw >= vbW * 0.88 || rw >= 640) return;

      if (ry < minContentY) minContentY = ry;
      if (rw >= 48 && rh >= 22) {
        boxes.push({
          el: r, x: rx, y: ry, w: rw, h: rh, rx: rad,
          cx: rx + rw / 2, cy: ry + rh / 2, area: rw * rh
        });
      }
    });

    svg.querySelectorAll("text").forEach(t => {
      if (pktEl.contains(t) || t.closest(".v3-orb, .c03-orb")) return;
      const ty = parseFloat(t.getAttribute("y"));
      if (Number.isFinite(ty)) {
        const fs = parseFloat(t.getAttribute("font-size")) || 12;
        const top = ty - fs;
        if (top < minContentY) minContentY = top;
      }
    });

    if (!Number.isFinite(minContentY)) minContentY = 36;

    // Guarantee at least 44px dedicated top track lane above the highest content element
    const neededHeadroom = 44;
    if (minContentY - vbY < neededHeadroom) {
      const delta = Math.ceil(neededHeadroom - (minContentY - vbY));
      vbY -= delta;
      vbH += delta;
      svg.setAttribute("viewBox", `${vbX} ${vbY} ${vbW} ${vbH}`);
      if (svg.hasAttribute("height")) svg.setAttribute("height", String(vbH));
    }

    const railY = minContentY - 24;

    // Subtle overhead telemetry track line (strictly above all boxes/text)
    const rail = svgEl("line", {
      class: "v3-orb-rail",
      x1: vbX + 18,
      y1: railY,
      x2: vbX + vbW - 18,
      y2: railY
    });

    // Dedicated active-box highlight layer (never occludes text)
    const focusLayer = svgEl("g", {
      class: "v3-focus-layer",
      "pointer-events": "none"
    });

    pktEl.parentNode.insertBefore(rail, pktEl);
    pktEl.parentNode.insertBefore(focusLayer, pktEl);

    // Ensure downward caret pointer exists inside the orb capsule
    let caret = pktEl.querySelector(".v3-orb-caret");
    if (!caret) {
      caret = svgEl("polygon", {
        class: "v3-orb-caret",
        points: "-5,12 5,12 0,17"
      });
      pktEl.insertBefore(caret, pktEl.firstChild);
    }

    // Remove static SVG transform attribute so CSS transform controls smooth gliding cleanly
    pktEl.removeAttribute("transform");

    const meta = { svg, vbX, vbY, vbW, vbH, railY, boxes, focusLayer, caret };
    svg._v3TrackMeta = meta;
    return meta;
  }

  function findTargetBoxes(boxes, x, y) {
    if (!boxes || !boxes.length) return [];
    const pad = 2;
    const hits = boxes.filter(b =>
      x >= b.x - pad && x <= b.x + b.w + pad &&
      y >= b.y - pad && y <= b.y + b.h + pad
    );
    if (hits.length) {
      hits.sort((a, b) => a.area - b.area);
      return [hits[0]];
    }
    // Nearest box fallback (handles coordinates between stacked boxes like c05 or return wires like c02)
    let minDist = Infinity;
    const scored = boxes.map(b => {
      const dx = Math.max(0, b.x - x, x - (b.x + b.w));
      const dy = Math.max(0, b.y - y, y - (b.y + b.h));
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) minDist = dist;
      return { b, dist };
    });
    if (minDist <= 42) {
      return scored.filter(s => s.dist <= minDist + 4).map(s => s.b);
    }
    return [];
  }

  function estimateTextWidth(txtEl, text) {
    let w = 0;
    if (txtEl && typeof txtEl.getComputedTextLength === "function") {
      try { w = txtEl.getComputedTextLength(); } catch (e) { w = 0; }
    }
    if (!w || !Number.isFinite(w)) {
      const s = String(text || "");
      for (let i = 0; i < s.length; i++) {
        w += s.charCodeAt(i) > 255 ? 11.2 : 6.6;
      }
    }
    return w;
  }

  function moveOrb(pktEl, txtEl, x, y, text, tone, show) {
    if (!pktEl) return;
    const svg = pktEl.closest("svg");
    const visible = show !== false;
    const toneKey = tone === "err" ? "err" : (tone === "warn" ? "warn" : "ok");

    pktEl.style.opacity = visible ? "1" : "0";
    if (txtEl && typeof text === "string") {
      txtEl.textContent = text;
      txtEl.setAttribute("y", "4");
    }

    const palette = toneKey === "err"
      ? { fill: "#6B1D28", stroke: "#FF8585" }
      : (toneKey === "warn"
        ? { fill: "#614217", stroke: "#F2C18B" }
        : { fill: "#156B70", stroke: "#8FE3C5" });

    const rect = pktEl.querySelector("rect");
    if (rect) {
      rect.setAttribute("fill", palette.fill);
      rect.setAttribute("stroke", palette.stroke);
    }

    if (!svg) {
      pktEl.style.transform = `translate(${x}px, ${y}px)`;
      return;
    }

    const meta = ensureStageMeta(svg, pktEl);

    // Highlight matched target box(es) with a non-occluding perimeter ring
    meta.focusLayer.innerHTML = "";
    const targets = visible ? findTargetBoxes(meta.boxes, x, y) : [];
    targets.forEach(b => {
      meta.focusLayer.appendChild(svgEl("rect", {
        class: `v3-focus-ring is-${toneKey}`,
        x: b.x - 2.5,
        y: b.y - 2.5,
        width: b.w + 5,
        height: b.h + 5,
        rx: (b.rx || 8) + 2,
        fill: "none"
      }));
    });

    // Auto-size pill capsule to fit text cleanly without clipping
    const textW = estimateTextWidth(txtEl, txtEl ? txtEl.textContent : text);
    const pillW = Math.max(92, Math.min(260, Math.ceil(textW + 24)));
    const pillH = 24;
    const halfW = pillW / 2;

    if (rect) {
      rect.setAttribute("x", String(-halfW));
      rect.setAttribute("y", String(-pillH / 2));
      rect.setAttribute("width", String(pillW));
      rect.setAttribute("height", String(pillH));
      rect.setAttribute("rx", "12");
    }

    // Center pill over active box column (clamped inside SVG bounds)
    const targetX = targets.length === 1 ? targets[0].cx : x;
    const minX = meta.vbX + halfW + 10;
    const maxX = meta.vbX + meta.vbW - halfW - 10;
    const clampedX = Math.max(minX, Math.min(maxX, targetX));

    if (meta.caret) {
      const caretDx = Math.max(-halfW + 14, Math.min(halfW - 14, targetX - clampedX));
      meta.caret.setAttribute("points", `${caretDx - 5},12 ${caretDx + 5},12 ${caretDx},17`);
      meta.caret.setAttribute("fill", palette.stroke);
    }

    if (!pktEl._v3Placed) {
      pktEl._v3Placed = true;
      pktEl.style.transition = "none";
      pktEl.style.transform = `translate(${clampedX}px, ${meta.railY}px)`;
      void pktEl.getBoundingClientRect();
      pktEl.style.transition = "";
    } else {
      pktEl.style.transform = `translate(${clampedX}px, ${meta.railY}px)`;
    }
  }

  function pulseEl(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }

  function mountLineAuditor(rootEl, datasets, initMode, initIdx) {
    if (!rootEl || !datasets) return;
    const listBox = rootEl.querySelector("[data-audit-list]");
    const detailBox = rootEl.querySelector("[data-audit-detail]");
    const modeBtns = Array.from(rootEl.querySelectorAll("[data-audit-mode]"));
    if (!listBox || !detailBox) return;

    let mode = initMode || Object.keys(datasets)[0];
    let selected = typeof initIdx === "number" ? initIdx : 0;

    function render() {
      modeBtns.forEach(b => b.classList.toggle("active", b.getAttribute("data-audit-mode") === mode));
      const rows = datasets[mode] || [];
      if (selected >= rows.length) selected = 0;

      listBox.innerHTML = rows.map((r, i) => {
        const cls = r.status === "bad" ? "is-bad" : (r.status === "warn" ? "is-warn" : "is-ok");
        return `<button type="button" class="v3-audit-line ${cls} ${i === selected ? "selected" : ""}" data-audit-i="${i}">` +
          `<span>${r.code}</span><span class="v3-audit-tag ${r.status}">${r.tag}</span></button>`;
      }).join("");

      const cur = rows[selected];
      if (cur) {
        detailBox.className = "v3-verdict" + (cur.status === "bad" ? " danger" : (cur.status === "warn" ? " warn" : ""));
        detailBox.innerHTML = `<strong>逐行审计裁决：${cur.tag}</strong><br>${cur.msg}`;
      }

      listBox.querySelectorAll("[data-audit-i]").forEach(btn => {
        btn.addEventListener("click", () => {
          selected = parseInt(btn.getAttribute("data-audit-i"), 10);
          render();
        });
      });
    }

    modeBtns.forEach(b => b.addEventListener("click", () => {
      mode = b.getAttribute("data-audit-mode");
      render();
    }));

    render();
    rootEl.hidden = false;
  }

  function bindDiagramModal() {
    const triggers = document.querySelectorAll("[data-v3-zoom-src]");
    if (!triggers.length) return;

    let dlg = document.getElementById("v3-diagram-dialog");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "v3-diagram-dialog";
      dlg.className = "v3-zoom-dialog";
      dlg.innerHTML =
        `<div class="v3-zoom-bar">` +
          `<strong id="v3-zoom-title">高清图解预览</strong>` +
          `<div style="display:flex;flex-wrap:wrap;gap:.4rem;align-items:center">` +
            `<button type="button" class="v3-btn" data-z="100">100%</button>` +
            `<button type="button" class="v3-btn" data-z="140">140%</button>` +
            `<button type="button" class="v3-btn primary" data-z="180">180%</button>` +
            `<a id="v3-zoom-dl" class="v3-btn" download style="text-decoration:none">下载 SVG</a>` +
            `<button type="button" class="v3-btn danger" id="v3-zoom-close">关闭 (Esc)</button>` +
          `</div>` +
        `</div>` +
        `<div class="v3-zoom-body"><img id="v3-zoom-img" alt="放大预览图"></div>`;
      document.body.appendChild(dlg);
    }

    const img = dlg.querySelector("#v3-zoom-img");
    const title = dlg.querySelector("#v3-zoom-title");
    const dl = dlg.querySelector("#v3-zoom-dl");
    const closeBtn = dlg.querySelector("#v3-zoom-close");

    function setZoom(pct) {
      if (img) img.style.width = `${pct}%`;
    }

    dlg.querySelectorAll("[data-z]").forEach(b => {
      b.addEventListener("click", () => setZoom(parseInt(b.getAttribute("data-z"), 10)));
    });
    if (closeBtn) closeBtn.addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

    triggers.forEach(btn => {
      btn.addEventListener("click", () => {
        const src = btn.getAttribute("data-v3-zoom-src");
        const t = btn.getAttribute("data-v3-zoom-title") || "高清图解预览";
        if (img) {
          img.src = src;
          img.alt = t;
          setZoom(100);
        }
        if (title) title.textContent = t;
        if (dl) dl.href = src;
        if (typeof dlg.showModal === "function") dlg.showModal();
      });
    });
  }

  window.TVII_V3 = {
    setWire: setWire,
    moveOrb: moveOrb,
    pulseEl: pulseEl,
    mountLineAuditor: mountLineAuditor,
    bindDiagramModal: bindDiagramModal
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindDiagramModal);
  } else {
    bindDiagramModal();
  }
})();

/* === Phase D: 工位核对清单本地持久化 === */
(function () {
  function initBenchChecks() {
    document.querySelectorAll('.v4-bench-check[data-check-key]').forEach(function (box) {
      var key = 'tvii_v4_chk_' + box.getAttribute('data-check-key');
      var inputs = box.querySelectorAll('input[type="checkbox"]');
      var stat = box.querySelector('.v4-check-stat');
      var resetBtn = box.querySelector('.v4-check-reset');
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) {}
      function render() {
        var done = 0;
        inputs.forEach(function (inp, idx) {
          var on = !!inp.checked;
          if (on) done++;
          if (inp.closest('li')) inp.closest('li').classList.toggle('is-done', on);
          saved[idx] = on;
        });
        if (stat) stat.textContent = '工位已核对：' + done + ' / ' + inputs.length;
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
      }
      inputs.forEach(function (inp, idx) {
        if (saved[idx]) inp.checked = true;
        inp.addEventListener('change', render);
      });
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          inputs.forEach(function (inp) { inp.checked = false; });
          render();
        });
      }
      render();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBenchChecks);
  else initBenchChecks();
})();
