// c08 交互练习：按 D2 的 NBTP/DBTP/TDCR 字段范围搜索位时序，只用于练习。
(function () {
  var lab = document.getElementById('can-lab');
  if (!lab) return;
  lab.hidden = false;
  var $ = function (id) { return document.getElementById(id); };
  var hex = function (n) { return '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0'); };

  // 在给定范围内找一组 (预分频, tseg1, tseg2)，使采样点最接近目标；同等时优先更小的预分频（tq 更细）
  function search(fclk, rate, sp, lim) {
    var best = null;
    for (var brp = 1; brp <= lim.brpMax; brp++) {
      var n = fclk / (brp * rate);
      if (Math.abs(n - Math.round(n)) > 1e-9) continue;
      n = Math.round(n);
      if (n < 4) break;
      var before = Math.round(n * sp / 100);       // 1 + tseg1
      var t1 = before - 1, t2 = n - before;
      if (t1 < lim.t1Min || t1 > lim.t1Max || t2 < lim.t2Min || t2 > lim.t2Max) continue;
      var real = before / n * 100;
      var err = Math.abs(real - sp);
      if (!best || err < best.err - 1e-9) best = { brp: brp, n: n, t1: t1, t2: t2, sp: real, err: err };
    }
    return best;
  }

  function run() {
    var f = parseFloat($('c8-f').value) * 1e6;
    var nb = parseFloat($('c8-nb').value) * 1e3;
    var nsp = parseFloat($('c8-nsp').value);
    var db = parseFloat($('c8-db').value) * 1e3;
    var dsp = parseFloat($('c8-dsp').value);
    var dl = parseFloat($('c8-dl').value);
    var out = $('c8-out');
    var L = [];
    if (!(f > 0) || f > 100e6) { out.innerHTML = '<span class="bad">clk_can 应在 0–100 MHz 之间（D1 SID631）。</span>'; return; }
    if (!(nb > 0)) { out.innerHTML = '<span class="bad">请输入名义速率。</span>'; return; }
    var mtq = 1e9 / f;
    // NBTP: NBRP 0–511, NTSEG1 1–255 → tseg1 2–256, NTSEG2 1–127 → tseg2 2–128
    var n = search(f, nb, nsp, { brpMax: 512, t1Min: 2, t1Max: 256, t2Min: 2, t2Max: 128 });
    if (!n) { L.push('<span class="bad">名义相位：找不到整数分频。换一个 clk_can 或速率（推荐 20/40/80 MHz）。</span>'); out.innerHTML = L.join('\n'); return; }
    var nsjw = Math.min(n.t2, 128);
    var nbtp = ((nsjw - 1) << 25) + ((n.brp - 1) << 16) + ((n.t1 - 1) << 8) + (n.t2 - 1);
    L.push('名义相位：每位 ' + (f / nb) + ' mtq；预分频 ÷' + n.brp + '，tq = ' + (mtq * n.brp).toFixed(1) + ' ns，每位 ' + n.n + ' tq');
    L.push('  1 + ' + n.t1 + ' + ' + n.t2 + ' tq，采样点 ' + n.sp.toFixed(1) + ' %，SJW ' + nsjw + ' tq');
    L.push('  NBTP = ' + hex(nbtp) + '  (NSJW=' + (nsjw - 1) + ' NBRP=' + (n.brp - 1) + ' NTSEG1=' + (n.t1 - 1) + ' NTSEG2=' + (n.t2 - 1) + ')');
    if (!(db > 0)) { L.push('不使用数据相位提速：DBTP 保持复位值，TDC 不涉及。'); out.innerHTML = L.join('\n'); return; }
    if (db > 8e6) L.push('<span class="bad">数据相位超过 8 Mbit/s（D1 Table 1 上限）。</span>');
    // DBTP: DBRP 0–31, DTSEG1 0–31 → 1–32, DTSEG2 0–15 → 1–16
    var d = search(f, db, dsp, { brpMax: 32, t1Min: 1, t1Max: 32, t2Min: 1, t2Max: 16 });
    if (!d) { L.push('<span class="bad">数据相位：在 DBRP≤32、DTSEG1≤32 tq、DTSEG2≤16 tq 内找不到整数解。</span>'); out.innerHTML = L.join('\n'); return; }
    var dsjw = Math.min(d.t2, 16);
    var bitNs = 1e9 / db;
    var tseg1Ns = d.t1 * d.brp * mtq;
    var delayMtq = Math.ceil(dl / mtq);
    var needTdc = dl >= tseg1Ns;
    var tdco = d.brp * (1 + d.t1);
    var ssp = delayMtq + tdco;
    var sixBits = 6 * d.n * d.brp;
    var dbtp = ((needTdc ? 1 : 0) << 23) + ((d.brp - 1) << 16) + ((d.t1 - 1) << 8) + ((d.t2 - 1) << 4) + (dsjw - 1);
    L.push('数据相位：每位 ' + (f / db) + ' mtq；预分频 ÷' + d.brp + '，每位 ' + d.n + ' tq，采样点 ' + d.sp.toFixed(1) + ' %，SJW ' + dsjw + ' tq');
    L.push('  TSEG1 时长 ' + tseg1Ns.toFixed(0) + ' ns，环路延迟 ' + dl + ' ns → ' + (needTdc ? '<span class="bad">延迟 ≥ TSEG1，需要 TDC</span>' : '<span class="ok">延迟 &lt; TSEG1，不开 TDC 也可，但请评估余量</span>'));
    L.push('  DBTP = ' + hex(dbtp) + '  (TDC=' + (needTdc ? 1 : 0) + ' DBRP=' + (d.brp - 1) + ' DTSEG1=' + (d.t1 - 1) + ' DTSEG2=' + (d.t2 - 1) + ' DSJW=' + (dsjw - 1) + ')');
    if (needTdc) {
      L.push('  TDCO = ' + tdco + ' mtq（数据采样点位置），实测延迟约 ' + delayMtq + ' mtq，SSP = ' + ssp + ' mtq');
      L.push('  检查：SSP &lt; 6 个数据位 (' + sixBits + ' mtq) → ' + (ssp < sixBits ? '<span class="ok">满足</span>' : '<span class="bad">不满足</span>') +
        '；SSP ≤ 127 mtq → ' + (ssp <= 127 ? '<span class="ok">满足</span>' : '<span class="bad">超出，硬件按 127 处理</span>'));
      if (tdco > 127) L.push('  <span class="bad">TDCO 字段最大 127 mtq，需减小 DBRP 或 clk_can。</span>');
      else L.push('  TDCR = ' + hex(tdco << 8) + '（TDCF=0，未启用过滤窗）');
    }
    L.push('位长 ' + bitNs.toFixed(0) + ' ns。所有数值为假想条件下的推算，需按网络规范和收发器手册复核。');
    out.innerHTML = L.join('\n');
  }
  $('c8-go').addEventListener('click', run);
  run();
})();
