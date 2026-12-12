/* V4 Phase B: 12-Chapter Physics Waveform, Circuit, Protocol & Scheduling Simulators
 * Zero external dependencies. Respects prefers-reduced-motion. */
(function () {
  "use strict";

  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (root, sel) => root.querySelector(sel);

  function gridLines(w, h, stepX, stepY) {
    let s = '<g stroke="#13263c" stroke-width="1">';
    for (let x = stepX; x < w; x += stepX) s += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
    for (let y = stepY; y < h; y += stepY) s += `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
    return s + "</g>";
  }

  /* ==================== 1. c08: CAN FD 双波特率示波器 + TDC + 振铃 ==================== */
  function mountC08(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 物理波形剧场 · CAN FD 双速率差分示波器（500k → BRS → 2M/5M + TDC + 终端振铃）</h3>
        <span class="ev ds">AN220278 / CiA 601-3</span>
      </div>
      <p class="v4-wave-sub">对比 500 kbps 仲裁段与 2/5 Mbps 数据段在物理总线（CANH/CANL）上的真实电压轮廓；切换“缺 120Ω 终端”或“关闭 TDC”亲眼观察振铃与采样误码！</p>
      <div class="v4-ctrl-grid">
        <label class="v4-ctrl-item">数据段速率
          <select id="c08v4-rate"><option value="2">2 Mbps (500 ns/bit)</option><option value="5" selected>5 Mbps (200 ns/bit)</option></select>
        </label>
        <label class="v4-ctrl-item">采样点 SP <input type="range" id="c08v4-sp" min="55" max="90" value="75"><code id="c08v4-spv">75%</code></label>
        <label class="v4-ctrl-item">物理工况
          <select id="c08v4-cond">
            <option value="ok">✅ 双端 120Ω (等效 60Ω) + TDC 开启</option>
            <option value="notdc">⚠ 5 Mbps 忘开 TDC（环路延迟 150 ns 未补偿）</option>
            <option value="ring">❌ 缺失 120Ω 终端电阻（显性→隐性剧烈振铃！）</option>
          </select>
        </label>
      </div>
      <div class="v4-scope"><svg id="c08v4-svg" viewBox="0 0 780 230" width="780" height="230"></svg></div>
      <div class="v4-kpi-row" id="c08v4-kpi"></div>
      <div class="v4-explain" id="c08v4-exp"></div>`;

    const svg = $(el, "#c08v4-svg"), rateEl = $(el, "#c08v4-rate"), spEl = $(el, "#c08v4-sp"),
      spV = $(el, "#c08v4-spv"), condEl = $(el, "#c08v4-cond"), kpi = $(el, "#c08v4-kpi"), exp = $(el, "#c08v4-exp");

    function draw() {
      const rate = Number(rateEl.value), sp = Number(spEl.value), cond = condEl.value;
      spV.textContent = sp + "%";
      const bitNs = rate === 5 ? 200 : 500;
      const loopDelayNs = 150;
      const sspNs = cond === "notdc" ? (bitNs * sp / 100) : (loopDelayNs + bitNs * 0.5);
      const tdcFail = cond === "notdc" && rate === 5;
      const ringFail = cond === "ring";

      // Build CANH & CANL waveform: 2 slow arb bits (0, 1=BRS), then 5 fast data bits (0, 1, 0, 1, 0)
      const segs = [
        { lbl: "FDF(1)", x0: 40, w: 120, dom: false, fast: false },
        { lbl: "BRS(1→切速)", x0: 160, w: 120, dom: true, fast: false },
        { lbl: "D0=0", x0: 280, w: rate === 5 ? 76 : 92, dom: true, fast: true },
        { lbl: "D1=1", x0: 280 + (rate === 5 ? 76 : 92), w: rate === 5 ? 76 : 92, dom: false, fast: true },
        { lbl: "D2=0", x0: 280 + 2 * (rate === 5 ? 76 : 92), w: rate === 5 ? 76 : 92, dom: true, fast: true },
        { lbl: "D3=1", x0: 280 + 3 * (rate === 5 ? 76 : 92), w: rate === 5 ? 76 : 92, dom: false, fast: true },
        { lbl: "D4=0", x0: 280 + 4 * (rate === 5 ? 76 : 92), w: rate === 5 ? 76 : 92, dom: true, fast: true },
      ];
      const yMid = 122, yHi = 64, yLo = 180;
      let pathH = `M 20 ${yMid}`, pathL = `M 20 ${yMid}`, labels = "", markers = "";
      segs.forEach((sg) => {
        const x1 = sg.x0, x2 = sg.x0 + sg.w;
        const th = sg.dom ? yHi : yMid, tl = sg.dom ? yLo : yMid;
        // Edge with optional ringing on dominant -> recessive
        if (ringFail && !sg.dom && sg.fast) {
          const r1 = x1 + sg.w * 0.14, r2 = x1 + sg.w * 0.28, r3 = x1 + sg.w * 0.44, r4 = x1 + sg.w * 0.62, r5 = x1 + sg.w * 0.80;
          pathH += ` L ${x1} ${yHi} L ${r1} ${yMid+18} L ${r2} ${yMid-24} L ${r3} ${yMid+14} L ${r4} ${yMid-12} L ${r5} ${yMid+6} L ${x2} ${yMid}`;
          pathL += ` L ${x1} ${yLo} L ${r1} ${yMid-18} L ${r2} ${yMid+24} L ${r3} ${yMid-14} L ${r4} ${yMid+12} L ${r5} ${yMid-6} L ${x2} ${yMid}`;
        } else {
          const tr = sg.fast ? 8 : 12;
          pathH += ` L ${x1} ${sg.dom ? yMid : yHi} L ${x1+tr} ${th} L ${x2} ${th}`;
          pathL += ` L ${x1} ${sg.dom ? yMid : yLo} L ${x1+tr} ${tl} L ${x2} ${tl}`;
        }
        labels += `<line x1="${x1}" y1="28" x2="${x1}" y2="205" stroke="#223b59" stroke-dasharray="3,3"/>`;
        labels += `<text x="${x1 + sg.w/2}" y="22" text-anchor="middle" fill="${sg.fast ? '#3ddbd9' : '#f2c18b'}" font-size="10.5" font-family="Consolas,monospace">${sg.lbl}</text>`;
        if (sg.fast) {
          const sx = x1 + sg.w * (sp / 100);
          const bad = ringFail && !sg.dom || tdcFail;
          markers += `<line x1="${sx.toFixed(1)}" y1="40" x2="${sx.toFixed(1)}" y2="196" stroke="${bad ? '#ff8585' : '#34d399'}" stroke-width="1.6" stroke-dasharray="4,2"/>`;
          markers += `<circle cx="${sx.toFixed(1)}" cy="${bad ? yMid-14 : th}" r="4.2" fill="${bad ? '#ff8585' : '#34d399'}"/>`;
        }
      });

      svg.innerHTML = gridLines(780, 230, 40, 30) +
        `<rect x="280" y="28" width="480" height="178" fill="rgba(61,219,217,0.05)"/>` +
        `<text x="150" y="219" text-anchor="middle" fill="#f2c18b" font-size="10.5">仲裁段 500 kbps (NBTP)</text>` +
        `<text x="510" y="219" text-anchor="middle" fill="#3ddbd9" font-size="10.5">数据段 ${rate} Mbps (DBTP + TDCR)</text>` +
        `<text x="8" y="${yHi+4}" fill="#66b5ff" font-size="9.5" font-family="Consolas">3.5V</text>` +
        `<text x="8" y="${yMid+4}" fill="#87a6c5" font-size="9.5" font-family="Consolas">2.5V</text>` +
        `<text x="8" y="${yLo+4}" fill="#a78bfa" font-size="9.5" font-family="Consolas">1.5V</text>` +
        labels +
        `<path d="${pathH}" fill="none" stroke="#66b5ff" stroke-width="2.4"/>` +
        `<path d="${pathL}" fill="none" stroke="#a78bfa" stroke-width="2.4"/>` +
        markers +
        `<text x="690" y="45" fill="#66b5ff" font-size="10" font-weight="700">CANH</text>` +
        `<text x="690" y="198" fill="#a78bfa" font-size="10" font-weight="700">CANL</text>`;

      kpi.innerHTML = `
        <div class="v4-kpi"><small>数据段单比特时长</small><strong>${bitNs} ns</strong></div>
        <div class="v4-kpi ${sp>=70&&sp<=85?'ok':'warn'}"><small>主采样点 (SP)</small><strong>${sp}% (${Math.round(bitNs*sp/100)} ns)</strong></div>
        <div class="v4-kpi ${tdcFail?'err':'ok'}"><small>次级采样点 (SSP)</small><strong>${cond==='notdc'?'未启用 TDC':Math.round(sspNs)+' ns (自动补偿)'}</strong></div>
        <div class="v4-kpi ${(tdcFail||ringFail)?'err':'ok'}"><small>总线误码判定</small><strong>${ringFail?'❌ 振铃击穿门限 → BusOff':tdcFail?'❌ 环路延迟>SP → Bit Error':'✅ 差分清晰零误码'}</strong></div>`;

      exp.className = "v4-explain" + ((tdcFail || ringFail) ? " err" : "");
      exp.innerHTML = ringFail
        ? "<strong>实测物理真相（缺 120Ω 终端）：</strong>显性（2V 差分）切回隐性（0V 差分）时能量无处吸收发生阻抗反射振铃，持续数十至上百纳秒，直接打穿 2/5 Mbps 的采样点门限！<strong>注意：TDC 无法修复物理振铃</strong>，必须先补齐双端 120Ω（万用表断电测 60Ω）或改用 ISO 11898-2:2024 SIC 收发器！"
        : tdcFail
          ? "<strong>实测物理真相（5 Mbps 忘开 TDC）：</strong>5 Mbps 单比特只有 200 ns，而收发器 TXD→总线→RXD 环路延迟常达 150 ns！若不开 TDC（<code>TDCR.TDC=1</code>），发送节点在 75%（150 ns）处采样自己的 RXD 时信号还没回来，必然自检报 <strong>Bit Error</strong> 导致 TEC 飙升进 BusOff！"
          : "<strong>合规状态：</strong>按 CiA 601-3 建议，数据段 ≥ 2 Mbps 时启用 <code>TDCR</code> 硬件环路延迟测量（从 FDF→res 下降沿起测），<code>SSP = Measured_Delay + TDCO</code>，配合 40/80 MHz 独立 <code>CAN_CLK</code> 与双端 120Ω 终端稳健运行。";
    }
    [rateEl, spEl, condEl].forEach((n) => n.addEventListener("input", draw));
    draw();
  }

  /* ==================== 2. c09: SPI 4 模式示波器 + PY25Q64HA-Auto JEDEC ID ==================== */
  function mountC09(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 物理波形剧场 · SPI 4 模式（CPOL/CPHA）示波器与 NOR Flash 0x9F 解码</h3>
        <span class="ev ds">SCB TRM / PY25Q64HA-Auto</span>
      </div>
      <p class="v4-wave-sub">车规片外 NOR Flash（如 <code>PY25Q64HA-Auto</code>）仅支持 <strong>SPI Mode 0 (0,0)</strong> 与 <strong>Mode 3 (1,1)</strong>，发送 <code>0x9F</code> 应读回 JEDEC ID <code>0x85 0x20 0x17</code>。切换主机模式观察采样沿错半拍如何把数据读成乱码！</p>
      <div class="v4-ctrl-grid">
        <label class="v4-ctrl-item">主机 SCB SPI 模式
          <select id="c09v4-mode">
            <option value="0" selected>Mode 0 (CPOL=0 空闲低, CPHA=0 上升沿采样) ✅</option>
            <option value="1">Mode 1 (CPOL=0 空闲低, CPHA=1 下降沿采样) ❌错配</option>
            <option value="2">Mode 2 (CPOL=1 空闲高, CPHA=0 下降沿采样) ❌错配</option>
            <option value="3">Mode 3 (CPOL=1 空闲高, CPHA=1 上升沿采样) ✅</option>
          </select>
        </label>
        <label class="v4-ctrl-item">观察字节
          <select id="c09v4-byte"><option value="0x9F">MOSI 发指令 0x9F (1001_1111)</option><option value="0x85" selected>MISO 收厂商ID 0x85 (1000_0101)</option></select>
        </label>
      </div>
      <div class="v4-scope"><svg id="c09v4-svg" viewBox="0 0 780 236" width="780" height="236"></svg></div>
      <div class="v4-kpi-row" id="c09v4-kpi"></div>
      <div class="v4-explain" id="c09v4-exp"></div>`;

    const svg = $(el, "#c09v4-svg"), modeEl = $(el, "#c09v4-mode"), byteEl = $(el, "#c09v4-byte"),
      kpi = $(el, "#c09v4-kpi"), exp = $(el, "#c09v4-exp");

    function draw() {
      const m = Number(modeEl.value), cpol = (m >> 1) & 1, cpha = m & 1;
      const val = parseInt(byteEl.value, 16);
      const bits = Array.from({ length: 8 }, (_, i) => (val >> (7 - i)) & 1);
      const ok = (m === 0 || m === 3); // PY25Q64HA samples on rising edge
      const x0 = 96, bw = 78;
      // CS path
      let cs = `M 40 30 L ${x0-18} 30 L ${x0-14} 52 L ${x0+8*bw+12} 52 L ${x0+8*bw+16} 30 L 760 30`;
      // SCLK path
      const yClkIdle = cpol ? 78 : 112, yClkAct = cpol ? 112 : 78;
      let clk = `M 40 ${yClkIdle} L ${x0} ${yClkIdle}`;
      let dat = `M 40 176 L ${x0-10} 176`;
      let sampLines = "", bitLbls = "";
      let sampledVal = 0;

      bits.forEach((b, i) => {
        const bx = x0 + i * bw, mid = bx + bw / 2, end = bx + bw;
        clk += ` L ${bx} ${yClkAct} L ${mid} ${yClkAct} L ${mid} ${yClkIdle} L ${end} ${yClkIdle}`;
        // Slave (Mode 0/3) drives data valid on rising edge (changes on falling edge)
        const yD = b ? 142 : 176;
        dat += ` L ${bx} ${yD} L ${end} ${yD}`;
        const sx = cpha === 0 ? bx + 2 : mid + 2; // sample edge: CPHA=0 first edge, CPHA=1 second edge
        const isRisingEdge = (cpol === 0 && cpha === 0) || (cpol === 1 && cpha === 1);
        const readBit = isRisingEdge ? b : (i < 7 ? bits[i + 1] : 0);
        sampledVal = (sampledVal << 1) | readBit;
        sampLines += `<line x1="${sx}" y1="68" x2="${sx}" y2="200" stroke="${ok?'#34d399':'#ff8585'}" stroke-width="1.6" stroke-dasharray="4,2"/>`;
        sampLines += `<circle cx="${sx}" cy="${yD}" r="4" fill="${ok?'#34d399':'#ff8585'}"/>`;
        bitLbls += `<text x="${bx+bw/2}" y="216" text-anchor="middle" fill="${ok?'#edf6ff':'#ff9d9d'}" font-size="11" font-family="Consolas">b${7-i}=${readBit}</text>`;
      });
      clk += ` L 760 ${yClkIdle}`;
      dat += ` L 760 176`;

      svg.innerHTML = gridLines(780, 236, 39, 32) +
        `<text x="12" y="45" fill="#f2c18b" font-size="11" font-weight="700" font-family="Consolas">/CS</text>` +
        `<text x="12" y="100" fill="#3ddbd9" font-size="11" font-weight="700" font-family="Consolas">SCLK</text>` +
        `<text x="12" y="164" fill="#66b5ff" font-size="11" font-weight="700" font-family="Consolas">DATA</text>` +
        `<path d="${cs}" fill="none" stroke="#f2c18b" stroke-width="2.2"/>` +
        `<path d="${clk}" fill="none" stroke="#3ddbd9" stroke-width="2.4"/>` +
        `<path d="${dat}" fill="none" stroke="#66b5ff" stroke-width="2.4"/>` +
        sampLines + bitLbls;

      const hexStr = "0x" + sampledVal.toString(16).toUpperCase().padStart(2, "0");
      kpi.innerHTML = `
        <div class="v4-kpi"><small>时钟极性 / 相位</small><strong>CPOL=${cpol}, CPHA=${cpha}</strong></div>
        <div class="v4-kpi"><small>主机实际采样沿</small><strong>${((cpol===0&&cpha===0)||(cpol===1&&cpha===1))?'上升沿 ↑':'下降沿 ↓'}</strong></div>
        <div class="v4-kpi"><small>期望真实字节</small><strong>${byteEl.value}</strong></div>
        <div class="v4-kpi ${ok?'ok':'err'}"><small>主机采样解码结果</small><strong>${hexStr} ${ok?'(精准命中 ✓)':'(错位乱码 ✗)'}</strong></div>`;
      exp.className = "v4-explain" + (ok ? "" : " err");
      exp.innerHTML = ok
        ? "<strong>采样沿完全匹配！</strong>Mode 0 与 Mode 3 的共同点是都在 <strong>SCLK 上升沿采样、下降沿切换数据</strong>，完美契合车规 NOR Flash（PY25Q64HA-Auto `0x9F` → `85 20 17`）与常见车规 SBC（如 TCAN2451-Q1 SPI）时序。"
        : "<strong>采样沿错拍半个周期！</strong>你在从机正在翻转变稳的下降沿去强行采样，数据立刻发生整体左移/抖动错码（例如把 `0x85` 读成 `" + hexStr + "`）。工位排障口诀：SPI 读 ID 全 `0xFF`/`0x00` 先查 `/CS` 与连线，读出“差一位的怪数”必查 `CPOL/CPHA`！";
    }
    modeEl.addEventListener("change", draw);
    byteEl.addEventListener("change", draw);
    draw();
  }

  /* ==================== 3. c11: TCPWM 互补输出 + 死区插入 + 直通炸管 ==================== */
  function mountC11(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 物理波形剧场 · TCPWM 互补 PWM + 死区插入（DT）与桥臂直通预警示波器</h3>
        <span class="ev ds">AN220224 · PWM_DT 模式</span>
      </div>
      <p class="v4-wave-sub">把死区 <code>DT</code> 拖到 <strong>0 ns</strong>，亲眼看到物理 MOSFET 关断延迟（~120 ns）如何引发上下桥臂同时导通的 <strong>Shoot-Through 直通短路电流尖峰</strong>！</p>
      <div class="v4-ctrl-grid">
        <label class="v4-ctrl-item">占空比 <input type="range" id="c11v4-duty" min="20" max="80" value="50"><code id="c11v4-dutyv">50%</code></label>
        <label class="v4-ctrl-item">硬件死区 DT <input type="range" id="c11v4-dt" min="0" max="600" step="50" value="300"><code id="c11v4-dtv">300 ns</code></label>
        <label class="v4-ctrl-item">MOS 关断拖尾 <code style="color:#f2c18b">120 ns (物理固有)</code></label>
      </div>
      <div class="v4-scope"><svg id="c11v4-svg" viewBox="0 0 780 230" width="780" height="230"></svg></div>
      <div class="v4-kpi-row" id="c11v4-kpi"></div>
      <div class="v4-explain" id="c11v4-exp"></div>`;

    const svg = $(el, "#c11v4-svg"), dutyEl = $(el, "#c11v4-duty"), dtEl = $(el, "#c11v4-dt"),
      dutyV = $(el, "#c11v4-dutyv"), dtV = $(el, "#c11v4-dtv"), kpi = $(el, "#c11v4-kpi"), exp = $(el, "#c11v4-exp");

    function draw() {
      const duty = Number(dutyEl.value), dtNs = Number(dtEl.value);
      dutyV.textContent = duty + "%";
      dtV.textContent = dtNs + " ns";
      const mosOffNs = 120;
      const danger = dtNs < mosOffNs;
      const periodPx = 320, xStart = 76;
      const dtPx = Math.round(dtNs * 0.08);
      const hiW = Math.round(periodPx * duty / 100);

      let hiPath = `M 54 88`, loPath = `M 54 148`, zones = "";
      for (let k = 0; k < 2; k++) {
        const bx = xStart + k * periodPx;
        const on1 = bx + dtPx, off1 = bx + hiW;
        const on2 = off1 + dtPx, off2 = bx + periodPx;
        hiPath += ` L ${on1} 88 L ${on1} 42 L ${off1} 42 L ${off1} 88 L ${off2} 88`;
        loPath += ` L ${bx} 186 L ${on2} 186 L ${on2} 140 L ${off2} 140 L ${off2} 186`;
        if (dtPx > 0) {
          zones += `<rect x="${bx}" y="30" width="${dtPx}" height="170" fill="${danger?'rgba(255,133,133,0.22)':'rgba(52,211,153,0.16)'}"/>`;
          zones += `<rect x="${off1}" y="30" width="${dtPx}" height="170" fill="${danger?'rgba(255,133,133,0.22)':'rgba(52,211,153,0.16)'}"/>`;
        } else {
          zones += `<rect x="${bx-8}" y="30" width="16" height="170" fill="rgba(255,90,90,0.36)"/>`;
          zones += `<rect x="${off1-8}" y="30" width="16" height="170" fill="rgba(255,90,90,0.36)"/>`;
          zones += `<text x="${off1}" y="22" text-anchor="middle" fill="#ff8585" font-size="10.5" font-weight="700">⚡直通短路!</text>`;
        }
      }
      const clk80Ticks = Math.round(dtNs * 0.08); // at 80 MHz = 12.5 ns/tick
      svg.innerHTML = gridLines(780, 230, 40, 32) + zones +
        `<text x="10" y="68" fill="#3ddbd9" font-size="11" font-weight="700" font-family="Consolas">LINE</text>` +
        `<text x="10" y="168" fill="#a78bfa" font-size="11" font-weight="700" font-family="Consolas">COMPL</text>` +
        `<path d="${hiPath}" fill="none" stroke="#3ddbd9" stroke-width="2.6"/>` +
        `<path d="${loPath}" fill="none" stroke="#a78bfa" stroke-width="2.6"/>` +
        `<text x="400" y="218" text-anchor="middle" fill="${danger?'#ff8585':'#34d399'}" font-size="11" font-family="Consolas">${danger ? '⚠ 死区 < MOS 关断拖尾 (120 ns)，母线 VCC→GND 瞬间直通炸管！' : '✅ 硬件 DT 自动推迟两路上升沿，安全裕量 = +' + (dtNs - mosOffNs) + ' ns'}</text>`;

      kpi.innerHTML = `
        <div class="v4-kpi"><small>占空比 / 周期</small><strong>${duty}% (20 kHz)</strong></div>
        <div class="v4-kpi"><small>DT 寄存器值 (@80MHz)</small><strong>${clk80Ticks} ticks (${dtNs} ns)</strong></div>
        <div class="v4-kpi ${danger?'err':'ok'}"><small>相对 MOS 关断裕量</small><strong>${dtNs - mosOffNs >= 0 ? '+' : ''}${dtNs - mosOffNs} ns</strong></div>
        <div class="v4-kpi ${danger?'err':'ok'}"><small>半桥功率级状态</small><strong>${danger?'❌ 桥臂直通炸管风险!':'✅ 硬件互补防直通安全'}</strong></div>`;
      exp.className = "v4-explain" + (danger ? " err" : "");
      exp.innerHTML = danger
        ? "<strong>为什么软件延时救不了场？</strong>一旦发生中断抢占或 CPU 跑飞，软件改 IO 的间隔会漂移。CYT2BL 的 TCPWM <code>PWM_DT</code> 模式由纯硬件 <code>DT</code> 寄存器（<code>DT_LINE_OUT_L</code> / <code>DT_LINE_COMPL_OUT</code>）在上升沿强制插入不可旁路的非重叠死区，与 CPU 负载完全解耦！"
        : "<strong>硬件防护生效：</strong>标准通道使用对称死区 <code>DT_LINE_OUT_L</code>，高级电机控制通道还可独立配置上下管非对称死区，精准匹配不同功率管的开关拖尾特性。";
    }
    dutyEl.addEventListener("input", draw);
    dtEl.addEventListener("input", draw);
    draw();
  }

  /* ==================== 4. c12: SAR ADC RC 建立示波器 + 12-bit 逐次逼近天平 ==================== */
  function mountC12(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 物理波形剧场 · SAR ADC 采样保持 RC 充电示波器 + 12-bit 逐次逼近天平</h3>
        <span class="ev ds">AN219755 · 精确 RC 公式</span>
      </div>
      <p class="v4-wave-sub">拖动外部信号源电阻 <code>R_EXT</code>（如电池分压 20 kΩ）与采样周期 <code>SAMPLE_TIME</code>，实时查看采保电容充不满引起的 <strong>LSB 精度跌落</strong> 与 12 拍二分逼近过程！</p>
      <div class="v4-ctrl-grid">
        <label class="v4-ctrl-item">外部源阻 R_EXT <input type="range" id="c12v4-rext" min="1" max="50" value="20"><code id="c12v4-rextv">20 kΩ</code></label>
        <label class="v4-ctrl-item">SAMPLE_TIME (拍) <input type="range" id="c12v4-st" min="4" max="40" value="8"><code id="c12v4-stv">8 拍</code></label>
        <label class="v4-ctrl-item">目标输入 V_in <input type="range" id="c12v4-vin" min="0.5" max="3.0" step="0.1" value="2.2"><code id="c12v4-vinv">2.2 V</code></label>
      </div>
      <div class="v4-scope"><svg id="c12v4-svg" viewBox="0 0 780 226" width="780" height="226"></svg></div>
      <div class="v4-kpi-row" id="c12v4-kpi"></div>
      <div class="v4-explain" id="c12v4-exp"></div>`;

    const svg = $(el, "#c12v4-svg"), rEl = $(el, "#c12v4-rext"), stEl = $(el, "#c12v4-st"), vEl = $(el, "#c12v4-vin"),
      rV = $(el, "#c12v4-rextv"), stV = $(el, "#c12v4-stv"), vV = $(el, "#c12v4-vinv"), kpi = $(el, "#c12v4-kpi"), exp = $(el, "#c12v4-exp");

    function draw() {
      const rExtK = Number(rEl.value), stCycles = Number(stEl.value), vin = Number(vEl.value);
      rV.textContent = rExtK + " kΩ"; stV.textContent = stCycles + " 拍"; vV.textContent = vin.toFixed(1) + " V";
      // AN219755 model: C_VIN=5pF, R_VIN=2k, C_IN=5pF, f_SAR=20MHz (50ns/cycle), K=ln(8192)=9.01
      const cVin = 5e-12, rVin = 2000, cIn = 5e-12, rExt = rExtK * 1000;
      const tau = cVin * (rVin + rExt) + cIn * rExt; // seconds
      const tReqNs = Math.round(9.01 * tau * 1e9);
      const tActualNs = stCycles * 50; // 20 MHz SAR clk = 50 ns/cycle
      const settledRatio = 1 - Math.exp(-tActualNs * 1e-9 / tau);
      const vSampled = vin * settledRatio;
      const errLsb = Math.round((vin - vSampled) / (3.3 / 4096) * 10) / 10;
      const codeIdeal = Math.round(vin / 3.3 * 4095);
      const codeMeas = Math.round(vSampled / 3.3 * 4095);
      const ok = errLsb <= 0.5;

      // Left panel (x: 44..380): RC charging curve
      const x0 = 50, x1 = 370, yBot = 192, yTop = 44;
      const yTarget = yBot - (vin / 3.3) * (yBot - yTop);
      let rcPath = `M ${x0} ${yBot}`;
      const maxNs = 2200;
      for (let i = 1; i <= 80; i++) {
        const tNs = (i / 80) * maxNs;
        const v = vin * (1 - Math.exp(-tNs * 1e-9 / tau));
        const px = x0 + (tNs / maxNs) * (x1 - x0);
        const py = yBot - (v / 3.3) * (yBot - yTop);
        rcPath += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      const sx = Math.min(x1, x0 + (tActualNs / maxNs) * (x1 - x0));
      const sy = yBot - (vSampled / 3.3) * (yBot - yTop);

      // Right panel (x: 420..760): 12-bit SAR binary search staircase
      let sarPath = "", dac = 0, step = 1.65;
      for (let b = 0; b < 12; b++) {
        const bx = 426 + b * 27;
        const trial = dac + step;
        const keep = vSampled >= trial;
        if (keep) dac = trial;
        const py = yBot - (dac / 3.3) * (yBot - yTop);
        sarPath += (b === 0 ? `M ${bx} ${py.toFixed(1)}` : ` L ${bx} ${py.toFixed(1)}`) + ` L ${bx+27} ${py.toFixed(1)}`;
        step /= 2;
      }

      svg.innerHTML = gridLines(780, 226, 40, 32) +
        `<text x="210" y="22" text-anchor="middle" fill="#3ddbd9" font-size="11.5" font-weight="700">① 采保电容 RC 充电曲线 (τ=${Math.round(tau*1e9)} ns)</text>` +
        `<text x="590" y="22" text-anchor="middle" fill="#a78bfa" font-size="11.5" font-weight="700">② 12-bit SAR 逐次逼近二分天平</text>` +
        `<line x1="${x0}" y1="${yTarget.toFixed(1)}" x2="${x1}" y2="${yTarget.toFixed(1)}" stroke="#f2c18b" stroke-dasharray="4,3"/>` +
        `<path d="${rcPath}" fill="none" stroke="#3ddbd9" stroke-width="2.5"/>` +
        `<line x1="${sx.toFixed(1)}" y1="36" x2="${sx.toFixed(1)}" y2="${yBot}" stroke="${ok?'#34d399':'#ff8585'}" stroke-width="1.8" stroke-dasharray="4,2"/>` +
        `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="5" fill="${ok?'#34d399':'#ff8585'}"/>` +
        `<text x="${Math.min(300, sx+6).toFixed(1)}" y="${Math.max(52, sy-6).toFixed(1)}" fill="${ok?'#34d399':'#ff8585'}" font-size="10.5" font-family="Consolas">采样时刻 ${tActualNs}ns</text>` +
        `<line x1="426" y1="${yTarget.toFixed(1)}" x2="750" y2="${yTarget.toFixed(1)}" stroke="#f2c18b" stroke-dasharray="4,3"/>` +
        `<path d="${sarPath}" fill="none" stroke="#a78bfa" stroke-width="2.5"/>` +
        `<text x="210" y="214" text-anchor="middle" fill="#87a6c5" font-size="10">需 ≥ ${tReqNs} ns (≥ ${Math.ceil(tReqNs/50)} 拍 @20MHz) 才能达 ±0.5 LSB</text>` +
        `<text x="590" y="214" text-anchor="middle" fill="#87a6c5" font-size="10">理想码 ${codeIdeal} vs 实测码 ${codeMeas} (偏差 -${errLsb} LSB)</text>`;

      kpi.innerHTML = `
        <div class="v4-kpi"><small>AN219755 最小采样时间</small><strong>${tReqNs} ns (${Math.ceil(tReqNs/50)} 拍)</strong></div>
        <div class="v4-kpi"><small>当前配置采样时间</small><strong>${tActualNs} ns (${stCycles} 拍)</strong></div>
        <div class="v4-kpi ${ok?'ok':'err'}"><small>充电不足误差</small><strong>-${errLsb} LSB</strong></div>
        <div class="v4-kpi ${ok?'ok':'err'}"><small>ADC 精度判定</small><strong>${ok?'✅ 收敛至 ≤ 0.5 LSB':'❌ 采保没充满 → 读值偏低!'}</strong></div>`;
      exp.className = "v4-explain" + (ok ? "" : " err");
      exp.innerHTML = ok
        ? "<strong>精度达标！</strong>满足 AN219755 公式 $t_{\\text{SAMPLE}} > 9.0 \\times [C_{\\text{VIN}}(R_{\\text{VIN}}+R_{\\text{EXT}})+C_{\\text{IN}}R_{\\text{EXT}}]$，把 <code>PASSx_SARy_CHz_SAMPLE_CTL.SAMPLE_TIME</code> 设为 ≥ " + Math.ceil(tReqNs / 50) + " 拍即可消除高阻分压衰减。"
        : "<strong>高阻分压采不准的真相！</strong>外部源阻高达 " + rExtK + " kΩ 时，采保电容在 " + tActualNs + " ns 内根本充不到目标电压，导致 ADC 读数系统性偏低 " + errLsb + " LSB（甚至把上一通道残压串扰过来）。立刻把 <code>SAMPLE_TIME</code> 调大至 ≥ " + Math.ceil(tReqNs / 50) + " 拍或在前端加电压跟随器！";
    }
    [rEl, stEl, vEl].forEach((n) => n.addEventListener("input", draw));
    draw();
  }

  /* ==================== 5. c13: P-DMA 1D/2D 描述符链表与 Ping-Pong 双缓冲 ==================== */
  function mountC13(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 硬件搬运剧场 · P-DMA 描述符链表与 Ping-Pong 零丢帧双缓冲</h3>
        <span class="ev ds">AN220191 · DESCR_NEXT_PTR</span>
      </div>
      <p class="v4-wave-sub">点击“触发一次硬件搬运”或开启自动运行：看 P-DMA 如何在 <strong>CPU 占用 0%</strong> 的情况下沿 <code>DESCR_NEXT_PTR</code> 环形自连，在 Ping 与 Pong 两块 SRAM 缓冲间无缝乒乓切换！</p>
      <div class="v4-ctrl-grid">
        <button type="button" id="c13v4-step" class="v3-btn primary">⚡ 触发下一拍 Trigger</button>
        <button type="button" id="c13v4-auto" class="v3-btn">▶ 自动连续搬运</button>
        <button type="button" id="c13v4-rst" class="v3-btn">重置链表</button>
      </div>
      <div class="v4-scope"><svg id="c13v4-svg" viewBox="0 0 780 216" width="780" height="216"></svg></div>
      <div class="v4-kpi-row" id="c13v4-kpi"></div>
      <div class="v4-explain" id="c13v4-exp"></div>`;

    const svg = $(el, "#c13v4-svg"), kpi = $(el, "#c13v4-kpi"), exp = $(el, "#c13v4-exp");
    let step = 0, timer = null;

    function draw() {
      const activeDesc = Math.floor(step / 4) % 2; // 0=Ping, 1=Pong
      const xIdx = step % 4;
      const doneCount = Math.floor(step / 4);
      const pingFill = activeDesc === 0 ? xIdx + 1 : 4;
      const pongFill = activeDesc === 1 ? xIdx + 1 : (doneCount > 0 ? 4 : 0);

      let cellsPing = "", cellsPong = "";
      for (let i = 0; i < 4; i++) {
        cellsPing += `<rect x="${490+i*64}" y="42" width="56" height="34" rx="5" fill="${i<pingFill?(activeDesc===0?'#154c54':'#184d3b'):'#0d1a2c'}" stroke="${activeDesc===0&&i===xIdx?'#3ddbd9':'#315274'}"/>` +
          `<text x="${518+i*64}" y="63" text-anchor="middle" fill="#edf6ff" font-size="10.5" font-family="Consolas">${i<pingFill?'D'+((doneCount*4+i)%99):'--'}</text>`;
        cellsPong += `<rect x="${490+i*64}" y="136" width="56" height="34" rx="5" fill="${i<pongFill?(activeDesc===1?'#3b2b63':'#184d3b'):'#0d1a2c'}" stroke="${activeDesc===1&&i===xIdx?'#a78bfa':'#315274'}"/>` +
          `<text x="${518+i*64}" y="157" text-anchor="middle" fill="#edf6ff" font-size="10.5" font-family="Consolas">${i<pongFill?'D'+((doneCount*4+i)%99):'--'}</text>`;
      }

      svg.innerHTML = gridLines(780, 216, 40, 32) +
        `<rect x="20" y="72" width="132" height="72" rx="9" fill="#13263d" stroke="#f2c18b" stroke-width="1.8"/>` +
        `<text x="86" y="102" text-anchor="middle" fill="#edf6ff" font-size="12" font-weight="700">ADC / SPI FIFO</text>` +
        `<text x="86" y="122" text-anchor="middle" fill="#f2c18b" font-size="10" font-family="Consolas">tr_out 硬件触发</text>` +
        `<rect x="210" y="34" width="196" height="62" rx="9" fill="${activeDesc===0?'#14374a':'#112136'}" stroke="${activeDesc===0?'#3ddbd9':'#365578'}" stroke-width="2"/>` +
        `<text x="308" y="57" text-anchor="middle" fill="#edf6ff" font-size="11.5" font-weight="700">Descriptor 0 (Ping)</text>` +
        `<text x="308" y="75" text-anchor="middle" fill="#3ddbd9" font-size="9.8" font-family="Consolas">X_CNT=${activeDesc===0?xIdx+1:4}/4 → NEXT=Desc1</text>` +
        `<rect x="210" y="126" width="196" height="62" rx="9" fill="${activeDesc===1?'#2a204d':'#112136'}" stroke="${activeDesc===1?'#a78bfa':'#365578'}" stroke-width="2"/>` +
        `<text x="308" y="149" text-anchor="middle" fill="#edf6ff" font-size="11.5" font-weight="700">Descriptor 1 (Pong)</text>` +
        `<text x="308" y="167" text-anchor="middle" fill="#a78bfa" font-size="9.8" font-family="Consolas">X_CNT=${activeDesc===1?xIdx+1:0}/4 → NEXT=Desc0</text>` +
        `<path d="M 152 108 L 208 ${activeDesc===0?65:157}" fill="none" stroke="#f2c18b" stroke-width="2.4"/>` +
        `<path d="M 406 ${activeDesc===0?65:157} L 486 ${activeDesc===0?59:153}" fill="none" stroke="${activeDesc===0?'#3ddbd9':'#a78bfa'}" stroke-width="2.6"/>` +
        `<path d="M 308 96 L 308 124" fill="none" stroke="#34d399" stroke-width="1.6" stroke-dasharray="3,2"/>` +
        `<text x="615" y="30" text-anchor="middle" fill="#3ddbd9" font-size="11" font-weight="700">SRAM Ping 缓冲 (${activeDesc===0?'DMA写入中':'CPU安全处理中 ✓'})</text>` +
        `<text x="615" y="124" text-anchor="middle" fill="#a78bfa" font-size="11" font-weight="700">SRAM Pong 缓冲 (${activeDesc===1?'DMA写入中':'CPU安全处理中 ✓'})</text>` +
        cellsPing + cellsPong;

      kpi.innerHTML = `
        <div class="v4-kpi ok"><small>当前激活描述符</small><strong>${activeDesc===0?'Descriptor 0 (Ping)':'Descriptor 1 (Pong)'}</strong></div>
        <div class="v4-kpi"><small>当前 X_COUNT 步进</small><strong>${xIdx+1} / 4</strong></div>
        <div class="v4-kpi"><small>已完成整块切换</small><strong>${doneCount} 次 (零丢帧)</strong></div>
        <div class="v4-kpi ok"><small>CPU 搬运开销</small><strong>0% (仅满块收 1 次中断)</strong></div>`;
      exp.innerHTML = "<strong>Ping-Pong 精髓：</strong>Descriptor 0 的 <code>DESCR_NEXT_PTR</code> 指向 Descriptor 1，Descriptor 1 又指回 Descriptor 0。DMA 填满 Ping 瞬间硬件自动无缝切向 Pong 并触发一次完成中断，CPU 从容处理 Ping 里的整块数据——绝不会出现单缓冲边写边读的数据撕裂！";
    }
    $(el, "#c13v4-step").onclick = () => { step++; draw(); };
    $(el, "#c13v4-rst").onclick = () => { clearInterval(timer); timer = null; step = 0; draw(); };
    $(el, "#c13v4-auto").onclick = (e) => {
      if (timer) { clearInterval(timer); timer = null; e.target.textContent = "▶ 自动连续搬运"; return; }
      e.target.textContent = "⏸ 暂停搬运";
      timer = setInterval(() => { step++; draw(); }, REDUCED ? 900 : 480);
    };
    draw();
  }

  /* ==================== 6. c14: 四级低功耗电流对数示波器 (AN220222) ==================== */
  function mountC14(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 物理波形剧场 · Active / Sleep / DeepSleep / Hibernate 电流阶跃示波器</h3>
        <span class="ev ds">AN220222 · 实测级功耗数量级</span>
      </div>
      <p class="v4-wave-sub">切换不同低功耗场景，观察功耗从 <strong>35 mA → 6 mA → 38 µA → 4 µA</strong> 跨越 4 个数量级的对数电流曲线，以及唤醒时间与状态保持代价！</p>
      <div class="v4-ctrl-grid">
        <button type="button" class="v3-btn primary" data-m="active">Active (160 MHz)</button>
        <button type="button" class="v3-btn" data-m="sleep">Sleep (WFI 停核)</button>
        <button type="button" class="v3-btn" data-m="deepsleep">DeepSleep (留 SRAM)</button>
        <button type="button" class="v3-btn" data-m="hibernate">Hibernate (IO 冻结)</button>
      </div>
      <div class="v4-scope"><svg id="c14v4-svg" viewBox="0 0 780 216" width="780" height="216"></svg></div>
      <div class="v4-kpi-row" id="c14v4-kpi"></div>
      <div class="v4-explain" id="c14v4-exp"></div>`;

    const svg = $(el, "#c14v4-svg"), kpi = $(el, "#c14v4-kpi"), exp = $(el, "#c14v4-exp");
    const MODES = {
      active: { i: "≈ 35 mA", y: 42, wake: "0 µs (运行中)", sram: "全保持", io: "全活动", col: "#ff8585",
        desc: "<strong>Active 模式：</strong>CM0+、CM4F (160 MHz)、PLL、Flash、全部外设供电全开。整车行驶工况主力模式，但在停车休眠时若忘关外设将把 12V 蓄电池几天放亏！" },
      sleep: { i: "≈ 6 mA", y: 84, wake: "< 1 µs (任意 IRQ)", sram: "全保持", io: "全活动", col: "#f2c18b",
        desc: "<strong>Sleep 模式（执行 WFI/WFE）：</strong>仅暂停 CPU 取指，高频时钟与 CAN/TCPWM/DMA 照常运转。适合空闲任务短暂节电，任意中断微秒级无缝继续执行。" },
      deepsleep: { i: "≈ 38 µA", y: 142, wake: "≥ 40 µs (AN220222)", sram: "可配保留", io: "支持 GPIO/CAN 唤醒", col: "#3ddbd9",
        desc: "<strong>DeepSleep 模式：</strong>关闭高频时钟（ECO/PLL）与主高速域，仅留 ILO (32 kHz)、RTC/WDT 与选定 SRAM 保持供电。车规休眠最常用主力模式——切入前<strong>务必先关闭时钟监视器 CSV</strong>，否则唤醒瞬间触发假时钟故障复位！" },
      hibernate: { i: "≈ 4 µA", y: 184, wake: "80–2600 µs (经复位!)", sram: "丢失 (仅留少量备份)", io: "硬件冻结锁存", col: "#34d399",
        desc: "<strong>Hibernate 极低功耗模式：</strong>几乎全片断电，I/O 状态被硬件锁存防漏电；由专用 WAKEUP 引脚或 RTC 唤醒时会<strong>走一次复位流程</strong>（FAST_BOOT@100MHz 约 80 µs，常规 50MHz 约 2.6 ms），软件启动后必须手动解除 I/O 冻结！" }
    };

    function draw(key) {
      el.querySelectorAll("[data-m]").forEach((b) => b.classList.toggle("primary", b.dataset.m === key));
      const m = MODES[key];
      // Show transition waveform: Active -> Target Mode -> Wakeup spike -> Active
      const path = `M 64 42 L 190 42 L 210 ${m.y} L 530 ${m.y} L 542 32 L 558 42 L 748 42`;
      svg.innerHTML = gridLines(780, 216, 48, 34) +
        `<text x="10" y="46" fill="#ff8585" font-size="10" font-family="Consolas">100 mA</text>` +
        `<text x="10" y="88" fill="#f2c18b" font-size="10" font-family="Consolas">10 mA</text>` +
        `<text x="10" y="146" fill="#3ddbd9" font-size="10" font-family="Consolas">100 µA</text>` +
        `<text x="10" y="188" fill="#34d399" font-size="10" font-family="Consolas">1 µA</text>` +
        `<rect x="210" y="24" width="320" height="176" fill="rgba(61,219,217,0.06)"/>` +
        `<path d="${path}" fill="none" stroke="${m.col}" stroke-width="3"/>` +
        `<text x="126" y="30" text-anchor="middle" fill="#a9c4dd" font-size="10.5">Active 运行</text>` +
        `<text x="370" y="${Math.max(36, m.y-10)}" text-anchor="middle" fill="${m.col}" font-size="12" font-weight="700">${key.toUpperCase()} (${m.i})</text>` +
        `<text x="580" y="26" fill="#f2c18b" font-size="10">⚡ 唤醒充电尖峰 (${m.wake})</text>`;

      kpi.innerHTML = `
        <div class="v4-kpi ok"><small>典型数量级电流</small><strong>${m.i}</strong></div>
        <div class="v4-kpi"><small>唤醒恢复时间</small><strong>${m.wake}</strong></div>
        <div class="v4-kpi"><small>SRAM 保持能力</small><strong>${m.sram}</strong></div>
        <div class="v4-kpi"><small>引脚 I/O 状态</small><strong>${m.io}</strong></div>`;
      exp.innerHTML = m.desc;
    }
    el.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => draw(b.dataset.m));
    draw("deepsleep");
  }

  /* ==================== 7. a03: CAN PDU 四级封装传送带 ==================== */
  function mountA03(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 协议封装剧场 · AUTOSAR CAN 信号 → I-PDU → L-PDU → MRAM 四级传送带</h3>
        <span class="ev ds">AUTOSAR R22-11 Com / CanIf</span>
      </div>
      <p class="v4-wave-sub">输入车速信号值并切换 Classic CAN (8B) / CAN FD (64B)，追踪一个 16-bit 物理信号如何逐层打包进 CYT2BL Message RAM 物理发送缓冲！</p>
      <div class="v4-ctrl-grid">
        <label class="v4-ctrl-item">车速信号 (km/h) <input type="range" id="a03v4-spd" min="0" max="240" value="120"><code id="a03v4-spdv">120</code></label>
        <label class="v4-ctrl-item">帧格式
          <select id="a03v4-fmt"><option value="classic">Classic CAN (DLC=8, 8 字节)</option><option value="fd" selected>CAN FD (DLC=12, 24 字节 + BRS)</option></select>
        </label>
        <label class="v4-ctrl-item">字节序
          <select id="a03v4-end"><option value="mot" selected>Motorola (大端 Big-Endian)</option><option value="int">Intel (小端 Little-Endian)</option></select>
        </label>
      </div>
      <div class="v4-node-grid" id="a03v4-pipe"></div>
      <div class="v4-explain" id="a03v4-exp"></div>`;

    const spdEl = $(el, "#a03v4-spd"), spdV = $(el, "#a03v4-spdv"), fmtEl = $(el, "#a03v4-fmt"),
      endEl = $(el, "#a03v4-end"), pipe = $(el, "#a03v4-pipe"), exp = $(el, "#a03v4-exp");

    function draw() {
      const spd = Number(spdEl.value), raw = spd * 10; // factor 0.1
      spdV.textContent = spd + " km/h";
      const hi = ((raw >> 8) & 0xFF).toString(16).toUpperCase().padStart(2, "0");
      const lo = (raw & 0xFF).toString(16).toUpperCase().padStart(2, "0");
      const bytes = endEl.value === "mot" ? `${hi} ${lo}` : `${lo} ${hi}`;
      const isFd = fmtEl.value === "fd";
      const canId = isFd ? "0x4000_0210 (bit30=FD)" : "0x0000_0210 (标准11位)";

      pipe.innerHTML = `
        <div class="v4-node active"><strong>① SW-C / Com 信号层</strong><br><code>VehSpd = ${spd} km/h</code><br>原始整数 Raw = <code>0x${hi}${lo}</code> (${raw})</div>
        <div class="v4-node active"><strong>② PduR I-PDU 载荷</strong><br>写入 Byte[2..3] = <code>${bytes}</code><br>未用字节补 <code>0xAA</code> Padding</div>
        <div class="v4-node active"><strong>③ CanIf L-PDU 封头</strong><br>绑定 <code>CanId=${canId}</code><br>映射至硬件句柄 <code>HTH_0</code></div>
        <div class="v4-node ok"><strong>④ CYT2BL MRAM TxBuf</strong><br>T0=ID | T1=<code>${isFd?'FDF=1 BRS=1 DLC=12':'FDF=0 DLC=8'}</code><br>置位 <code>TXBAR[0]=1</code> 发往总线!</div>`;
      exp.innerHTML = `<strong>一眼避坑：</strong>AUTOSAR <code>CanIf</code> 通过 <code>CanId</code> 最高位 <strong>bit30=1</strong> 区分 CAN FD 帧（例如把标准帧 <code>0x210</code> 写成 <code>0x4000_0210</code>）！且字节序（Motorola 大端 vs Intel 小端）必须在 DBC 与 <code>Com</code> 配置中完全一致，否则 <code>${hi} ${lo}</code> 会被对端解反成天价车速！`;
    }
    [spdEl, fmtEl, endEl].forEach((n) => n.addEventListener("input", draw));
    draw();
  }

  /* ==================== 8. a05: Fee 磨损均衡 + SBC 窗口看门狗联合剧场 ==================== */
  function mountA05(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 存储与安全联动剧场 · Fee WorkFlash 磨损均衡 + 外部 SBC 窗口看门狗</h3>
        <span class="ev ds">AUTOSAR Fee / TCAN2451-Q1 架构</span>
      </div>
      <p class="v4-wave-sub">① 连续点击“写入 NvM Block”观察 Fee 怎么只追加不原地擦除，满扇区后自动搬迁到备用扇区均衡寿命；② 拖动喂狗时间观察 SBC <strong>闭窗抢喂</strong>与<strong>开窗超时</strong>双红线！</p>
      <div class="v4-ctrl-grid">
        <button type="button" id="a05v4-wr" class="v3-btn primary">✍ 写入一次 NvM Block</button>
        <button type="button" id="a05v4-rst" class="v3-btn">重置扇区</button>
        <label class="v4-ctrl-item">SBC 喂狗时刻 (周期 60ms) <input type="range" id="a05v4-wd" min="5" max="75" value="42"><code id="a05v4-wdv">42 ms</code></label>
      </div>
      <div class="v4-scope"><svg id="a05v4-svg" viewBox="0 0 780 214" width="780" height="214"></svg></div>
      <div class="v4-kpi-row" id="a05v4-kpi"></div>
      <div class="v4-explain" id="a05v4-exp"></div>`;

    const svg = $(el, "#a05v4-svg"), wdEl = $(el, "#a05v4-wd"), wdV = $(el, "#a05v4-wdv"),
      kpi = $(el, "#a05v4-kpi"), exp = $(el, "#a05v4-exp");
    let activeSec = 0, used = 2, erase0 = 1, erase1 = 1, totalWr = 2;

    function draw() {
      const tFeed = Number(wdEl.value);
      wdV.textContent = tFeed + " ms";
      const wdClosed = tFeed < 30, wdLate = tFeed > 60, wdOk = !wdClosed && !wdLate;

      let s0 = "", s1 = "";
      for (let i = 0; i < 6; i++) {
        const f0 = activeSec === 0 && i < used, f1 = activeSec === 1 && i < used;
        s0 += `<rect x="${44+i*52}" y="44" width="46" height="32" rx="4" fill="${f0?(i===used-1?'#1a5c5e':'#1a3550'):'#0c1828'}" stroke="${f0?'#3ddbd9':'#2c4868'}"/>` +
          `<text x="${67+i*52}" y="64" text-anchor="middle" fill="#edf6ff" font-size="9.5" font-family="Consolas">${f0?(i===used-1?'最新':'旧版'):'FF'}</text>`;
        s1 += `<rect x="${424+i*52}" y="44" width="46" height="32" rx="4" fill="${f1?(i===used-1?'#1a5c5e':'#1a3550'):'#0c1828'}" stroke="${f1?'#3ddbd9':'#2c4868'}"/>` +
          `<text x="${447+i*52}" y="64" text-anchor="middle" fill="#edf6ff" font-size="9.5" font-family="Consolas">${f1?(i===used-1?'最新':'旧版'):'FF'}</text>`;
      }
      // Watchdog window bar: 0..30ms Closed (red), 30..60ms Open (green), >60ms Timeout (red)
      const fx = Math.min(736, 44 + (tFeed / 75) * 692);
      svg.innerHTML = gridLines(780, 214, 40, 32) +
        `<text x="196" y="28" text-anchor="middle" fill="${activeSec===0?'#3ddbd9':'#87a6c5'}" font-size="11.5" font-weight="700">WorkFlash 扇区 0 (${activeSec===0?'ACTIVE':'备用'} · 擦写 ${erase0} 次)</text>` +
        `<text x="576" y="28" text-anchor="middle" fill="${activeSec===1?'#3ddbd9':'#87a6c5'}" font-size="11.5" font-weight="700">WorkFlash 扇区 1 (${activeSec===1?'ACTIVE':'备用'} · 擦写 ${erase1} 次)</text>` +
        s0 + s1 +
        `<text x="44" y="118" fill="#edf6ff" font-size="11.5" font-weight="700">外部 SBC 窗口看门狗时序窗（0–30 ms 闭窗禁止喂 | 30–60 ms 开窗合法喂 | &gt;60 ms 超时复位）</text>` +
        `<rect x="44" y="132" width="277" height="36" rx="4" fill="rgba(255,133,133,0.28)" stroke="#ff8585"/>` +
        `<text x="182" y="154" text-anchor="middle" fill="#ffb3b3" font-size="10.5" font-weight="700">CLOSED 闭窗 (0–30 ms)</text>` +
        `<rect x="321" y="132" width="277" height="36" rx="4" fill="rgba(52,211,153,0.26)" stroke="#34d399"/>` +
        `<text x="459" y="154" text-anchor="middle" fill="#9bf5d0" font-size="10.5" font-weight="700">OPEN 合法喂狗窗 (30–60 ms)</text>` +
        `<rect x="598" y="132" width="138" height="36" rx="4" fill="rgba(255,133,133,0.28)" stroke="#ff8585"/>` +
        `<text x="667" y="154" text-anchor="middle" fill="#ffb3b3" font-size="10.5" font-weight="700">TIMEOUT (&gt;60ms)</text>` +
        `<line x1="${fx.toFixed(1)}" y1="124" x2="${fx.toFixed(1)}" y2="184" stroke="${wdOk?'#34d399':'#ff8585'}" stroke-width="3"/>` +
        `<circle cx="${fx.toFixed(1)}" cy="150" r="6" fill="${wdOk?'#34d399':'#ff8585'}"/>` +
        `<text x="${Math.min(680, Math.max(84, fx)).toFixed(1)}" y="200" text-anchor="middle" fill="${wdOk?'#34d399':'#ff8585'}" font-size="10.5" font-weight="700">喂狗点 ${tFeed} ms (${wdOk?'✅ 成功复位看门狗':'❌ 拉低 XRES_L 拍死 MCU!'})</text>`;

      kpi.innerHTML = `
        <div class="v4-kpi"><small>逻辑写入累计</small><strong>${totalWr} 次</strong></div>
        <div class="v4-kpi ok"><small>物理擦除次数</small><strong>扇区0:${erase0} / 扇区1:${erase1}</strong></div>
        <div class="v4-kpi ${wdOk?'ok':'err'}"><small>SBC 窗口狗判定</small><strong>${wdClosed?'❌ 闭窗抢喂违例':wdLate?'❌ 擦写阻塞超时':'✅ 开窗精准喂狗'}</strong></div>`;
      exp.className = "v4-explain" + (wdOk ? "" : " err");
      exp.innerHTML = wdClosed
        ? "<strong>闭窗抢喂惨案！</strong>如果代码在主循环里疯狂无节制喂狗（落在 0–30 ms Closed Window），窗口看门狗立刻判定软件跑飞，直接拉低 <code>XRES_L</code> 复位 MCU！"
        : wdLate
          ? "<strong>阻塞擦写饿死看门狗！</strong>若 Fee 垃圾回收（扇区擦除耗时几十毫秒）采用死等阻塞写法，喂狗任务被卡到 > 60 ms 才执行，同样被 SBC 一巴掌拍死！必须由 <code>Fls_MainFunction</code> 非阻塞状态机推进！"
          : "<strong>双保险稳健协同：</strong>Fee 追加写把 " + totalWr + " 次逻辑写分摊到仅 " + (erase0 + erase1) + " 次物理擦除（磨损均衡），同时异步状态机确保喂狗稳稳落在 30–60 ms 合法开窗内！";
    }
    $(el, "#a05v4-wr").onclick = () => {
      totalWr++;
      if (used < 6) used++;
      else { activeSec = 1 - activeSec; used = 1; if (activeSec === 0) erase1++; else erase0++; }
      draw();
    };
    $(el, "#a05v4-rst").onclick = () => { activeSec = 0; used = 2; erase0 = 1; erase1 = 1; totalWr = 2; draw(); };
    wdEl.addEventListener("input", draw);
    draw();
  }

  /* ==================== 9. a08: MemMap → .c → .ld → 物理地址四联映射审计台 ==================== */
  function mountA08(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 链接审计剧场 · MemMap.h → C 源码 → 链接脚本 .ld → CYT2BL 物理内存四联映射</h3>
        <span class="ev ds">AUTOSAR MemMap / CYT2BL 内存图</span>
      </div>
      <p class="v4-wave-sub">点击任一段内存属性，一次性打通“为什么代码里写 <code>#include "MemMap.h"</code> → 链接脚本怎么放 → 物理 Flash/SRAM 落在哪 → 放错会炸什么”！</p>
      <div class="v4-ctrl-grid">
        <button type="button" class="v3-btn primary" data-s="code">CODE (可执行代码)</button>
        <button type="button" class="v3-btn" data-s="data">VAR_INIT (.data)</button>
        <button type="button" class="v3-btn" data-s="noinit">VAR_NO_INIT (.noinit)</button>
        <button type="button" class="v3-btn" data-s="shared">SHARED_RAM (双核共享)</button>
      </div>
      <div class="v4-node-grid" id="a08v4-grid"></div>
      <div class="v4-explain" id="a08v4-exp"></div>`;

    const grid = $(el, "#a08v4-grid"), exp = $(el, "#a08v4-exp");
    const SEGS = {
      code: { m: "APP_START_SEC_CODE", c: "__attribute__((section(\".app_code\")))", ld: ".app_code : { *(.app_code) } > FLASH_CM4", phy: "Code Flash 0x1008_0400 (只读 X)", note: "可执行指令放活动 Flash 视图；若误将 Flash 擦写函数放同 Bank 且未搬至 SRAM，擦除瞬间触发 RWW BusFault！" },
      data: { m: "APP_START_SEC_VAR_INIT_32", c: "uint32 g_cfg = 0x1234u;", ld: ".data : { *(.data) } > SRAM AT> FLASH", phy: "LMA=Flash, VMA=SRAM 0x0801_0000", note: "双地址核心：初值永久存在 Flash (LMA)，上电由启动代码搬运到 SRAM (VMA) 后再运行。漏搬则初值全是 0！" },
      noinit: { m: "APP_START_SEC_VAR_NO_INIT_32", c: "uint32 g_resetCauseSnap;", ld: ".noinit (NOLOAD) : { *(.noinit) } > SRAM", phy: "SRAM 热复位保留段（避开末 6 KB!）", note: "用于保存热复位前的诊断/复位原因快照。必须避开 Boot ROM/Flash Boot 占用的 SRAM 末尾 6 KB，且读前必校验魔数+CRC！" },
      shared: { m: "IPC_START_SEC_SHARED_NOLOAD", c: "volatile IpcShm_t g_shm;", ld: ".shared (NOLOAD) : { *(.shared) } > SHM", phy: "独立双核共享区 0x0802_0000 (禁 Cache)", note: "严禁放入 CM4 的 .bss 清零表！必须标 NOLOAD 并由 CM0+ 唯一初始化，配合单调 bootGen 代次与 __DMB() 屏障同步。" }
    };

    function draw(k) {
      el.querySelectorAll("[data-s]").forEach((b) => b.classList.toggle("primary", b.dataset.s === k));
      const s = SEGS[k];
      grid.innerHTML = `
        <div class="v4-node active"><strong>① MemMap 宏开关</strong><br><code>#define ${s.m}</code><br><code>#include "App_MemMap.h"</code></div>
        <div class="v4-node active"><strong>② 编译器段属性</strong><br><code>${s.c}</code></div>
        <div class="v4-node active"><strong>③ 链接脚本 .ld 落位</strong><br><code>${s.ld}</code></div>
        <div class="v4-node ok"><strong>④ CYT2BL 物理内存</strong><br><code>${s.phy}</code></div>`;
      exp.innerHTML = "<strong>避坑审计结论：</strong>" + s.note;
    }
    el.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => draw(b.dataset.s));
    draw("shared");
  }

  /* ==================== 10. a09: AUTOSAR OS 抢占甘特图 + 优先级反转对比 ==================== */
  function mountA09(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 实时调度剧场 · AUTOSAR OS 任务 / Cat1 / Cat2 ISR 抢占甘特图</h3>
        <span class="ev ds">AUTOSAR OS · PCP 优先级天花板</span>
      </div>
      <p class="v4-wave-sub">对比“正常抢占”、“无锁引发优先级反转”与“使用 AUTOSAR <code>GetResource()</code> 优先级天花板（PCP）瞬间解救高优先级任务”的时间轴甘特图！</p>
      <div class="v4-ctrl-grid">
        <button type="button" class="v3-btn primary" data-sc="preempt">✅ 正常嵌套抢占 (Cat1 &gt; Cat2 &gt; TaskH)</button>
        <button type="button" class="v3-btn danger" data-sc="inv">❌ 优先级反转（TaskM 插队卡死 TaskH!）</button>
        <button type="button" class="v3-btn" data-sc="pcp">🛡 AUTOSAR PCP 资源锁解救</button>
      </div>
      <div class="v4-scope"><svg id="a09v4-svg" viewBox="0 0 780 218" width="780" height="218"></svg></div>
      <div class="v4-explain" id="a09v4-exp"></div>`;

    const svg = $(el, "#a09v4-svg"), exp = $(el, "#a09v4-exp");
    const LANES = [
      { y: 34, name: "Cat1 ISR (绕开OS)", col: "#ff8585" },
      { y: 74, name: "Cat2 ISR (CAN)", col: "#f2c18b" },
      { y: 114, name: "Task_High (安全)", col: "#3ddbd9" },
      { y: 154, name: "Task_Mid (通讯)", col: "#a78bfa" },
      { y: 194, name: "Task_Low (存储)", col: "#34d399" },
    ];
    const SCENES = {
      preempt: {
        bars: [[4, 130, 80, "执行"], [2, 210, 90, "抢占运行"], [1, 300, 70, "CanIsr"], [0, 370, 50, "急停"], [1, 420, 45, "续完"], [2, 465, 110, "完成"], [4, 575, 130, "恢复"]],
        note: "<strong>标准抢占秩序：</strong><code>Cat1 ISR</code> 优先级高于 OS 屏蔽阈值（BASEPRI），连 OS 临界区都能穿透；<code>Cat2 ISR</code> 受 OS 管控可合法唤醒 <code>Task_High</code>；所有高优先级退场后才恢复 <code>Task_Low</code>。"
      },
      inv: {
        bars: [[4, 130, 90, "持锁"], [2, 220, 40, "等锁阻塞!"], [3, 260, 240, "Task_Mid 疯狂插队霸占 CPU!"], [4, 500, 90, "终于放锁"], [2, 590, 110, "超时晚点!"]],
        err: true,
        note: "<strong>经典火星探路者式优先级反转！</strong>低优先级 <code>Task_Low</code> 拿着共享锁，高优先级 <code>Task_High</code> 被阻塞等锁；此时中等优先级 <code>Task_Mid</code> 趁机抢占 <code>Task_Low</code>，导致最高优先级任务被无限期饿死超时！"
      },
      pcp: {
        bars: [[4, 130, 180, "GetResource → 临时升至 High 天花板!"], [2, 310, 120, "立刻拿到锁准点完成 ✓"], [3, 430, 180, "随后安全运行 Task_Mid"], [4, 610, 90, "继续"]],
        note: "<strong>AUTOSAR PCP（Priority Ceiling Protocol）铁血护航：</strong><code>Task_Low</code> 一调用 <code>GetResource(Res_Bus)</code>，OS 立刻把它的当前优先级临时拔高到该资源天花板（与 <code>Task_High</code> 同级），直接挡住 <code>Task_Mid</code> 插队，彻底根除优先级反转与死锁！"
      }
    };

    function draw(k) {
      el.querySelectorAll("[data-sc]").forEach((b) => b.classList.toggle("primary", b.dataset.sc === k));
      const sc = SCENES[k];
      let body = gridLines(780, 218, 50, 40);
      LANES.forEach((ln) => {
        body += `<text x="8" y="${ln.y+4}" fill="${ln.col}" font-size="10.5" font-weight="700" font-family="Consolas">${ln.name}</text>` +
          `<line x1="126" y1="${ln.y}" x2="764" y2="${ln.y}" stroke="#1c324c"/>`;
      });
      sc.bars.forEach(([li, x, w, txt]) => {
        const ln = LANES[li];
        body += `<rect x="${x}" y="${ln.y-13}" width="${w}" height="24" rx="5" fill="${ln.col}" opacity="0.88"/>` +
          `<text x="${x+w/2}" y="${ln.y+3}" text-anchor="middle" fill="#07111e" font-size="10" font-weight="700" font-family="Microsoft YaHei,sans-serif">${txt}</text>`;
      });
      svg.innerHTML = body;
      exp.className = "v4-explain" + (sc.err ? " err" : "");
      exp.innerHTML = sc.note;
    }
    el.querySelectorAll("[data-sc]").forEach((b) => b.onclick = () => draw(b.dataset.sc));
    draw("preempt");
  }

  /* ==================== 11. b06: 工位级 CAN FD 位时序计算与 TQ 分格示波器 ==================== */
  function mountB06(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 工位计算校验台 · CAN FD 位时序（TQ 分格 + 采样点 + SJW 容差）</h3>
        <span class="ev ds">AN220278 / CiA 601-3</span>
      </div>
      <p class="v4-wave-sub">输入 CYT2BL 的 <code>CAN_CLK</code> 与 <code>NBTP/DBTP</code> 分段值，实时画出单比特 TQ 时间量子示波器并自动验收采样点是否落在 75%–87.5% 黄金区！</p>
      <div class="v4-ctrl-grid">
        <label class="v4-ctrl-item">CAN_CLK <select id="b06v4-clk"><option value="40">40 MHz</option><option value="80" selected>80 MHz (推荐)</option></select></label>
        <label class="v4-ctrl-item">BRP <input type="range" id="b06v4-brp" min="1" max="8" value="2"><code id="b06v4-brpv">2</code></label>
        <label class="v4-ctrl-item">TSEG1 <input type="range" id="b06v4-t1" min="4" max="31" value="15"><code id="b06v4-t1v">15</code></label>
        <label class="v4-ctrl-item">TSEG2 <input type="range" id="b06v4-t2" min="2" max="15" value="4"><code id="b06v4-t2v">4</code></label>
        <label class="v4-ctrl-item">SJW <input type="range" id="b06v4-sjw" min="1" max="8" value="4"><code id="b06v4-sjwv">4</code></label>
      </div>
      <div class="v4-scope"><svg id="b06v4-svg" viewBox="0 0 780 156" width="780" height="156"></svg></div>
      <div class="v4-kpi-row" id="b06v4-kpi"></div>
      <div class="v4-explain" id="b06v4-exp"></div>`;

    const svg = $(el, "#b06v4-svg"), clkEl = $(el, "#b06v4-clk"), brpEl = $(el, "#b06v4-brp"),
      t1El = $(el, "#b06v4-t1"), t2El = $(el, "#b06v4-t2"), sjwEl = $(el, "#b06v4-sjw"),
      kpi = $(el, "#b06v4-kpi"), exp = $(el, "#b06v4-exp");

    function draw() {
      const clkM = Number(clkEl.value), brp = Number(brpEl.value), t1 = Number(t1El.value), t2 = Number(t2El.value), sjw = Number(sjwEl.value);
      $(el, "#b06v4-brpv").textContent = brp; $(el, "#b06v4-t1v").textContent = t1;
      $(el, "#b06v4-t2v").textContent = t2; $(el, "#b06v4-sjwv").textContent = sjw;

      const totalTq = 1 + t1 + t2;
      const baudK = Math.round((clkM * 1000) / (brp * totalTq));
      const sp = ((1 + t1) / totalTq) * 100;
      const sjwOk = sjw <= t2;
      const spOk = sp >= 75 && sp <= 87.5;
      const x0 = 30, W = 720, qw = W / totalTq;

      let segs = `<rect x="${x0}" y="46" width="${qw.toFixed(1)}" height="54" fill="#f2c18b"/>` +
        `<rect x="${(x0+qw).toFixed(1)}" y="46" width="${(t1*qw).toFixed(1)}" height="54" fill="#1b5c6e"/>` +
        `<rect x="${(x0+(1+t1)*qw).toFixed(1)}" y="46" width="${(t2*qw).toFixed(1)}" height="54" fill="#3a2f6e"/>`;
      for (let i = 0; i <= totalTq; i++) {
        const lx = x0 + i * qw;
        segs += `<line x1="${lx.toFixed(1)}" y1="46" x2="${lx.toFixed(1)}" y2="100" stroke="#08111d" stroke-width="1"/>`;
      }
      const spX = x0 + (1 + t1) * qw;
      svg.innerHTML = gridLines(780, 156, 40, 32) + segs +
        `<line x1="${spX.toFixed(1)}" y1="22" x2="${spX.toFixed(1)}" y2="132" stroke="${spOk?'#34d399':'#ff8585'}" stroke-width="2.4"/>` +
        `<text x="${x0+qw/2}" y="38" text-anchor="middle" fill="#f2c18b" font-size="10">SYNC(1)</text>` +
        `<text x="${(x0+qw+t1*qw/2).toFixed(1)}" y="77" text-anchor="middle" fill="#edf6ff" font-size="11.5" font-weight="700">TSEG1 = ${t1} TQ</text>` +
        `<text x="${(spX+t2*qw/2).toFixed(1)}" y="77" text-anchor="middle" fill="#edf6ff" font-size="11.5" font-weight="700">TSEG2 = ${t2} TQ</text>` +
        `<text x="${Math.min(690, spX).toFixed(1)}" y="146" text-anchor="middle" fill="${spOk?'#34d399':'#ff8585'}" font-size="11" font-weight="700">▲ 采样点 SP = ${sp.toFixed(1)}%</text>`;

      kpi.innerHTML = `
        <div class="v4-kpi"><small>实际波特率</small><strong>${baudK>=1000?(baudK/1000).toFixed(3)+' Mbps':baudK+' kbps'}</strong></div>
        <div class="v4-kpi"><small>总量子数 (1+T1+T2)</small><strong>${totalTq} TQ</strong></div>
        <div class="v4-kpi ${spOk?'ok':'warn'}"><small>采样点 SP</small><strong>${sp.toFixed(1)}% ${spOk?'(黄金区 ✓)':'(偏离 75–87.5%)'}</strong></div>
        <div class="v4-kpi ${sjwOk?'ok':'err'}"><small>SJW 约束 (≤ TSEG2)</small><strong>${sjwOk?'合法 ✓':'❌ 违规 (SJW>T2)!'}</strong></div>`;
      exp.className = "v4-explain" + (!sjwOk ? " err" : !spOk ? " warn" : "");
      exp.innerHTML = !sjwOk
        ? "<strong>寄存器配置违规！</strong>同步跳转宽度 <code>SJW</code> 绝不能大于 <code>TSEG2</code>，否则硬件或 MCAL 校验报错！请把 SJW 调至 ≤ " + t2 + "。"
        : `<strong>工位对账提示：</strong>CYT2BL <code>NBTP/DBTP</code> 寄存器里写入的是 <strong>减 1 后的编码值</strong>（即 <code>BRP-1=${brp-1}, TSEG1-1=${t1-1}, TSEG2-1=${t2-1}, SJW-1=${sjw-1}</code>），且全车所有 ECU 节点的采样点偏差建议控制在 ±2% 以内！`;
    }
    [clkEl, brpEl, t1El, t2El, sjwEl].forEach((n) => n.addEventListener("input", draw));
    draw();
  }

  /* ==================== 12. p05: CAN 九层二分排障决策剧场 ==================== */
  function mountP05(el) {
    el.innerHTML = `
      <div class="v4-wave-hd">
        <h3>📡 V4 工位实战剧场 · CAN 通信不通九层二分法快速排障台</h3>
        <span class="ev hyp">工位标准化二分定位流程</span>
      </div>
      <p class="v4-wave-sub">拒绝盲猜！选择你在工位上看到的真实故障现象，系统立刻按 <strong>第 5 层（MCAL 寄存器与物理波形交界）</strong> 一刀二分，锁定最省时的取证动作！</p>
      <div class="v4-ctrl-grid">
        <label class="v4-ctrl-item">工位故障现象
          <select id="p05v4-sym">
            <option value="noack">① TXD 有方波、CANH/CANL 有波形，但对方收不到且狂刷 Error/ACK 错</option>
            <option value="flat">② 软件调 Can_Write 返回 E_OK，但示波器测 CANH/CANL 全程 2.5V 直线</option>
            <option value="fdonly">③ 500 kbps 标准帧全通，一发 2/5 Mbps CAN FD 数据帧立刻 BusOff</option>
            <option value="rxdrop">④ 示波器看到总线上有目标 ID 报文，但应用层 Com 回调永远不进</option>
          </select>
        </label>
      </div>
      <div class="v4-node-grid" id="p05v4-layers"></div>
      <div class="v4-explain" id="p05v4-exp"></div>`;

    const symEl = $(el, "#p05v4-sym"), layers = $(el, "#p05v4-layers"), exp = $(el, "#p05v4-exp");
    const LNAMES = ["L1 线束/60Ω终端", "L2 外部SBC收发器", "L3 GPIO/HSIOM复用", "L4 时钟源ECO/CAN_CLK",
      "L5 波特率/TDC/MRAM", "L6 验收滤波器SIDF", "L7 CanIf/CanSM模式", "L8 PduR/Com路由", "L9 应用SW-C业务"];
    const CASES = {
      noack: { bad: [0, 3, 4], txt: "<strong>精准刀法（聚焦 L1/L4/L5）：</strong>波形已出芯片，排除 L7–L9 软件层！第一时间做三件事：① 断电测 CANH-CANL 电阻是否为 <strong>60 Ω</strong>；② 用示波器量 1 bit 宽度核对波特率（常见把 ECO 16M 错配成 IMO 8M 导致波特率差一半）；③ 查对端是否处于静默/未上电导致无人回 ACK。" },
      flat: { bad: [1, 2, 6], txt: "<strong>精准刀法（聚焦 L2/L3/L7）：</strong>先看 MCU 侧 <code>CAN_TXD</code> 引脚有没有波形！如果 TXD 有波形而总线是直线 → 100% 锁定 <strong>L2 外部 SBC 收发器仍处于 Standby/Sleep 模式</strong>（查 SPI 切 Normal 命令）；如果 TXD 也是死直线 → 查 <strong>L3 HSIOM 引脚复用</strong> 与 <strong>L7 CanIf 是否误在 OFFLINE</strong>。" },
      fdonly: { bad: [0, 1, 4], txt: "<strong>精准刀法（CAN FD 专属杀手）：</strong>仲裁段能通说明连线与基础波特率 OK！99% 命中三颗雷之一：① <strong>DBTP 数据段波特率/采样点</strong>两边不一致；② 5 Mbps 忘开 <strong>TDCR 发送延迟补偿</strong>；③ 缺 120 Ω 终端电阻或分支过长引起高速段振铃，用示波器放大 BRS 之后波形一眼破案！" },
      rxdrop: { bad: [5, 6, 7], txt: "<strong>精准刀法（聚焦 L6/L7/L8）：</strong>物理层已完好，直查控制器接收链：① 读 <code>RXF0S.F0FL</code> 看硬件 Rx FIFO 有没有进包；② 若没进包必是 <strong>L6 验收滤波器（SIDF/XIDF）</strong> 或标准/扩展 ID 掩码配错；③ 若硬件收到了但应用没回调，查 <strong>L7 CanIf HRH 句柄映射 / Rx 中断使能</strong> 与 <strong>L8 PduR 路由表</strong>！" }
    };

    function draw() {
      const c = CASES[symEl.value];
      layers.innerHTML = LNAMES.map((nm, i) => {
        const hit = c.bad.includes(i);
        return `<div class="v4-node ${hit?'err':'ok'}"><strong>${nm}</strong><br>${hit?'🎯 第一怀疑目标':'✓ 暂排除'}</div>`;
      }).join("");
      exp.className = "v4-explain warn";
      exp.innerHTML = c.txt;
    }
    symEl.addEventListener("change", draw);
    draw();
  }

  const REGISTRY = [
    ["v4-lab-c08-canfd", mountC08],
    ["v4-lab-c09-spi", mountC09],
    ["v4-lab-c11-pwm", mountC11],
    ["v4-lab-c12-sar", mountC12],
    ["v4-lab-c13-dma", mountC13],
    ["v4-lab-c14-pwr", mountC14],
    ["v4-lab-a03-pdu", mountA03],
    ["v4-lab-a05-fee", mountA05],
    ["v4-lab-a08-memmap", mountA08],
    ["v4-lab-a09-os", mountA09],
    ["v4-lab-b06-timing", mountB06],
    ["v4-lab-p05-triage", mountP05],
  ];

  function init() {
    REGISTRY.forEach(([id, fn]) => {
      const el = document.getElementById(id);
      if (el && !el.dataset.v4Mounted) {
        el.dataset.v4Mounted = "1";
        fn(el);
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
