// c06 引脚路径追踪器：课堂板 HB-1（假想板卡）的引脚，地址公式取自 D2，规则取自 D3 §22。只做纸面检查。
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('pin-lab')) return;

  // kind: in 输入 / out 输出 / od 开漏输出 / an 模拟 / nc 未接
  var PINS = [
    { net: 'COPA_SPI_MISO', pin: 1, port: 0, bit: 0, type: 'GPIO_ENH', dom: 'VDDD', funcs: [['SCB0 SPI MISO（DS#2）', 30, 'in']] },
    { net: 'COPA_SPI_MOSI', pin: 2, port: 0, bit: 1, type: 'GPIO_ENH', dom: 'VDDD', funcs: [['SCB0 SPI MOSI（DS#2）', 30, 'out']] },
    { net: 'COPA_SPI_CLK', pin: 3, port: 0, bit: 2, type: 'GPIO_ENH', dom: 'VDDD', funcs: [['SCB0 SPI CLK（DS#2）', 30, 'out']] },
    { net: 'COPA_SPI_CS', pin: 4, port: 0, bit: 3, type: 'GPIO_ENH', dom: 'VDDD', funcs: [['SCB0 SPI SEL0（DS#2）', 30, 'out']] },
    { net: 'SBC_INT_N', pin: 6, port: 2, bit: 1, type: 'GPIO_STD', dom: 'VDDD', ext: '外部 47 kΩ 上拉', funcs: [['GPIO 输入', 0, 'in']] },
    { net: 'CANB_STB', pin: 8, port: 5, bit: 1, type: 'GPIO_STD', dom: 'VDDD', funcs: [['GPIO 输出', 0, 'out']] },
    { net: 'SPI4_MISO', pin: 9, port: 6, bit: 0, type: 'GPIO_STD', dom: 'VDDD（64-LQFP）', funcs: [['SCB4 SPI MISO（ACT#7）', 19, 'in']] },
    { net: 'SPI4_CLK', pin: 11, port: 6, bit: 2, type: 'GPIO_STD', dom: 'VDDD（64-LQFP）', funcs: [['SCB4 SPI CLK（ACT#7）', 19, 'out']] },
    { net: 'DBG_UART_RX', pin: 18, port: 7, bit: 0, type: 'GPIO_STD', dom: 'VDDD（64-LQFP）', funcs: [['SCB5 UART RX（ACT#5）', 17, 'in']] },
    { net: 'CANA_TXD', pin: 21, port: 8, bit: 0, type: 'GPIO_STD', dom: 'VDDD（64-LQFP）', funcs: [['CAN0 通道 0 TX（ACT#9）', 21, 'out']] },
    { net: 'CANA_RXD', pin: 22, port: 8, bit: 1, type: 'GPIO_STD', dom: 'VDDD（64-LQFP）', funcs: [['CAN0 通道 0 RX（ACT#9）', 21, 'in']] },
    { net: 'COPB_RST_N', pin: 24, port: 11, bit: 1, type: 'GPIO_STD', dom: 'VDDIO_2', ext: '原理图标注开漏', funcs: [['GPIO 输出（开漏）', 0, 'od']] },
    { net: 'COPA_RST_N', pin: 31, port: 12, bit: 1, type: 'GPIO_STD', dom: 'VDDIO_2', ext: '原理图标注开漏', funcs: [['GPIO 输出（开漏）', 0, 'od']] },
    { net: 'COPB_LINK_0', pin: 34, port: 13, bit: 0, type: 'GPIO_STD', dom: 'VDDIO_2', ext: '装配选项', funcs: [['SCB3 UART RX（ACT#5）', 17, 'in'], ['SCB3 SPI MISO（ACT#7）', 19, 'in']] },
    { net: 'COPB_LINK_1', pin: 35, port: 13, bit: 1, type: 'GPIO_STD', dom: 'VDDIO_2', ext: '装配选项', funcs: [['SCB3 UART TX（ACT#5）', 17, 'out'], ['SCB3 SPI MOSI（ACT#7）', 19, 'out']] },
    { net: 'COPB_LINK_2', pin: 36, port: 13, bit: 2, type: 'GPIO_STD', dom: 'VDDIO_2', ext: '装配选项', funcs: [['SCB3 UART RTS（ACT#5）', 17, 'out'], ['SCB3 SPI CLK（ACT#7）', 19, 'out']] },
    { net: 'COPB_LINK_3', pin: 37, port: 13, bit: 3, type: 'GPIO_STD', dom: 'VDDIO_2', ext: '装配选项', funcs: [['SCB3 UART CTS（ACT#5）', 17, 'in'], ['SCB3 SPI SEL0（ACT#7）', 19, 'out']] },
    { net: 'CANB_TXD', pin: 38, port: 14, bit: 0, type: 'GPIO_STD', dom: 'VDDIO_2', funcs: [['CAN1 通道 0 TX（ACT#9）', 21, 'out']] },
    { net: 'COPA_ALIVE', pin: 40, port: 14, bit: 2, type: 'GPIO_STD', dom: 'VDDIO_2', funcs: [['GPIO 输入', 0, 'in']] },
    { net: 'PWR5V_EN', pin: 41, port: 18, bit: 0, type: 'GPIO_STD', dom: 'VDDD', funcs: [['GPIO 输出', 0, 'out']] },
    { net: 'AI_VBAT', pin: 42, port: 18, bit: 1, type: 'GPIO_STD', dom: 'VDDD', ext: '分压 + 1 nF', funcs: [['ADC[2]_1 模拟输入', 0, 'an']] },
    { net: 'ICAN_TXD', pin: 46, port: 18, bit: 6, type: 'GPIO_STD', dom: 'VDDD', funcs: [['CAN1 通道 2 TX（ACT#9）', 21, 'out']] },
    { net: '（未接）WCO_IN', pin: 50, port: 21, bit: 0, type: 'GPIO_STD', dom: 'VDDD', funcs: [['未使用', 0, 'nc']] }
  ];
  var MODES = { 0: 'HIGHZ', 2: 'PULLUP', 3: 'PULLDOWN', 4: 'OD_DRIVESLOW', 5: 'OD_DRIVESHIGH', 6: 'STRONG', 7: 'PULLUP_DOWN' };
  var hex = function (v) { return '0x' + v.toString(16).toUpperCase(); };

  var netSel = $('c6-net'), funcSel = $('c6-func');
  PINS.forEach(function (p, i) {
    var o = document.createElement('option');
    o.value = i; o.textContent = p.net + '（第 ' + p.pin + ' 脚，P' + p.port + '.' + p.bit + '）';
    netSel.appendChild(o);
  });
  function fillFuncs() {
    funcSel.innerHTML = '';
    PINS[netSel.value].funcs.forEach(function (f, i) {
      var o = document.createElement('option'); o.value = i; o.textContent = f[0]; funcSel.appendChild(o);
    });
  }
  netSel.addEventListener('change', fillFuncs);
  fillFuncs();
  // 默认示例：P13.2
  netSel.value = PINS.findIndex(function (p) { return p.net === 'COPB_LINK_2'; }); fillFuncs(); funcSel.value = 1;
  $('c6-mode').value = '6';

  $('c6-run').addEventListener('click', function () {
    var p = PINS[netSel.value], f = p.funcs[funcSel.value], kind = f[2];
    var mode = parseInt($('c6-mode').value, 10), inen = $('c6-inen').checked;
    var hsReg = 0x40300000 + 0x10 * p.port + (p.bit < 4 ? 0 : 4);
    var hsLo = 8 * (p.bit % 4);
    var cfgReg = 0x40310000 + 0x80 * p.port + 0x44;
    var dmLo = 4 * p.bit;
    var L = [];
    L.push(p.net + '：64-LQFP 第 ' + p.pin + ' 脚 → P' + p.port + '.' + p.bit + '（' + p.type + '，电源域 ' + p.dom + '）' + (p.ext ? '；板上：' + p.ext : ''));
    L.push('功能：' + f[0] + ' → HSIOM 值 ' + f[1] + (f[1] === 0 ? '（GPIO 寄存器控制）' : ''));
    L.push('HSIOM_PRT' + p.port + '_PORT_SEL' + (p.bit < 4 ? 0 : 1) + ' @ ' + hex(hsReg) + '，IO' + p.bit + '_SEL 位 [' + (hsLo + 4) + ':' + hsLo + ']');
    L.push('GPIO_PRT' + p.port + '_CFG @ ' + hex(cfgReg) + '，DRIVE_MODE' + p.bit + ' 位 [' + (dmLo + 2) + ':' + dmLo + ']，IN_EN' + p.bit + ' 位 [' + (dmLo + 3) + ']');
    L.push('你的选择：DRIVE_MODE=' + mode + '（' + MODES[mode] + '），IN_EN=' + (inen ? 1 : 0));
    L.push('');
    var warn = [], good = [];
    if (kind === 'an') {
      if (mode !== 0) warn.push('模拟输入应为 HIGHZ；内部上/下拉（25–100 kΩ）会与外部分压并联，读数偏差。');
      if (inen) warn.push('模拟输入应关闭输入缓冲，避免直通电流（D3 §22.11.2）。');
    } else if (kind === 'nc') {
      if (mode !== 0 || inen) warn.push('未使用的脚建议保持复位默认：HIGHZ、IN_EN=0（D3 §22.6.1）。');
    } else if (kind === 'in') {
      if (!inen) warn.push('数字输入必须打开输入缓冲 IN_EN，否则读不到电平。');
      if (mode === 6) warn.push('输入脚选 STRONG 不合适；外设或 GPIO 一旦驱动会与对端冲突。');
      if (mode === 4 || mode === 5) warn.push('输入脚一般不用开漏模式。');
      if (p.ext && /上拉/.test(p.ext) && mode === 3) warn.push('板上已有外部上拉，再开内部下拉会形成分压。');
      if (mode === 3 && /MISO/.test(f[0])) good.push('MISO 用下拉可以在片选无效时得到确定的 0，需确认对端驱动能力。');
    } else if (kind === 'out') {
      if (mode === 0) warn.push('输出脚为 HIGHZ 时不会驱动引脚。');
      if (mode === 4 || mode === 5) warn.push('普通推挽输出不需要开漏；除非是线与或外部上/下拉的网络。');
      if (inen && mode === 6) good.push('输出脚打开 IN_EN 可以用 GPIO_PRTx_IN 回读实际电平，用于诊断；但会略增功耗。');
    } else if (kind === 'od') {
      if (mode === 6) warn.push('原理图标注开漏，却配成推挽：与其他驱动源同时作用时会出现中间电平或过流。建议 4（OD_DRIVESLOW）。');
      if (mode === 0) warn.push('HIGHZ 无法拉低复位线。');
      if (mode === 4) good.push('开漏拉低：写 0 拉低，写 1 释放，由外部上拉拉高。打开 IN_EN 后可回读确认是否被他方拉住。');
    }
    if (f[1] === 0 && kind !== 'an' && kind !== 'nc' && p.funcs.length === 1) good.push('GPIO 功能：由 AUTOSAR Dio 读写；Port 配置先写电平、再设方向（SWS_Port_00055）。');
    if (p.funcs.length > 1) good.push('该脚属于装配选项：HSIOM 必须与板上实际贴装的电阻组一致，Port 中建议设为模式不可改。');
    if (!warn.length) L.push('<span class="ok">[未发现明显冲突]</span>');
    warn.forEach(function (w) { L.push('<span class="bad">[冲突]</span> ' + w); });
    good.forEach(function (g) { L.push('<span class="ok">[提示]</span> ' + g); });
    $('c6-out').innerHTML = L.join('\n');
  });
})();
