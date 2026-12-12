/* a05 交互实验：WdgM 存活监督窗口与最坏复位时间、Fee 写放大与寿命估算。只做纸面计算，数值均为假想。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function num(id) { var v = parseFloat($(id).value); return isFinite(v) ? v : NaN; }
  function fmt(v, d) { return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString('zh-CN'); }

  function wdgm() {
    var ts = num('w-ts'), n = num('w-n'), tr = num('w-tr'), d = num('w-d'), f = num('w-f'), e = num('w-e'),
      trig = num('w-trig'), hw = num('w-hw'), req = num('w-req');
    var out = $('w-out'), lines = [], bad = false;
    if ([ts, n, tr, d, f, e, trig, hw, req].some(isNaN) || ts <= 0 || n < 1 || tr <= 0) {
      out.innerHTML = '<span class="bad">请填写全部数值，周期必须大于 0。</span>'; return;
    }
    var ref = ts * n, ratio = ref / tr, exp = Math.round(ratio);
    lines.push('参考周期 = ' + fmt(ts, 2) + ' ms × ' + n + ' = ' + fmt(ref, 2) + ' ms');
    lines.push('期望次数 = ' + fmt(ref, 2) + ' ÷ ' + fmt(tr, 2) + ' = ' + fmt(ratio, 3));
    if (Math.abs(ratio - exp) > 1e-9) {
      lines.push('<span class="bad">参考周期不是任务周期的整数倍：每个参考周期数到的次数会在 ' +
        Math.floor(ratio) + ' 与 ' + Math.ceil(ratio) + ' 之间来回跳，建议调整 N 或监督周期。</span>');
      bad = true;
    }
    var maxC = Math.ceil(ratio) + (Math.abs(ratio - exp) > 1e-9 ? 0 : 1);
    var minC = Math.max(0, Math.floor(ratio) - (Math.abs(ratio - exp) > 1e-9 ? 0 : 1) - d);
    lines.push('相位抖动 + 最多推迟 ' + d + ' 个任务周期 → 一个参考周期内可能数到 ' + minC + '–' + maxC + ' 次');
    lines.push('建议：Expected = ' + exp + '，MinMargin = ' + Math.max(0, exp - minC) + '，MaxMargin = ' + Math.max(0, maxC - exp));
    if (exp - minC >= exp) {
      lines.push('<span class="bad">最小余量等于期望次数：任务完全停止也判不出错，请拉长参考周期或减少推迟。</span>');
      bad = true;
    }
    var tDet = ref * (f + 2), tExp = ts * e, tW = tDet + tExp + hw, tStall = trig + hw;
    lines.push('');
    lines.push('任务停止后最坏检测 ≈ ' + fmt(ref, 2) + ' × (' + f + ' + 2) = ' + fmt(tDet, 1) + ' ms');
    lines.push('全局 EXPIRED 收尾   ≈ ' + fmt(ts, 2) + ' × ' + e + ' = ' + fmt(tExp, 1) + ' ms');
    lines.push('许可置 0 后硬件超时 ≈ ' + fmt(hw, 1) + ' ms');
    lines.push('合计最坏复位时间    ≈ ' + fmt(tW, 1) + ' ms');
    lines.push('调度整体卡死时      ≤ ' + fmt(trig, 1) + ' + ' + fmt(hw, 1) + ' = ' + fmt(tStall, 1) + ' ms');
    var worst = Math.max(tW, tStall);
    if (worst > req) {
      lines.push('<span class="bad">超过要求的 ' + fmt(req, 1) + ' ms：缩短参考周期、减小容忍，或增加截止监督。</span>'); bad = true;
    } else {
      lines.push('<span class="ok">满足要求的 ' + fmt(req, 1) + ' ms。</span>');
    }
    if (trig <= ts) { lines.push('<span class="bad">触发条件不大于监督周期：两次主函数之间许可就会过期。</span>'); bad = true; }
    if (!bad) lines.push('<span class="ok">参数自洽。别忘了硬件超时还要按 ILO0 ±5% 取上下界。</span>');
    out.innerHTML = lines.join('\n');
  }

  function life() {
    var data = num('l-data'), cp = num('l-copies'), hd = num('l-head'), crc = num('l-crc'), vp = num('l-vp'),
      wph = num('l-wph'), hpd = num('l-hpd'), yrs = num('l-yrs'), sec = num('l-sec'), cnt = num('l-cnt'),
      live = num('l-live'), lim = num('l-lim');
    var out = $('l-out'), lines = [];
    if ([data, cp, hd, crc, vp, wph, hpd, yrs, sec, cnt, live, lim].some(isNaN) || vp <= 0 || sec <= 0 || cnt < 1) {
      out.innerHTML = '<span class="bad">请填写全部数值。</span>'; return;
    }
    var raw = hd + data + crc, rec = Math.ceil(raw / vp) * vp, area = sec * cnt, free = area - live;
    lines.push('一条记录 = ' + hd + ' + ' + data + ' + ' + crc + ' = ' + raw + ' B，按 ' + vp + ' B 对齐 → ' + rec + ' B');
    if (free <= rec * cp) { out.innerHTML = lines.join('\n') + '\n<span class="bad">Fee 区可用空间（A − L = ' + free + ' B）放不下一次写入。</span>'; return; }
    var writes = wph * hpd * 365 * yrs, app = writes * data, phys = writes * rec * cp;
    var cyc = phys / free, gc = cyc * live, amp = (phys + gc) / app;
    lines.push('逻辑写入 = ' + wph + ' 次/小时 × ' + hpd + ' 小时/天 × 365 × ' + yrs + ' 年 = ' + fmt(writes, 0) + ' 次');
    lines.push('应用数据 = ' + fmt(app / 1e6, 2) + ' MB；物理写入 = ' + fmt(phys / 1e6, 2) + ' MB（' + cp + ' 份）');
    lines.push('Fee 区 A = ' + sec + ' B × ' + cnt + ' = ' + area + ' B，可用 A − L = ' + free + ' B');
    lines.push('整理周期 ≈ ' + fmt(cyc, 0) + ' 次 → 每个扇区约擦除 ' + fmt(cyc, 0) + ' 次');
    lines.push('写放大系数 ≈ ' + fmt(amp, 2));
    if (cyc > lim) lines.push('<span class="bad">超过 ' + fmt(lim, 0) + ' 次（' + fmt(cyc / lim, 1) + ' 倍）：降低写入频率或扩大 Fee 区。</span>');
    else lines.push('<span class="ok">在 ' + fmt(lim, 0) + ' 次以内，余量约 ' + fmt(lim / Math.max(cyc, 1), 1) + ' 倍。</span>');
    out.innerHTML = lines.join('\n');
  }

  function init() {
    var lab = $('a05-lab');
    if (!lab) return;
    lab.hidden = false;
    $('w-go').addEventListener('click', wdgm);
    $('l-go').addEventListener('click', life);
    wdgm(); life();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
