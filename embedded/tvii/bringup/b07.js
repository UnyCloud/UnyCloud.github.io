/* b07 运行闭环检查器：存活监督参数、最坏复位时间、SBC 窗口、关机预算。纯纸面计算，数值为假想示例。 */
(function () {
  'use strict';
  var BASE = { sup: 8, task: 8, ref: 5, exp: 5, mar: 1, ftol: 1, etol: 2, jit: 1, perm: 48, hw: 64, ilo: 5, imm: '1', req: 250,
    svc: 16, sj: 2, spi: 3.3, wlo: 8, whi: 40, copies: 4, cyc: 3, mem: 32, gc: '1', budget: 1200 };
  var PRESETS = {
    ok: {},
    tight: { mar: 0 },
    slow: { ref: 20, exp: 20, mar: 2, imm: '0' },
    perm: { perm: 12 },
    spi: { spi: 30 },
    mem: { mem: 80 }
  };
  var FIELDS = Object.keys(BASE);

  function $(id) { return document.getElementById('b07-' + id); }
  function n(id) { return Number($(id).value); }
  function r1(x) { return Math.round(x * 10) / 10; }

  function load() {
    var p = PRESETS[$('preset').value] || {};
    FIELDS.forEach(function (k) { $(k).value = (p[k] !== undefined) ? p[k] : BASE[k]; });
    $('out').textContent = '已载入预设，点“检查”。';
  }

  function run() {
    var out = [], bad = 0;
    function ok(s) { out.push(['ok', '✓ ' + s]); }
    function no(s) { out.push(['bad', '✗ ' + s]); bad++; }
    function warn(s) { out.push(['bad', '⚠ ' + s]); }

    var sup = n('sup'), task = n('task'), ref = n('ref'), exp = n('exp'), mar = n('mar'), ftol = n('ftol'), etol = n('etol'), jit = n('jit');
    var refMs = ref * sup, ideal = refMs / task;
    out.push('【存活监督】参考周期 = ' + ref + ' × ' + sup + ' ms = ' + refMs + ' ms；理想报到次数 = ' + refMs + ' / ' + task + ' = ' + r1(ideal));
    if (Math.abs(ideal - Math.round(ideal)) > 1e-9) no('参考周期不是任务周期的整数倍，计数会在两个值之间摆动');
    else if (exp !== Math.round(ideal)) no('期望次数应为 ' + Math.round(ideal) + '，配置为 ' + exp);
    else ok('期望次数 ' + exp + ' 与调度一致');
    if (mar < jit) no('余量 ±' + mar + ' 小于最坏推迟 ' + jit + ' 拍：一次正常的推迟就会让计数越界');
    else ok('余量 ±' + mar + ' 覆盖最坏推迟 ' + jit + ' 拍，允许区间 [' + (exp - mar) + ', ' + (exp + mar) + ']');

    var perm = n('perm'), hw = n('hw'), ilo = n('ilo') / 100, imm = $('imm').value === '1', req = n('req');
    var tDet = refMs * (ftol + 2), tExp = sup * etol, tHw = hw * (1 + ilo);
    var tA = tDet + tExp + (imm ? 0 : tHw);
    out.push('');
    out.push('【情形 A：实体停止报到】检测 ' + refMs + ' × (' + ftol + ' + 2) = ' + tDet + ' ms，过期容忍 ' + sup + ' × ' + etol + ' = ' + tExp + ' ms，' + (imm ? '立即复位（不等 WDT）' : 'WDT 最慢 ' + r1(tHw) + ' ms'));
    if (tA <= req) ok('最坏约 ' + r1(tA) + ' ms ≤ 需求 ' + req + ' ms'); else no('最坏约 ' + r1(tA) + ' ms，超过需求 ' + req + ' ms：缩短参考周期或容忍值');
    if (!imm) warn('不立即复位时由 WDT 复位（高压类），SRAM 不保持，过期容忍期间写进保持 RAM 的记录会丢失');
    if (perm < 2 * sup) no('运行模式许可 ' + perm + ' ms 小于两个监督周期（' + 2 * sup + ' ms）：WdgM 主函数一次正常推迟就会让许可耗尽');
    else ok('许可 ' + perm + ' ms ≥ 2 × 监督周期');
    var tB = perm + tHw;
    out.push('【情形 B：调度整体卡死】许可剩余 ≤ ' + perm + ' ms + WDT ≤ ' + r1(tHw) + ' ms = ' + r1(tB) + ' ms；SBC 窗口上限 ' + n('whi') + ' ms → ' + (n('whi') < tB ? 'SBC 先复位（XRES），须读 SBC 状态取证' : '片内 WDT 先复位'));

    var svc = n('svc'), sj = n('sj'), spi = n('spi'), wlo = n('wlo'), whi = n('whi');
    var smax = svc + sj + spi, smin = svc - sj;
    out.push('');
    out.push('【SBC 窗口】最长间隔 = ' + svc + ' + ' + sj + ' + ' + spi + ' = ' + r1(smax) + ' ms；最短间隔 = ' + svc + ' − ' + sj + ' = ' + r1(smin) + ' ms；窗口 [' + wlo + ', ' + whi + ')');
    if (smax >= whi) no('最长间隔超过窗口上限：SBC 会在 MCU 正常运行时复位整板（多半是 SPI 被长传输占用）');
    else ok('最长间隔在窗口内，余量 ' + r1(whi - smax) + ' ms');
    if (smin < wlo) no('最短间隔低于窗口下限：服务过早同样触发复位');
    else ok('最短间隔不低于窗口下限');

    var copies = n('copies'), cyc = n('cyc'), mem = n('mem'), gc = $('gc').value === '1', budget = n('budget');
    var tw = copies * cyc * mem, tg = gc ? 160 + 2 * mem : 0, tsd = tw + tg + 24;
    out.push('');
    out.push('【关机】写入 ' + copies + ' × ' + cyc + ' × ' + mem + ' = ' + tw + ' ms' + (gc ? '，Fee 整理 160 + 2 × ' + mem + ' = ' + tg + ' ms' : '') + '，其余步骤约 24 ms → ' + tsd + ' ms');
    if (tsd <= budget) ok('关机约 ' + tsd + ' ms ≤ 预算 ' + budget + ' ms，余量 ' + (budget - tsd) + ' ms');
    else no('关机约 ' + tsd + ' ms 超过预算 ' + budget + ' ms：瓶颈多半是存储主函数周期');
    if (gc && 160 > tHw) warn('Fee 整理一次擦除最长 160 ms > WDT 快速超时 ' + r1(tHw) + ' ms：务必确认 Fls 擦写不阻塞 CPU，且关机前已切到 SLOW 模式');

    out.push('');
    out.push(bad ? ['bad', '共 ' + bad + ' 处错误。'] : ['ok', '全部检查通过（⚠ 为提醒，不计入错误）。']);
    var box = $('out'); box.textContent = '';
    out.forEach(function (l) {
      var d = document.createElement('div');
      if (Array.isArray(l)) { d.className = l[0]; d.textContent = l[1]; } else d.textContent = l || ' ';
      box.appendChild(d);
    });
  }

  function init() {
    if (!document.getElementById('b07-lab')) return;
    $('load').addEventListener('click', load);
    $('run').addEventListener('click', run);
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
