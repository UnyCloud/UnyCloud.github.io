/* a14 交互实验：课堂板 HB-1 睡眠流程检查器。规则来自 c14 与本章正文，只做纸面判断。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function on(id) { return $(id).checked; }

  var SRC = [
    { id: 's-sbc', name: 'SBC_INT_N（P2.1）', deep: 'ok', hib: false },
    { id: 's-copa', name: '协处理器心跳（P14.2）', deep: 'ok', hib: false },
    { id: 's-can', name: 'CAN 控制器直接收报文', deep: 'no', hib: false },
    { id: 's-p237', name: 'P23.7（调试口 TDI）', deep: 'warn', hib: true },
    { id: 's-rtc', name: 'RTC 闹钟（ILO0）', deep: 'ok', hib: true, periodic: true },
    { id: 's-wdt', name: 'WDT 告警 / 超时', deep: 'ok', hib: true, periodic: true },
    { id: 's-evt', name: 'EVTGEN 周期唤醒', deep: 'ok', hib: false, periodic: true }
  ];

  function run() {
    var plan = $('p-plan').value, out = $('p-out'), L = [], bad = 0, warn = 0;
    function ok(t) { L.push('<span class="ok">✓ ' + t + '</span>'); }
    function no(t) { L.push('<span class="bad">✗ ' + t + '</span>'); bad++; }
    function wn(t) { L.push('△ ' + t); warn++; }
    var chosen = SRC.filter(function (s) { return on(s.id); });
    var needExt = on('c-ext'), upper = parseFloat($('c-wdt').value), intv = parseFloat($('c-int').value);

    if (plan === 'A') {
      L.push('方案 A：EcuM 目标 SLEEP（Halt），Mcu_SetMode 进入 DeepSleep，醒来走 WakeupRestart。');
      if (!chosen.length) no('没有选任何唤醒源：只能靠外部复位醒来。');
      chosen.forEach(function (s) {
        if (s.deep === 'ok') ok(s.name + '：DeepSleep 下可用。');
        else if (s.deep === 'warn') wn(s.name + '：能作 GPIO 中断，但它接调试连接器，现场电平不可控。');
        else no(s.name + '：DeepSleep 下没有高速时钟，CAN 控制器不工作；改用 SBC 的总线唤醒（经 SBC_INT_N）。');
      });
      if (needExt && !on('s-sbc')) no('要求总线唤醒，却没有使能 SBC_INT_N。');
      if (on('c-dbg')) no('调试器连接中：DeepSleep 会被替换成 Sleep，电流和唤醒行为都不代表实际情况。');
      if (!on('c-cm0')) no('CM0+ 没有进入睡眠：两核都睡芯片才进入 DeepSleep。');
      if (!on('c-nvm')) no('NvM / Fee / Fls 还有作业：BswM 的“可以睡了”条件不应成立。');
      if (!on('c-pll')) no('PLL 仍以 ECO 为参考：进入 DeepSleep 前要先切换时钟（c14）。');
      if (!on('c-dma')) no('P-DMA 仍在传输：进入前要停止相关驱动。');
      if (!on('c-cs')) wn('片选和复位线没有切回 GPIO：睡眠中可能变成外设的空闲电平。');
      wdtCheck();
    } else if (plan === 'B') {
      L.push('方案 B：Hibernate 醒来即复位，应放在 OFF 目标（EcuM_AL_SwitchOff），醒来走完整 STARTUP。');
      if (!chosen.length) no('没有选任何唤醒源：只能靠外部复位或断电醒来。');
      chosen.forEach(function (s) {
        if (!s.hib) no(s.name + '：不能唤醒 Hibernate。');
        else if (s.id === 's-p237') wn(s.name + '：64-LQFP 上唯一的 Hibernate 唤醒脚，但在 HB-1 上是调试口，不适合产品。');
        else ok(s.name + '：Hibernate 下可用。');
      });
      if (needExt) no('要求外部事件（总线、SBC）唤醒：HB-1 上 Hibernate 只剩定时类唤醒，做不到。');
      if (!on('c-nvm')) no('NvM 还有作业：Hibernate 后 SRAM 不保留，未写完的数据会丢失。');
      if (on('c-dbg')) wn('调试器连接中：调试会话不能阻止进入 Hibernate，进入后连接断开。');
      wdtCheck();
    } else {
      L.push('方案 C：EcuM_AL_SwitchOff 经 SPI4 让 SBC 关掉 MCU 供电；SBC 负责检测唤醒并重新上电。');
      if (chosen.length) wn('MCU 侧选的唤醒源在断电后都不起作用；唤醒能力完全取决于 SBC 的配置（待核实）。');
      ok('总线唤醒、本地唤醒由 SBC 检测，不受 64-LQFP 引脚限制。');
      if (!on('c-nvm')) no('NvM 还有作业：断电会截断写入，关机流程必须等 NvM 完成。');
      ok('MCU 无电，WDT 不需要服务；醒来后按上电复位处理，用 EcuM_StartCheckWakeup 读 SBC 唤醒原因。');
      if (needExt) ok('满足外部唤醒要求，但每次唤醒都要完整启动，响应时间比方案 A 长。');
    }

    function wdtCheck() {
      if (isNaN(upper) || isNaN(intv) || upper <= 0 || intv <= 0) { no('请填写 WDT 上限和唤醒间隔。'); return; }
      var eff = upper / 1.05;
      var periodic = chosen.some(function (s) { return s.periodic && (plan === 'A' || s.hib); });
      if (!periodic) {
        no('没有周期唤醒源，而 WDT 在低功耗下继续计数：最迟约 ' + eff.toFixed(2) + ' s 后被 WDT 复位。');
      } else if (intv > eff) {
        no('唤醒间隔 ' + intv + ' s 超过 WDT 上限在 ILO0 最快时的实际值 ' + eff.toFixed(2) + ' s。');
      } else {
        ok('唤醒间隔 ' + intv + ' s ≤ WDT 实际上限 ' + eff.toFixed(2) + ' s（ILO0 +5%），余量 ' + (eff - intv).toFixed(2) + ' s。');
      }
    }

    L.push('');
    L.push(bad ? '<span class="bad">有 ' + bad + ' 项会导致睡不下去、醒不过来或被复位。</span>'
      : (warn ? '没有致命问题，' + warn + ' 项需要留意。' : '<span class="ok">检查通过。</span>'));
    out.innerHTML = L.join('\n');
  }

  function init() {
    var lab = $('a14-lab');
    if (!lab) return;
    lab.hidden = false;
    $('p-go').addEventListener('click', run);
    $('p-plan').addEventListener('change', run);
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
