/* a04 交互实验：Adc 流式结果缓冲布局；Icu 测量模式选择。纯纸面计算，数值为假想。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }

  /* 实验一：按 SWS ADC 第 29–30 页的示例规则，缓冲按通道分块排列 */
  function adc() {
    var out = $('a04-adc-out');
    if (!out) return;
    var n = parseInt($('a04-ch').value, 10);
    var s = parseInt($('a04-ns').value, 10);
    var mode = $('a04-bm').value;
    var r = Math.max(0, Math.min(40, parseInt($('a04-rd').value, 10) || 0));
    var lines = [];
    lines.push('缓冲长度 = ' + n + ' 通道 × ' + s + ' 样本 = ' + (n * s) + ' 个 Adc_ValueGroupType');
    var stored = Math.min(r, s);
    var round = []; // 每个样本槽里放的是第几轮
    for (var j = 0; j < s; j++) round.push(0);
    for (var k = 1; k <= r; k++) {
      if (mode === 'linear' && k > s) break;
      round[(k - 1) % s] = k;
    }
    var latest = r === 0 ? -1 : (mode === 'linear' ? stored - 1 : (r - 1) % s);
    var row = [];
    for (var c = 0; c < n; c++) {
      for (var t = 0; t < s; t++) {
        var idx = c * s + t;
        var tag = round[t] ? ('CH' + c + '·第' + round[t] + '轮') : ('CH' + c + '·空');
        if (t === latest) tag = '[' + tag + ']';
        row.push(idx + ':' + tag);
      }
    }
    for (var i = 0; i < row.length; i += s) lines.push('  ' + row.slice(i, i + s).join('  '));
    var status = r === 0 ? 'ADC_BUSY（已启动，尚无结果）' : (r < s ? 'ADC_COMPLETED' : 'ADC_STREAM_COMPLETED');
    lines.push('');
    lines.push('Adc_GetGroupStatus → ' + status + '（假设期间没有读取）');
    if (r === 0) {
      lines.push('Adc_GetStreamLastPointer → 返回 0，指针置 NULL');
    } else {
      lines.push('Adc_GetStreamLastPointer → 返回 ' + stored + '，指针指向下标 ' + latest + '（CH0 最新值）');
      for (var c2 = 1; c2 < n; c2++) lines.push('  CH' + c2 + ' 最新值在下标 ' + latest + ' + ' + c2 + '×' + s + ' = ' + (latest + c2 * s));
    }
    if (mode === 'linear' && r > s) lines.push('注意：线性缓冲在第 ' + s + ' 轮后已满，驱动停止转换，后续触发不再写入。');
    if (mode === 'circular' && r > s) lines.push('注意：环形缓冲已回绕 ' + Math.floor((r - 1) / s) + ' 次，最老的样本已被覆盖。');
    out.textContent = lines.join('\n');
  }

  /* 实验二：Icu 模式选择与 16 位回绕检查 */
  var MAP = {
    duty:   ['ICU_MODE_SIGNAL_MEASUREMENT', 'ICU_DUTY_CYCLE', 'Icu_StartSignalMeasurement → 周期性 Icu_GetDutyCycleValues', '一对相干值；读过一次再读返回 0'],
    high:   ['ICU_MODE_SIGNAL_MEASUREMENT', 'ICU_HIGH_TIME', 'Icu_StartSignalMeasurement → Icu_GetTimeElapsed', '读过一次再读返回 0'],
    period: ['ICU_MODE_SIGNAL_MEASUREMENT', 'ICU_PERIOD_TIME', 'Icu_StartSignalMeasurement → Icu_GetTimeElapsed', '周期起始沿由 IcuDefaultStartEdge 决定'],
    edge:   ['ICU_MODE_SIGNAL_EDGE_DETECT', '—', 'Icu_SetActivationCondition(ICU_FALLING_EDGE) → Icu_EnableNotification / Icu_EnableEdgeDetection → Icu_GetInputState', '通知每个沿调用一次；GetInputState 返回 ACTIVE 后复位为 IDLE'],
    count:  ['ICU_MODE_EDGE_COUNTER', '—', 'Icu_ResetEdgeCount → Icu_EnableEdgeCount → Icu_GetEdgeNumbers', '计数器位宽决定上限，16 位时 65 535 后回绕'],
    ts:     ['ICU_MODE_TIMESTAMP', '—', 'Icu_StartTimestamp(Channel, BufferPtr, BufferSize, NotifyInterval) → Icu_GetTimestampIndex', 'NotifyInterval 不能为 0；相邻时间戳相减按模 65 536']
  };
  function icu() {
    var out = $('a04-icu-out');
    if (!out) return;
    var q = $('a04-q').value;
    var f = parseFloat($('a04-f').value);
    var t = parseFloat($('a04-t').value);
    var m = MAP[q];
    var lines = ['模式：' + m[0], '属性：' + m[1], '服务：' + m[2], '注意：' + m[3]];
    if (f > 0 && t > 0) {
      var ticks = t * f; // ms × kHz = 拍
      var res = 1000 / f; // µs
      lines.push('');
      lines.push(t + ' ms × ' + f + ' kHz = ' + Math.round(ticks) + ' 拍，分辨率 ' + (res >= 1 ? res.toFixed(3).replace(/\.?0+$/, '') + ' µs' : (res * 1000).toFixed(1) + ' ns'));
      if (q === 'count' || q === 'edge') {
        lines.push('（这一问题不涉及时间测量，计数时钟只影响时间戳类功能）');
      } else if (ticks <= 65535) {
        lines.push('≤ 65 535：16 位计数器一次回绕内可以测完。');
      } else {
        var fmax = 65535 / t;
        lines.push('> 65 535：16 位计数器会回绕，结果不可信。');
        lines.push('改法：计数时钟降到 ≤ ' + fmax.toFixed(1) + ' kHz，或改用组 2 的 32 位计数器（数量只有 8 个）。');
      }
    }
    out.textContent = lines.join('\n');
  }

  function bind(ids, fn) {
    ids.forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('change', fn); el.addEventListener('input', fn); }
    });
    fn();
  }
  function init() {
    bind(['a04-ch', 'a04-ns', 'a04-bm', 'a04-rd'], adc);
    bind(['a04-q', 'a04-f', 'a04-t'], icu);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
