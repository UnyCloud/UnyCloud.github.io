// m05 三向查询器：课堂板 HB-1（假想板卡）的引脚，复用信息取自 D1 Table 14/16（页码见 pg），HSIOM 地址公式取自 D2 第 1037 页。
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('m5-lab')) return;

  // pin: 64-LQFP 脚号；use: [功能, 所在列, HSIOM 值]；alt: 同脚其他已核对功能；pg: D1 页码（T14 / T16）
  var P = [
    { net: 'COPA_SPI_MISO', pin: 1, port: 0, bit: 0, use: [['SCB0_MISO (0)', 'DS#2（表头 HCon#30）', 30]], alt: 'ACT#5 SCB0_RX (0)', pg: '39 / 54' },
    { net: 'COPA_SPI_MOSI', pin: 2, port: 0, bit: 1, use: [['SCB0_MOSI (0)', 'DS#2（HCon#30）', 30]], alt: 'ACT#5 SCB0_TX (0)', pg: '39 / 54' },
    { net: 'COPA_SPI_CLK', pin: 3, port: 0, bit: 2, use: [['SCB0_CLK (0)', 'DS#2（HCon#30）', 30]], alt: 'DS#0 SCB0_SCL (0)；ACT#5 SCB0_RTS (0)；ACT#9 CAN0_1_TX', pg: '39 / 54' },
    { net: 'COPA_SPI_CS', pin: 4, port: 0, bit: 3, use: [['SCB0_SEL0 (0)', 'DS#2（HCon#30）', 30]], alt: 'DS#0 SCB0_SDA (0)；ACT#5 SCB0_CTS (0)；ACT#9 CAN0_1_RX', pg: '39 / 54' },
    { net: 'DBG_TRST', pin: 5, port: 2, bit: 0, use: [['SWJ_TRSTN', 'DS#1（HCon#29）', 29]], alt: 'ACT#9 CAN0_0_TX；DS#2 SCB0_SEL1 (0)', pg: '39 / 54' },
    { net: 'SBC_INT_N', pin: 6, port: 2, bit: 1, use: [['GPIO 输入（外部 47 kΩ 上拉）', 'GPIO', 0]], alt: 'ACT#5 SCB7_TX (0)；ACT#8 LIN0_TX；ACT#9 CAN0_0_RX；DS#2 SCB0_SEL2 (0)', pg: '39 / 54' },
    { net: 'CANB_STB', pin: 8, port: 5, bit: 1, use: [['GPIO 输出', 'GPIO', 0]], alt: '', pg: '41 / 56' },
    { net: 'SPI4_MISO', pin: 9, port: 6, bit: 0, use: [['SCB4_MISO', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[0]_0', pg: '41 / 56' },
    { net: 'SPI4_MOSI', pin: 10, port: 6, bit: 1, use: [['SCB4_MOSI', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[0]_1', pg: '41 / 56' },
    { net: 'SPI4_CLK', pin: 11, port: 6, bit: 2, use: [['SCB4_CLK', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[0]_2', pg: '41 / 57' },
    { net: 'SPI4_CS0（SBC）', pin: 12, port: 6, bit: 3, use: [['SCB4_SEL0', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[0]_3', pg: '41 / 57' },
    { net: 'SPI4_CS1（外部 NOR）', pin: 13, port: 6, bit: 4, use: [['SCB4_SEL1', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[0]_4', pg: '41 / 57' },
    { net: 'SPI4_CS2（安全元件）', pin: 14, port: 6, bit: 5, use: [['SCB4_SEL2', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[0]_5', pg: '42 / 57' },
    { net: 'DBG_UART_RX', pin: 18, port: 7, bit: 0, use: [['SCB5_RX', 'ACT#5（HCon#17）', 17]], alt: 'Analog ADC[0]_8', pg: '42 / 57' },
    { net: 'DBG_UART_TX', pin: 19, port: 7, bit: 1, use: [['SCB5_TX', 'ACT#5（HCon#17）', 17]], alt: 'Analog ADC[0]_9', pg: '42 / 57' },
    { net: 'CANA_TXD', pin: 21, port: 8, bit: 0, use: [['CAN0_0_TX', 'ACT#9（HCon#21）', 21]], alt: '', pg: '42 / 58' },
    { net: 'CANA_RXD', pin: 22, port: 8, bit: 1, use: [['CAN0_0_RX', 'ACT#9（HCon#21）', 21]], alt: 'Analog ADC[0]_16', pg: '43 / 58' },
    { net: 'SE_RST_N', pin: 23, port: 11, bit: 0, use: [['GPIO 输出', 'GPIO', 0]], alt: 'Analog ADC[0]_M', pg: '44 / 59' },
    { net: 'COPB_RST_N', pin: 24, port: 11, bit: 1, use: [['GPIO 开漏输出', 'GPIO', 0]], alt: 'Analog ADC[1]_M', pg: '44 / 59' },
    { net: 'COPB_HS_IN', pin: 25, port: 11, bit: 2, use: [['GPIO 输入', 'GPIO', 0]], alt: 'Analog ADC[2]_M', pg: '44 / 60' },
    { net: 'COPB_HS_OUT', pin: 30, port: 12, bit: 0, use: [['GPIO 输出', 'GPIO', 0]], alt: 'ACT#9 CAN0_2_TX；Analog ADC[1]_4', pg: '44 / 60' },
    { net: 'COPA_RST_N', pin: 31, port: 12, bit: 1, use: [['GPIO 开漏输出', 'GPIO', 0]], alt: 'ACT#9 CAN0_2_RX；Analog ADC[1]_5', pg: '44 / 60' },
    { net: 'COPB_LINK_0', pin: 34, port: 13, bit: 0, use: [['UART 方案：SCB3_RX (0)', 'ACT#5（HCon#17）', 17], ['SPI 方案：SCB3_MISO (0)', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[1]_12；SMARTIO13_0', pg: '45 / 60' },
    { net: 'COPB_LINK_1', pin: 35, port: 13, bit: 1, use: [['UART 方案：SCB3_TX (0)', 'ACT#5（HCon#17）', 17], ['SPI 方案：SCB3_MOSI (0)', 'ACT#7（HCon#19）', 19]], alt: 'ACT#6 SCB3_SDA (0)；Analog ADC[1]_13', pg: '45 / 60' },
    { net: 'COPB_LINK_2', pin: 36, port: 13, bit: 2, use: [['UART 方案：SCB3_RTS (0)', 'ACT#5（HCon#17）', 17], ['SPI 方案：SCB3_CLK (0)', 'ACT#7（HCon#19）', 19]], alt: 'ACT#6 SCB3_SCL (0)；Analog ADC[1]_14', pg: '45 / 61' },
    { net: 'COPB_LINK_3', pin: 37, port: 13, bit: 3, use: [['UART 方案：SCB3_CTS (0)', 'ACT#5（HCon#17）', 17], ['SPI 方案：SCB3_SEL0 (0)', 'ACT#7（HCon#19）', 19]], alt: 'Analog ADC[1]_15', pg: '45 / 61' },
    { net: 'CANB_TXD', pin: 38, port: 14, bit: 0, use: [['CAN1_0_TX', 'ACT#9（HCon#21）', 21]], alt: 'ACT#5 SCB2_RX (0)；ACT#7 SCB2_MISO (0)', pg: '45 / 61' },
    { net: 'CANB_RXD', pin: 39, port: 14, bit: 1, use: [['CAN1_0_RX', 'ACT#9（HCon#21）', 21]], alt: 'ACT#5 SCB2_TX (0)；ACT#7 SCB2_MOSI (0)', pg: '46 / 61' },
    { net: 'COPA_ALIVE', pin: 40, port: 14, bit: 2, use: [['GPIO 输入', 'GPIO', 0]], alt: 'ACT#2 TC0_50_TR0；ACT#3 TC0_49_TR1（80-LQFP 上此端口为 NA）', pg: '46 / 61' },
    { net: 'PWR5V_EN', pin: 41, port: 18, bit: 0, use: [['GPIO 输出', 'GPIO', 0]], alt: 'ACT#5 SCB1_RX (0)；ACT#15 FAULT_OUT_0；Analog ADC[2]_0', pg: '47 / 63' },
    { net: 'AI_VBAT', pin: 42, port: 18, bit: 1, use: [['ADC[2]_1 模拟输入（高阻、关输入缓冲）', 'Analog 列', 0]], alt: 'ACT#5 SCB1_TX (0)；ACT#6 SCB1_SDA (0)；ACT#7 SCB1_MOSI (0)；ACT#15 FAULT_OUT_1', pg: '48 / 63' },
    { net: 'FLASH_WP_N', pin: 43, port: 18, bit: 3, use: [['GPIO 输出', 'GPIO', 0]], alt: 'Analog ADC[2]_3', pg: '48 / 64' },
    { net: 'COPA_HS_OUT', pin: 44, port: 18, bit: 4, use: [['GPIO 输出', 'GPIO', 0]], alt: 'Analog ADC[2]_4', pg: '48 / 64' },
    { net: 'COPA_HS_IN', pin: 45, port: 18, bit: 5, use: [['GPIO 输入', 'GPIO', 0]], alt: 'Analog ADC[2]_5', pg: '48 / 64' },
    { net: 'ICAN_TXD', pin: 46, port: 18, bit: 6, use: [['CAN1_2_TX', 'ACT#9（HCon#21）', 21]], alt: 'Analog ADC[2]_6', pg: '48 / 64' },
    { net: 'ICAN_RXD', pin: 47, port: 18, bit: 7, use: [['CAN1_2_RX', 'ACT#9（HCon#21）', 21]], alt: 'Analog ADC[2]_7', pg: '48 / 64' },
    { net: '（未接）WCO_IN', pin: 50, port: 21, bit: 0, use: [['未使用', '—', 0]], alt: 'Analog WCO_IN（振荡器启用时须高阻）', pg: '49 / 65' },
    { net: '（未接）WCO_OUT', pin: 51, port: 21, bit: 1, use: [['未使用', '—', 0]], alt: 'Analog WCO_OUT', pg: '49 / 65' },
    { net: 'XTAL_IN（16 MHz）', pin: 52, port: 21, bit: 2, use: [['ECO_IN（高阻）', 'Analog 列', 0]], alt: '', pg: '49 / 65' },
    { net: 'XTAL_OUT（16 MHz）', pin: 53, port: 21, bit: 3, use: [['ECO_OUT（高阻）', 'Analog 列', 0]], alt: '', pg: '49 / 65' },
    { net: 'DBG_TDO', pin: 61, port: 23, bit: 4, use: [['SWJ_SWO_TDO', 'DS#1（HCon#29）', 29]], alt: 'ACT#7 SCB7_SEL1 (1)', pg: '51 / 67' },
    { net: 'DBG_TCLK', pin: 62, port: 23, bit: 5, use: [['SWJ_SWCLK_TCLK', 'DS#1（HCon#29）', 29]], alt: 'ACT#7 SCB7_SEL2 (1)；ACT#8 LIN9_RX', pg: '51 / 67' },
    { net: 'DBG_TMS', pin: 63, port: 23, bit: 6, use: [['SWJ_SWDIO_TMS', 'DS#1（HCon#29）', 29]], alt: 'ACT#8 LIN9_TX', pg: '51 / 67' },
    { net: 'DBG_TDI', pin: 64, port: 23, bit: 7, use: [['SWJ_SWDOE_TDI', 'DS#1（HCon#29）', 29]], alt: 'Analog HIBERNATE_WAKEUP[1]（本封装唯一的 Hibernate 唤醒脚）；ACT#8 LIN9_EN；ACT#14 EXT_CLK', pg: '51 / 67' }
  ];
  // 反查：功能 → 手册中出现的位置（64-LQFP 是否引出）
  var F = [
    ['CAN0_0', 'P2.0/P2.1（第 5/6 脚，ACT#9）；P8.0/P8.1（第 21/22 脚，ACT#9）'],
    ['CAN0_1', 'P0.2/P0.3（第 3/4 脚，ACT#9）——HB-1 已给 SCB0 SPI'],
    ['CAN0_2', 'P12.0/P12.1（第 30/31 脚，ACT#9）——HB-1 已给握手线和复位线'],
    ['CAN1_0', 'P14.0/P14.1（第 38/39 脚）；P23.0/P23.1 在 64-LQFP 为 NA'],
    ['CAN1_1', 'P17.0/P17.1——64-LQFP 为 NA，本封装不可用'],
    ['CAN1_2', 'P18.6/P18.7（第 46/47 脚，ACT#9）'],
    ['SCB3', '(0) 组 P13.0–P13.3（第 34–37 脚）；(1) 组在 P17，64-LQFP 为 NA'],
    ['SCB0', 'P0.0–P0.3：SPI 在 DS#2（HCon#30），I²C 在 DS#0（HCon#14），UART 在 ACT#5'],
    ['TC0_50', 'P14.2（第 40 脚）ACT#2 TC0_50_TR0'],
    ['TC0_49', 'P14.2（第 40 脚）ACT#3 TC0_49_TR1'],
    ['HIBERNATE_WAKEUP', 'P23.7（第 64 脚）Analog 列 HIBERNATE_WAKEUP[1]，与调试 TDI 共脚'],
    ['SWJ', 'P2.0（TRSTN）与 P23.4–P23.7，均在 DS#1 列（HCon#29）'],
    ['FAULT_OUT', 'P18.0 ACT#15 FAULT_OUT_0；P18.1 ACT#15 FAULT_OUT_1（第 41/42 脚，HB-1 已占用）']
  ];
  var hex = function (v, n) { return '0x' + (v >>> 0).toString(16).toUpperCase().padStart(n || 8, '0'); };

  function describe(p) {
    var y = p.bit < 4 ? 0 : 1, lo = 8 * (p.bit % 4);
    var addr = 0x40300000 + 0x10 * p.port + 4 * y;
    var L = [];
    L.push(p.net + '  →  64-LQFP 第 ' + p.pin + ' 脚  →  P' + p.port + '.' + p.bit + '   （D1 页：Table 14 / Table 16 = ' + p.pg + '）');
    p.use.forEach(function (u) {
      L.push('  使用：' + u[0] + '   列：' + u[1] + '   HSIOM 值 = ' + u[2] + '（' + hex(u[2], 2) + '）');
    });
    L.push('  寄存器：HSIOM_PRT' + p.port + '_PORT_SEL' + y + ' @ ' + hex(addr) + '，IO' + p.bit + '_SEL 位 [' + (lo + 4) + ':' + lo + ']');
    if (p.alt) L.push('  同脚其他功能（本板不用）：' + p.alt);
    return L.join('\n');
  }

  function run() {
    var mode = $('m5-mode').value, q = $('m5-q').value.trim().toUpperCase();
    var out = [];
    if (!q) { $('m5-out').textContent = '请输入关键字'; return; }
    if (mode === 'net') {
      P.forEach(function (p) { if (p.net.toUpperCase().indexOf(q) >= 0) out.push(describe(p)); });
    } else if (mode === 'pin') {
      var n = parseInt(q, 10);
      P.forEach(function (p) { if (p.pin === n) out.push(describe(p)); });
      if (!out.length && n >= 1 && n <= 64) out.push('第 ' + n + ' 脚不在 HB-1 的信号清单里：可能是电源、地、XRES（第 54 脚）或本板未用的脚，请查 D1 Figure 12（第 35 页）与 Table 15（第 52 页）。');
    } else {
      F.forEach(function (f) { if (f[0].toUpperCase().indexOf(q) >= 0 || q.indexOf(f[0].toUpperCase()) >= 0) out.push('功能 ' + f[0] + '：' + f[1]); });
      P.forEach(function (p) {
        var hit = p.use.some(function (u) { return u[0].toUpperCase().indexOf(q) >= 0; }) || (p.alt && p.alt.toUpperCase().indexOf(q) >= 0);
        if (hit) out.push('出现在 HB-1 引脚：' + p.net + '（第 ' + p.pin + ' 脚，P' + p.port + '.' + p.bit + '）');
      });
    }
    $('m5-out').textContent = out.length ? out.join('\n\n') : '没有找到。按网络名可试 SBC、CANB、COPB_LINK；按功能可试 CAN0_1、SCB3、HIBERNATE。';
  }

  var pick = $('m5-pick');
  var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '（选择一个网络）'; pick.appendChild(o0);
  P.forEach(function (p, i) { var o = document.createElement('option'); o.value = i; o.textContent = p.net + '（第 ' + p.pin + ' 脚）'; pick.appendChild(o); });
  pick.addEventListener('change', function () {
    if (pick.value === '') return;
    $('m5-mode').value = 'net'; $('m5-q').value = P[pick.value].net; run();
  });
  $('m5-go').addEventListener('click', run);
  $('m5-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
  run();
})();
