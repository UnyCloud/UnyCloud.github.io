// c14 课堂实验：在课堂板 HB-1 上选择低功耗方式与唤醒源，查看能否唤醒以及醒来的路径。
// 判定依据为公开手册的通用规则加上假想板卡的连线；不代表任何产品的真实策略。
(function () {
  var form = document.getElementById('pm-lab');
  if (!form) return;
  form.hidden = false;
  var out = document.getElementById('pm-out');
  var MODES = {
    sleep: { name: 'Sleep（两核 WFI）', cur: '毫安级（SID53A4：8 MHz IMO 时典型 4 mA，5 V、25 °C）', back: '中断返回原处继续执行', ram: '全部保持' },
    deep: { name: 'DeepSleep', cur: '数十微安级（SID59A：保持 64 KB SRAM 时 35 µA / 130 µA 两档数值，见原表条件）', back: '中断返回原处继续执行；IMO 下约 10–20 µs（SID63/63C）', ram: '按 32 KB 粒度选择保持（SRAM0），SRAM1 全保持或全不保持' },
    hib: { name: 'Hibernate', cur: '约 5 µA（SID62：ILO0/WDT 运行，25 °C、5.5 V）', back: '经复位重新启动：ROM 启动 + Flash 启动 + 应用初始化', ram: '不保持；仅 PWR_HIBERNATE 与 PWR_HIB_DATA、备份寄存器、RTC 保留' },
    off: { name: 'SBC 关断 VCC1（MCU 断电）', cur: 'MCU 为 0；整板由 SBC 自身睡眠电流决定', back: '上电复位，完整冷启动', ram: '全部丢失' }
  };
  // 每个唤醒源在各模式下的结论：[可否, 说明]
  var SRC = {
    sbcint: { name: 'SBC_INT_N（P2.1 下降沿）', sleep: [1, 'GPIO 中断'], deep: [1, 'GPIO 中断可唤醒 DeepSleep'], hib: [0, 'P2.1 不是 Hibernate 唤醒脚；64-LQFP 只有 P23.7 带 HIBERNATE_WAKEUP[1]'], off: [1, 'SBC 重新打开 VCC1，本质是上电，不是 MCU 唤醒'] },
    copa: { name: 'COPA_ALIVE（P14.2 边沿）', sleep: [1, 'GPIO 中断'], deep: [1, 'GPIO 中断可唤醒 DeepSleep（前提：协处理器在 MCU 睡眠时仍有供电并会翻转该线）'], hib: [0, '不是 Hibernate 唤醒脚'], off: [0, 'MCU 无电，无法感知'] },
    can: { name: 'CAN 总线报文（经 CANA）', sleep: [1, 'CAN 控制器在 Sleep 下仍工作'], deep: [0, 'CAN FD 控制器需要高速时钟，DeepSleep 下不工作；可改为 SBC 检测总线唤醒后拉 SBC_INT_N'], hib: [0, '同上，且 SBC_INT_N 不是 Hibernate 唤醒脚'], off: [1, '由 SBC 的总线唤醒功能打开 VCC1（取决于 SBC 配置）'] },
    tdi: { name: 'P23.7（调试口 TDI）电平', sleep: [1, 'GPIO 中断'], deep: [1, 'GPIO 中断'], hib: [1, '64-LQFP 唯一的 Hibernate 唤醒脚，但在 HB-1 上接调试连接器，现场悬空或被调试器驱动，不适合作产品唤醒源'], off: [0, 'MCU 无电'] },
    wdt: { name: 'WDT（ILO0）', sleep: [1, '中断'], deep: [1, 'WDT 中断可唤醒'], hib: [1, '需设 PWR_HIBERNATE.MASK_HIBWDT；醒来经复位'], off: [0, 'MCU 无电'] },
    rtc: { name: 'RTC 闹钟（ILO0 计时，板上无 WCO）', sleep: [1, '中断'], deep: [1, 'RTC 闹钟可唤醒'], hib: [1, '需设 MASK_HIBALARM；ILO 精度有限，闹钟时间只能粗略'], off: [0, 'MCU 无电'] },
    evtgen: { name: 'EVTGEN 周期唤醒', sleep: [1, '中断或触发'], deep: [1, 'EVTGEN 支持 DeepSleep 周期唤醒'], hib: [0, 'EVTGEN 在 Hibernate 下不工作'], off: [0, 'MCU 无电'] },
    uart: { name: '调试串口 RX（P7.0，SCB5）', sleep: [1, 'SCB 中断'], deep: [0, 'DeepSleep 可唤醒的 SCB 实例见手册（DeepSleep 稳压器只给 SCB0 供电）；SCB5 不行，可把 P7.0 当 GPIO 中断用'], hib: [0, '不是唤醒脚'], off: [0, 'MCU 无电'] }
  };
  function run() {
    var m = document.getElementById('pm-mode').value, s = document.getElementById('pm-src').value;
    var dbg = document.getElementById('pm-dbg').checked;
    var M = MODES[m], S = SRC[s], r = S[m];
    var lines = [];
    lines.push('目标：' + M.name + '    唤醒源：' + S.name);
    if (dbg && m === 'deep') lines.push('<span class="bad">调试器已连接：进入 DeepSleep 会退化为 Sleep，电流和唤醒时间都不代表真实情况</span>');
    if (dbg && m === 'hib') lines.push('<span class="bad">调试器已连接：调试会话不能阻止进入 Hibernate，进入后调试连接会断开</span>');
    lines.push((r[0] ? '<span class="ok">能唤醒</span>' : '<span class="bad">不能唤醒</span>') + '：' + r[1]);
    lines.push('醒来路径：' + M.back);
    lines.push('RAM：' + M.ram);
    lines.push('MCU 电流量级：' + M.cur);
    if (m === 'hib') lines.push('注意：Hibernate 下 BOD/OVD 不工作，电源异常只能靠外部复位（HB-1 由 SBC 拉 XRES）');
    out.innerHTML = lines.join('\n');
  }
  ['pm-mode', 'pm-src', 'pm-dbg'].forEach(function (id) { document.getElementById(id).addEventListener('change', run); });
  run();
})();
