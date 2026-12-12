/* b05 HB-1 Port 配置表生成与冲突检查。引脚来自假想板卡 HB-1，取值为假想示例；编码依据 D2 第 1037 页，驱动模式依据 D3 表 22-1。 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var table = $('b5-table'), out = $('b5-out');
  if (!table || !out) return;

  var DM = ['HIGHZ(0)', '保留(1)', 'PULLUP(2)', 'PULLDOWN(3)', 'OD_DRIVESLOW(4)', 'OD_DRIVESHIGH(5)', 'STRONG(6)', 'PULLUP_DOWN(7)'];
  /* kind: per 外设, gpo GPIO 输出, gpi GPIO 输入, od 开漏复位线, ana 模拟, dbg 调试, scb3 装配选项 */
  function P(sig, port, pin, kind, fn, code, dm, inen, init, dio, extra) {
    return { sig: sig, port: port, pin: pin, kind: kind, fn: fn, code: code, dm: dm, inen: inen, init: init, dio: dio, extra: extra || {} };
  }
  var BASE = [
    P('COPA_SPI_MISO', 0, 0, 'per', 'SCB0_MISO', 30, 0, 1, '-', 0, { dir: 'in' }),
    P('COPA_SPI_MOSI', 0, 1, 'per', 'SCB0_MOSI', 30, 6, 0, '0', 0),
    P('COPA_SPI_CLK', 0, 2, 'per', 'SCB0_CLK', 30, 6, 0, '0', 0),
    P('COPA_SPI_CS', 0, 3, 'per', 'SCB0_SEL0', 30, 6, 0, '1', 0, { cs: 1 }),
    P('DBG_TRST', 2, 0, 'dbg', 'SWJ_TRSTN', 29, 0, 1, '-', 0),
    P('SBC_INT_N', 2, 1, 'gpi', 'GPIO', 0, 0, 1, '-', 1),
    P('CANB_STB', 5, 1, 'gpo', 'GPIO', 0, 6, 0, '1', 1),
    P('SPI4_MISO', 6, 0, 'per', 'SCB4_MISO', 19, 0, 1, '-', 0, { dir: 'in' }),
    P('SPI4_MOSI', 6, 1, 'per', 'SCB4_MOSI', 19, 6, 0, '0', 0),
    P('SPI4_CLK', 6, 2, 'per', 'SCB4_CLK', 19, 6, 0, '0', 0),
    P('SPI4_CS0(SBC)', 6, 3, 'per', 'SCB4_SEL0', 19, 6, 0, '1', 0, { cs: 1 }),
    P('SPI4_CS1(NOR)', 6, 4, 'per', 'SCB4_SEL1', 19, 6, 0, '1', 0, { cs: 1 }),
    P('SPI4_CS2(SE)', 6, 5, 'per', 'SCB4_SEL2', 19, 6, 0, '1', 0, { cs: 1 }),
    P('DBG_UART_RX', 7, 0, 'per', 'SCB5_RX', 17, 0, 1, '-', 0, { dir: 'in' }),
    P('DBG_UART_TX', 7, 1, 'per', 'SCB5_TX', 17, 6, 0, '1', 0),
    P('CANA_TXD', 8, 0, 'per', 'CAN0_0_TX', 21, 6, 0, '1', 0, { cantx: 1 }),
    P('CANA_RXD', 8, 1, 'per', 'CAN0_0_RX', 21, 0, 1, '-', 0, { dir: 'in' }),
    P('SE_RST_N', 11, 0, 'gpo', 'GPIO', 0, 6, 1, '0', 1),
    P('COPB_RST_N', 11, 1, 'od', 'GPIO', 0, 4, 1, '1', 1),
    P('COPB_HS_IN', 11, 2, 'gpi', 'GPIO', 0, 0, 1, '-', 1),
    P('COPB_HS_OUT', 12, 0, 'gpo', 'GPIO', 0, 6, 0, '0', 1),
    P('COPA_RST_N', 12, 1, 'od', 'GPIO', 0, 4, 1, '1', 1),
    P('COPB_LINK_0', 13, 0, 'scb3', '', 17, 0, 1, '-', 0),
    P('COPB_LINK_1', 13, 1, 'scb3', '', 17, 6, 0, '1', 0),
    P('COPB_LINK_2', 13, 2, 'scb3', '', 17, 6, 0, '1', 0),
    P('COPB_LINK_3', 13, 3, 'scb3', '', 17, 0, 1, '-', 0),
    P('CANB_TXD', 14, 0, 'per', 'CAN1_0_TX', 21, 6, 0, '1', 0, { cantx: 1 }),
    P('CANB_RXD', 14, 1, 'per', 'CAN1_0_RX', 21, 0, 1, '-', 0, { dir: 'in' }),
    P('COPA_ALIVE', 14, 2, 'per', 'TC0_50_TR0', 10, 0, 1, '-', 0, { dir: 'in' }),
    P('PWR5V_EN', 18, 0, 'gpo', 'GPIO', 0, 6, 0, '0', 1),
    P('AI_VBAT', 18, 1, 'ana', 'ADC[2]_1', 0, 0, 0, '-', 0),
    P('FLASH_WP_N', 18, 3, 'gpo', 'GPIO', 0, 6, 0, '0', 1),
    P('COPA_HS_OUT', 18, 4, 'gpo', 'GPIO', 0, 6, 0, '0', 1),
    P('COPA_HS_IN', 18, 5, 'gpi', 'GPIO', 0, 0, 1, '-', 1),
    P('ICAN_TXD', 18, 6, 'per', 'CAN1_2_TX', 21, 6, 0, '1', 0, { cantx: 1 }),
    P('ICAN_RXD', 18, 7, 'per', 'CAN1_2_RX', 21, 0, 1, '-', 0, { dir: 'in' }),
    P('DBG_TDO', 23, 4, 'dbg', 'SWJ', 29, 0, 1, '-', 0),
    P('DBG_TCLK', 23, 5, 'dbg', 'SWJ', 29, 0, 1, '-', 0),
    P('DBG_TMS', 23, 6, 'dbg', 'SWJ', 29, 0, 1, '-', 0),
    P('DBG_TDI', 23, 7, 'dbg', 'SWJ', 29, 0, 1, '-', 0)
  ];
  var SCB3 = {
    U: [['SCB3_RX', 17, 0, 1, '-'], ['SCB3_TX', 17, 6, 0, '1'], ['SCB3_RTS', 17, 6, 0, '1'], ['SCB3_CTS', 17, 0, 1, '-']],
    S: [['SCB3_MISO', 19, 0, 1, '-'], ['SCB3_MOSI', 19, 6, 0, '0'], ['SCB3_CLK', 19, 6, 0, '0'], ['SCB3_SEL0', 19, 6, 0, '1']]
  };
  var rows = [];

  function clone(a) { return a.map(function (r) { var c = {}; for (var k in r) c[k] = r[k]; return c; }); }
  function applyScb3(v) {
    rows.forEach(function (r) {
      if (r.kind !== 'scb3') return;
      var s = SCB3[v][r.pin];
      r.fn = s[0]; r.code = s[1]; r.dm = s[2]; r.inen = s[3]; r.init = s[4];
    });
  }
  function muxOptions(r) {
    var o = [];
    if (r.kind === 'scb3') o = [['串口 ACT#5', 17], ['SPI ACT#7', 19], ['GPIO', 0]];
    else if (r.kind === 'dbg') o = [['SWJ DS#1（HCon#29）', 29], ['GPIO', 0]];
    else if (r.kind === 'ana') o = [['模拟 ADC（HSIOM 0）', 0]];
    else if (r.code === 0) o = [['GPIO', 0]];
    else o = [[r.fn, r.code], ['GPIO', 0]];
    return o;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function render() {
    var tb = table.tBodies[0], html = '';
    rows.forEach(function (r, i) {
      var mo = muxOptions(r).map(function (m) { return '<option value="' + m[1] + '"' + (m[1] === r.code ? ' selected' : '') + '>' + esc(m[0]) + '（' + m[1] + '）</option>'; }).join('');
      var dm = DM.map(function (n, k) { return '<option value="' + k + '"' + (k === r.dm ? ' selected' : '') + '>' + n + '</option>'; }).join('');
      var ini = ['-', '0', '1'].map(function (v) { return '<option' + (v === r.init ? ' selected' : '') + '>' + v + '</option>'; }).join('');
      var dis = r.kind === 'dbg' ? ' disabled' : '';
      html += '<tr><td>' + esc(r.sig) + '</td><td>P' + r.port + '.' + r.pin + '</td>' +
        '<td><select data-i="' + i + '" data-f="code" aria-label="' + esc(r.sig) + ' 复用">' + mo + '</select></td>' +
        '<td><select data-i="' + i + '" data-f="dm" aria-label="' + esc(r.sig) + ' 驱动模式"' + dis + '>' + dm + '</select></td>' +
        '<td><input type="checkbox" data-i="' + i + '" data-f="inen" aria-label="' + esc(r.sig) + ' IN_EN"' + (r.inen ? ' checked' : '') + dis + '></td>' +
        '<td><select data-i="' + i + '" data-f="init" aria-label="' + esc(r.sig) + ' 初始电平"' + dis + '>' + ini + '</select></td>' +
        '<td><input type="checkbox" data-i="' + i + '" data-f="dio" aria-label="' + esc(r.sig) + ' Dio 通道"' + (r.dio ? ' checked' : '') + '></td></tr>';
    });
    tb.innerHTML = html;
  }

  table.addEventListener('change', function (e) {
    var t = e.target, i = +t.getAttribute('data-i'), f = t.getAttribute('data-f');
    if (isNaN(i) || !f) return;
    var r = rows[i];
    if (f === 'code' || f === 'dm') r[f] = +t.value;
    else if (f === 'inen' || f === 'dio') r[f] = t.checked ? 1 : 0;
    else if (f === 'init') r.init = t.value;
  });

  function hex(v) { return '0x' + ('00000000' + (v >>> 0).toString(16).toUpperCase()).slice(-8); }

  function check() {
    var bad = [], warn = [], ok = [];
    var board = $('b5-var').value, cfg = $('b5-cfg').value;
    rows.forEach(function (r) {
      var id = r.sig + '（P' + r.port + '.' + r.pin + '）';
      var isOut = r.dm === 6 || r.dm === 4 || r.dm === 5;
      if (r.kind === 'od') {
        if (r.code !== 0) bad.push(id + '：复位线必须是 GPIO（HSIOM 0）');
        if (r.dm !== 4) bad.push(id + '：原理图标开漏，应为 OD_DRIVESLOW(4)；' + DM[r.dm] + ' 会与其他拉低源对顶或无法驱动');
        if (!r.inen) warn.push(id + '：IN_EN=0，无法回读确认释放');
        if (r.init !== '1') bad.push(id + '：初始应为 1（释放），否则 Port_Init 即复位对端');
      }
      if (r.kind === 'ana') {
        if (r.dm !== 0) bad.push(id + '：模拟脚开了 ' + DM[r.dm] + '，内部电阻与分压并联，读数偏低 13%–37%');
        if (r.inen) bad.push(id + '：模拟脚必须关闭输入缓冲（D3 §22.11.2）');
        if (r.dio) bad.push(id + '：模拟脚不应建 Dio 通道');
      }
      if (r.kind === 'dbg' && r.code !== 29) bad.push(id + '：调试脚被改成 GPIO，Port_Init 后调试器断开' + (r.pin === 7 && r.port === 23 ? '；P23.7 也是唯一的 Hibernate 唤醒脚' : ''));
      if (r.dio && r.code !== 0) bad.push(id + '：HSIOM 不是 GPIO，却建了 Dio 通道');
      if (r.kind === 'gpi') {
        if (!r.inen) bad.push(id + '：GPIO 输入但 IN_EN=0，读不到电平');
        if (isOut) bad.push(id + '：输入线被配成输出驱动模式 ' + DM[r.dm]);
      }
      if (r.kind === 'gpo') {
        if (!isOut) bad.push(id + '：输出线的驱动模式是 ' + DM[r.dm] + '，不会驱动');
        if (r.init === '-') bad.push(id + '：输出线没有初始电平');
      }
      if (r.extra.dir === 'in' && r.kind === 'per') {
        if (!r.inen) bad.push(id + '：外设输入脚 IN_EN=0，外设读不到引脚');
        if (r.dm === 3 && r.port === 6) warn.push(id + '：SCB4 MISO 已有外部 100 kΩ 上拉位置，再开内部下拉会分压');
      }
      if (r.extra.cs && r.init !== '1') warn.push(id + '：片选初始不是 1，上电瞬间可能选中外设');
      if (r.extra.cantx && r.init !== '1') warn.push(id + '：CAN TX 初始应为隐性（1）');
      if (r.kind === 'per' && r.code === 0) bad.push(id + '：外设脚被配成 GPIO，' + r.fn + ' 功能不会出现在引脚上');
    });
    /* SCB3：配置与贴装 */
    var s3 = rows.filter(function (r) { return r.kind === 'scb3'; });
    var cfgCodes = s3.map(function (r) { return r.code; });
    var cfgV = cfgCodes.every(function (c) { return c === 17; }) ? 'U' : cfgCodes.every(function (c) { return c === 19; }) ? 'S' : '混合';
    if (cfgV === '混合') bad.push('SCB3：四根线的 HSIOM 不一致（' + cfgCodes.join('/') + '），既不是串口也不是 SPI');
    else if (cfgV !== board) {
      if (board === 'U') bad.push('SCB3：板上贴的是串口组，配置却是 SPI —— P13.3 输出 SEL0 与对端 RTS 输出对顶；P13.2 把 SPI 时钟送进对端 CTS');
      else bad.push('SCB3：板上贴的是 SPI 组，配置却是串口 —— 对端收不到时钟与片选，P13.3 作为 CTS 输入浮空');
    } else ok.push('SCB3：配置（' + cfgV + '）与贴装一致');
    if (s3[3] && s3[3].code === 17 && (s3[3].dm === 6)) bad.push('P13.3 在串口变体中是 CTS 输入，却被配成推挽输出');

    /* 期望寄存器值 */
    var ports = {};
    rows.forEach(function (r) {
      var p = ports[r.port] || (ports[r.port] = { sel0: 0, sel1: 0, cfg: 0, out: 0, dbg: [] });
      if (r.pin < 4) p.sel0 |= (r.code & 0x1F) << (8 * r.pin); else p.sel1 |= (r.code & 0x1F) << (8 * (r.pin - 4));
      if (r.kind === 'dbg') { p.dbg.push(r.pin); return; }
      p.cfg |= (((r.inen ? 8 : 0) | (r.dm & 7)) << (4 * r.pin));
      if (r.init === '1') p.out |= 1 << r.pin;
    });
    var regs = Object.keys(ports).map(Number).sort(function (a, b) { return a - b; }).map(function (x) {
      var p = ports[x], h = 0x40300000 + 0x10 * x, g = 0x40310000 + 0x80 * x;
      return 'P' + x + '：HSIOM_PRT' + x + '_PORT_SEL0(' + hex(h) + ')=' + hex(p.sel0) +
        (p.sel1 ? '，SEL1(' + hex(h + 4) + ')=' + hex(p.sel1) : '') +
        '，GPIO_PRT' + x + '_CFG(' + hex(g + 0x44) + ')=' + hex(p.cfg) + '，OUT 期望位=' + hex(p.out) +
        (p.dbg.length ? '（脚 ' + p.dbg.join('/') + ' 为调试脚，CFG 中对应 4 位不比对）' : '');
    });
    var html = [];
    if (bad.length) html.push('<span class="bad">发现 ' + bad.length + ' 处错误：</span>', bad.map(function (s) { return '✗ ' + esc(s); }).join('\n'));
    if (warn.length) html.push('<span class="bad">需要人工确认 ' + warn.length + ' 处：</span>', warn.map(function (s) { return '! ' + esc(s); }).join('\n'));
    if (!bad.length) html.push('<span class="ok">没有发现规则冲突。</span>');
    if (ok.length) html.push(ok.map(function (s) { return '✓ ' + esc(s); }).join('\n'));
    html.push('', '期望寄存器值（未连接引脚按复位值 0 计；外设脚的 OUT 位只在改回 GPIO 时起作用）：', regs.join('\n'));
    out.innerHTML = html.join('\n');
  }

  function reset() {
    rows = clone(BASE);
    applyScb3($('b5-cfg').value);
    render();
  }
  $('b5-cfg').addEventListener('change', function () { applyScb3(this.value); render(); });
  $('b5-run').addEventListener('click', check);
  $('b5-reset').addEventListener('click', function () { reset(); out.textContent = '已恢复推荐配置，点击“检查”。'; });
  $('b5-bad').addEventListener('click', function () {
    rows = clone(BASE);
    $('b5-var').value = 'U'; $('b5-cfg').value = 'S'; applyScb3('S');
    rows.forEach(function (r) {
      if (r.sig === 'COPA_RST_N') r.dm = 6;
      if (r.sig === 'AI_VBAT') { r.dm = 3; r.inen = 1; }
      if (r.sig === 'DBG_TMS') r.code = 0;
      if (r.sig === 'SBC_INT_N') r.inen = 0;
      if (r.sig === 'CANB_TXD') r.init = '0';
      if (r.sig === 'COPA_ALIVE') r.dio = 1;
    });
    render(); check();
  });
  reset();
})();
