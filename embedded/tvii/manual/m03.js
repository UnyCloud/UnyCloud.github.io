/* m03 地址计算器与位域解码器：基址、步长、偏移与位域均取自 Registers TRM 002-29852 Rev. *E；只读讲解用。 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('m03lab')) return;
  function hex(v) { var s = (v >>> 0).toString(16).toUpperCase(); while (s.length < 8) s = '0' + s; return '0x' + s.slice(0, 4) + '_' + s.slice(4); }

  /* 64-LQFP 引出的端口与位（D1 Table 14 第 38–51 页的 64-LQFP 列） */
  var BONDED = { 0: [0, 1, 2, 3], 2: [0, 1], 5: [0, 1], 6: [0, 1, 2, 3, 4, 5, 6], 7: [0, 1, 2], 8: [0, 1], 11: [0, 1, 2], 12: [0, 1],
    13: [0, 1, 2, 3], 14: [0, 1, 2], 18: [0, 1, 3, 4, 5, 6, 7], 21: [0, 1, 2, 3], 22: [0], 23: [3, 4, 5, 6, 7] };
  var HB1_SCB = { 0: 'SPI → 射频协处理器 A', 3: 'SPI/UART（装配选项）→ 无线协处理器 B', 4: 'SPI 三片选（SBC / 外部 NOR / 安全元件）', 5: '调试串口' };

  var IP = {
    gpio: { base: 0x40310000, stride: 0x80, max: 23, page: '第 980–1030 页', regs: [
      ['OUT', 0x00], ['OUT_CLR', 0x04], ['OUT_SET', 0x08], ['OUT_INV', 0x0C], ['IN', 0x10], ['INTR', 0x14], ['INTR_MASK', 0x18],
      ['INTR_MASKED', 0x1C], ['INTR_SET', 0x20], ['INTR_CFG', 0x40], ['CFG', 0x44], ['CFG_IN', 0x48], ['CFG_OUT', 0x4C], ['CFG_IN_AUTOLVL', 0x58]],
      name: function (n, r) { return 'GPIO_PRT' + n + '_' + r; } },
    hsiom: { base: 0x40300000, stride: 0x10, max: 23, page: '第 1031–1039 页', regs: [['PORT_SEL0', 0x0], ['PORT_SEL1', 0x4]],
      name: function (n, r) { return 'HSIOM_PRT' + n + '_' + r; } },
    scb: { base: 0x40600000, stride: 0x10000, max: 7, page: '第 7、1398–1439 页', regs: [
      ['CTRL', 0x0], ['STATUS', 0x4], ['SPI_CTRL', 0x20], ['UART_CTRL', 0x40], ['TX_CTRL', 0x200], ['TX_FIFO_CTRL', 0x204], ['RX_CTRL', 0x300], ['RX_FIFO_CTRL', 0x304]],
      name: function (n, r) { return 'SCB' + n + '_' + r; } },
    backup: { base: 0x40270000, stride: 0, max: 0, page: '第 8 页', regs: [
      ['CTL', 0x0], ['RTC_RW', 0x8], ['CAL_CTL', 0xC], ['STATUS', 0x10], ['RTC_TIME', 0x14], ['RTC_DATE', 0x18], ['INTR', 0x2C], ['RESET', 0x48], ['BREG0', 0x1000], ['BREG1', 0x1004]],
      name: function (n, r) { return 'BACKUP_' + r; } },
    cpuss: { base: 0x40200000, stride: 0, max: 0, page: '第 703 页', regs: [['IDENTITY', 0x0]],
      name: function (n, r) { return 'CPUSS_' + r; } }
  };

  function fillRegs() {
    var ip = IP[$('m03-ip').value], sel = $('m03-reg'), keep = sel.value;
    sel.innerHTML = '';
    ip.regs.forEach(function (r) { var o = document.createElement('option'); o.value = r[0]; o.textContent = r[0] + '（+0x' + r[1].toString(16).toUpperCase() + '）'; sel.appendChild(o); });
    if (keep) sel.value = keep;
    if (!sel.value) sel.selectedIndex = 0;
    var inst = $('m03-inst');
    inst.max = ip.max; inst.disabled = ip.max === 0;
    if (+inst.value > ip.max) inst.value = ip.max;
  }
  function calc() {
    var key = $('m03-ip').value, ip = IP[key], n = Math.max(0, Math.min(ip.max, parseInt($('m03-inst').value, 10) || 0));
    var r = ip.regs.filter(function (x) { return x[0] === $('m03-reg').value; })[0] || ip.regs[0];
    var addr = ip.base + n * ip.stride + r[1];
    var lines = [ip.name(n, r[0]) + ' = ' + hex(addr),
      '= 基址 ' + hex(ip.base) + (ip.stride ? ' + ' + n + ' × 0x' + ip.stride.toString(16).toUpperCase() : '') + ' + 偏移 0x' + r[1].toString(16).toUpperCase() + '   （D2 ' + ip.page + '）'];
    if (key === 'gpio' || key === 'hsiom') {
      var b = BONDED[n];
      lines.push(b ? '64-LQFP 上端口 ' + n + ' 引出：' + b.map(function (x) { return 'P' + n + '.' + x; }).join('、') : '注意：端口 ' + n + ' 在 64-LQFP 上没有引出任何脚，寄存器存在但没有对应的物理引脚。');
      if (n === 0) lines.push('端口 0 在整个系列只有 4 位（TRM 注：OUT4–OUT7 不可用）。');
    }
    if (key === 'scb') lines.push(HB1_SCB[n] ? '课堂板 HB-1：SCB' + n + ' 用作 ' + HB1_SCB[n] + '（假想板卡）' : '课堂板 HB-1 未使用 SCB' + n + '。');
    if (key === 'gpio' && r[0] === 'CFG') lines.push('提示：详情页印的 0x4031_0044 是端口 0 的地址，其他端口要按步长换算。');
    $('m03-addr').textContent = lines.join('\n');
  }

  var DM = ['HIGHZ 高阻', 'N/A 保留', 'PULLUP 电阻上拉', 'PULLDOWN 电阻下拉', 'OD_DRIVESLOW 开漏拉低', 'OD_DRIVESHIGH 开漏拉高', 'STRONG 推挽', 'PULLUP_DOWN 上下拉'];
  var MS = { 0: 'Cortex-M0+', 1: 'Crypto', 2: 'P-DMA0', 3: 'P-DMA1', 4: 'M-DMA0', 14: 'Cortex-M4F', 15: '调试接口 TAP' };
  function f(v, hi, lo) { return (v >>> lo) & ((1 << (hi - lo + 1)) - 1); }
  var DEC = {
    backup: { reset: 0x0, decode: function (v) {
      var cs = ['WCO', 'ALTBAK（借用 LFCLK）', 'ILO', 'LPECO_PRESCALER'][f(v, 9, 8)];
      var out = ['位 3     WCO_EN     = ' + f(v, 3, 3) + (f(v, 3, 3) ? '  WCO 已使能' : '  WCO 未使能'),
        '位 9:8   CLK_SEL    = ' + f(v, 9, 8) + '  RTC 时钟 = ' + cs,
        '位 13:12 PRESCALER  = ' + f(v, 13, 12) + (f(v, 13, 12) ? '  保留值！' : ''),
        '位 16    WCO_BYPASS = ' + f(v, 16, 16) + (f(v, 16, 16) ? '  WCO 脚输入时钟信号' : '  按接晶体方式')];
      if (f(v, 9, 8) === 0 || f(v, 3, 3)) out.push('HB-1：WCO 脚为空脚，RTC 选 WCO 或使能 WCO 都得不到时钟（见 c18）。');
      return out; }, mask: 0x00013308 },
    gpiocfg: { reset: 0x0, decode: function (v) {
      var out = [];
      for (var p = 7; p >= 0; p--) {
        var dm = f(v, 4 * p + 2, 4 * p), ie = f(v, 4 * p + 3, 4 * p + 3);
        out.push('脚 ' + p + '：IN_EN=' + ie + '，DRIVE_MODE=' + dm + ' ' + DM[dm] + (dm === 1 ? '  ← 保留值' : ''));
      }
      out.push('（以端口 18 为例：P18.2 在 64-LQFP 上未引出；P18.1 是模拟输入，应为 IN_EN=0、HIGHZ）');
      return out; }, mask: 0xFFFFFFFF },
    scbctrl: { reset: 0x0300400F, decode: function (v) {
      var mode = ['I2C', 'SPI', 'UART', 'Reserved（保留编码；复位值即为 3，说明未配置成任何协议）'][f(v, 25, 24)];
      var mw = ['BYTE', 'HALFWORD', 'WORD', 'N/A'][f(v, 15, 14)];
      var out = ['位 31    ENABLED   = ' + f(v, 31, 31) + (f(v, 31, 31) ? '  已使能' : '  未使能'),
        '位 28    EC_ACCESS = ' + f(v, 28, 28),
        '位 25:24 MODE      = ' + f(v, 25, 24) + '  ' + mode,
        '位 17    BLOCK     = ' + f(v, 17, 17) + '    位 16 ADDR_ACCEPT = ' + f(v, 16, 16),
        '位 15:14 MEM_WIDTH = ' + f(v, 15, 14) + '  ' + mw,
        '位 12    CMD_RESP_MODE = ' + f(v, 12, 12) + '   位 10 EZ_MODE = ' + f(v, 10, 10) + '   位 9 EC_OP_MODE = ' + f(v, 9, 9) + '   位 8 EC_AM_MODE = ' + f(v, 8, 8),
        '位 3:0   OVS       = ' + f(v, 3, 0) + '  每位 ' + (f(v, 3, 0) + 1) + ' 个 SCB 时钟'];
      if ((v >>> 0) === 0x0300400F) out.push('结论：与复位值完全相同 → 该 SCB 自复位后未被配置。');
      if (f(v, 25, 24) === 1 && (f(v, 3, 0) < 3)) out.push('注意：SPI 主机模式 OVS 有效范围是 [3, 15]。');
      if (f(v, 25, 24) === 2 && (f(v, 3, 0) < 7)) out.push('注意：UART 标准子模式 OVS 有效范围是 [7, 15]。');
      return out; }, mask: 0x9303D70F },
    ident: { reset: null, decode: function (v) {
      var ms = f(v, 11, 8);
      return ['位 0    P  = ' + f(v, 0, 0) + (f(v, 0, 0) ? '  特权' : '  用户'),
        '位 1    NS = ' + f(v, 1, 1) + (f(v, 1, 1) ? '  非安全' : '  安全'),
        '位 7:4  PC = ' + f(v, 7, 4) + '  保护上下文',
        '位 11:8 MS = ' + ms + '  ' + (MS[ms] || '（D1 Table 26 未列出）'),
        '复位值未定义：值由“读它的那次访问”实时决定。'];
    }, mask: 0x00000FF3 }
  };
  function decode() {
    var key = $('m03-dreg').value, d = DEC[key];
    var txt = $('m03-val').value.replace(/^0x/i, '').replace(/_/g, '');
    if (!/^[0-9a-fA-F]{1,8}$/.test(txt)) { $('m03-dec').innerHTML = '<span class="bad">请输入 1–8 位十六进制数。</span>'; return; }
    var v = parseInt(txt, 16) >>> 0;
    var lines = ['读数 ' + hex(v)].concat(d.decode(v));
    var rsv = (v & ~d.mask) >>> 0;
    if (rsv) lines.push('保留位（None）上有 1：' + hex(rsv) + '，读数可疑或寄存器选错。');
    $('m03-dec').textContent = lines.join('\n');
    $('m03-reset').disabled = d.reset === null;
  }
  $('m03-ip').addEventListener('change', function () { $('m03-reg').value = ''; fillRegs(); calc(); });
  $('m03-reg').addEventListener('change', calc);
  $('m03-inst').addEventListener('input', calc);
  $('m03-dreg').addEventListener('change', function () {
    var d = DEC[this.value];
    $('m03-val').value = d.reset === null ? '00000001' : hex(d.reset).slice(2).replace('_', '');
    decode();
  });
  $('m03-val').addEventListener('input', decode);
  $('m03-reset').addEventListener('click', function () {
    var d = DEC[$('m03-dreg').value];
    if (d.reset !== null) { $('m03-val').value = hex(d.reset).slice(2).replace('_', ''); decode(); }
  });
  fillRegs(); $('m03-reg').value = 'CFG'; calc();
  $('m03-dreg').value = 'scbctrl'; decode();
})();
