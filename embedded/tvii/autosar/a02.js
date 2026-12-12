/* a02 Port/Dio 配置核对器：纸面检查，规则见正文引用的 SWS 条款。无依赖。 */
(function () {
  'use strict';
  var MODES = ['DIO', 'ADC', 'SPI', 'CAN', 'UART（扩展）'];
  var DIRS = ['IN', 'OUT'];
  var LEVELS = ['HIGH', 'LOW'];
  var DRIVES = ['推挽 STRONG', '开漏拉低 OD_DRIVESLOW', '高阻 HIGHZ', '上拉 PULLUP'];
  var TF = ['FALSE', 'TRUE'];
  var YN = ['无', '有'];
  // kind 决定专项规则；init 是带错误的初始配置
  var ROWS = [
    { sig: 'COPB_RST_N（P11.1）', kind: 'od', init: ['DIO', 'OUT', 'LOW', '推挽 STRONG', 'FALSE', 'FALSE', '有'] },
    { sig: 'SE_RST_N（P11.0）', kind: 'pp-reset', init: ['DIO', 'OUT', 'LOW', '推挽 STRONG', 'FALSE', 'FALSE', '有'] },
    { sig: 'SBC_INT_N（P2.1）', kind: 'input', init: ['DIO', 'IN', 'HIGH', '高阻 HIGHZ', 'FALSE', 'FALSE', '有'] },
    { sig: 'AI_VBAT（P18.1）', kind: 'analog', init: ['DIO', 'IN', 'HIGH', '高阻 HIGHZ', 'FALSE', 'FALSE', '有'] },
    { sig: 'COPB_LINK_2（P13.2）', kind: 'assembly', init: ['SPI', 'OUT', 'HIGH', '推挽 STRONG', 'FALSE', 'TRUE', '无'] },
    { sig: 'FLASH_WP_N（P18.3）', kind: 'wp', init: ['DIO', 'OUT', 'LOW', '推挽 STRONG', 'FALSE', 'FALSE', '有'] }
  ];
  var COLS = [MODES, DIRS, LEVELS, DRIVES, TF, TF, YN];
  var COLNAMES = ['模式', '方向', '初始电平', '驱动方式', '方向可改', '模式可改', 'Dio 通道'];

  function $(id) { return document.getElementById(id); }

  function build() {
    var tb = document.querySelector('#pd-table tbody');
    if (!tb) return;
    tb.innerHTML = '';
    ROWS.forEach(function (r, i) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.scope = 'row';
      th.textContent = r.sig;
      tr.appendChild(th);
      COLS.forEach(function (opts, c) {
        var td = document.createElement('td');
        var sel = document.createElement('select');
        sel.id = 'pd-' + i + '-' + c;
        sel.setAttribute('aria-label', r.sig + ' ' + COLNAMES[c]);
        opts.forEach(function (o) {
          var op = document.createElement('option');
          op.value = o; op.textContent = o;
          if (o === r.init[c]) op.selected = true;
          sel.appendChild(op);
        });
        td.appendChild(sel);
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  }

  function read(i) {
    var v = [];
    for (var c = 0; c < COLS.length; c++) v.push($('pd-' + i + '-' + c).value);
    return { mode: v[0], dir: v[1], lvl: v[2], drv: v[3], dchg: v[4] === 'TRUE', mchg: v[5] === 'TRUE', dio: v[6] === '有' };
  }

  function check() {
    var api = $('pd-api').value === '1';
    var out = [];
    var nErr = 0, nWarn = 0;
    function err(s, m) { out.push('<span class="bad">✗ ' + s + '：' + m + '</span>'); nErr++; }
    function warn(s, m) { out.push('<span class="bad">△ ' + s + '：' + m + '</span>'); nWarn++; }
    function ok(s, m) { out.push('<span class="ok">✓ ' + s + '：' + m + '</span>'); }
    ROWS.forEach(function (r, i) {
      var c = read(i), s = r.sig, before = nErr + nWarn;
      if (c.dio && c.mode !== 'DIO') err(s, '建了 Dio 通道，但模式不是 DIO；DIO 通道须由 Port 配成 GPIO（SWS_Dio_00127）');
      if (c.dir === 'IN' && (c.drv.indexOf('STRONG') >= 0 || c.drv.indexOf('OD_') >= 0) && c.mode === 'DIO') err(s, '方向为输入却选了输出型驱动方式');
      if (c.dir === 'OUT' && c.drv.indexOf('HIGHZ') >= 0) err(s, '方向为输出却选了高阻，引脚不会被驱动');
      if (c.dchg && !api) err(s, '方向可改为 TRUE，但 PortSetPinDirectionApi = FALSE，接口未编译（SWS_Port_00086）');
      if (r.kind === 'od') {
        var emul = c.dir === 'IN' && c.lvl === 'LOW' && c.dchg && api;
        if (c.drv.indexOf('STRONG') >= 0 && c.dir === 'OUT') err(s, '开漏网络被推挽驱动：放手时会主动驱动高电平，与对端或其他拉低源冲突');
        if (c.dir === 'OUT' && c.lvl === 'LOW') err(s, '初始电平 LOW：Port_Init 先写锁存再设输出（SWS_Port_00055），上电即把对端复位一次');
        if (emul) ok(s, '采用“输入 / 输出低”切换方向模拟开漏；方向刷新会排除该脚（SWS_Port_00061）');
      }
      if (r.kind === 'pp-reset') {
        if (c.dir !== 'OUT') warn(s, '复位输出应为输出方向');
        if (c.lvl === 'HIGH') warn(s, '初始 HIGH 会在 Port_Init 时释放安全元件复位；按本例策略应先保持复位，供电稳定后再释放');
      }
      if (r.kind === 'input') {
        if (c.dir !== 'IN') err(s, '中断输入被配成输出，会与 SBC 的输出对冲');
        if (c.drv.indexOf('HIGHZ') < 0 && c.drv.indexOf('PULLUP') < 0) warn(s, '输入脚建议高阻（板上已有 47 kΩ 上拉）或内部上拉');
      }
      if (r.kind === 'analog') {
        if (c.mode !== 'ADC') err(s, '模拟采样脚模式应为 ADC（SAR2 通道 1）');
        if (c.dio) err(s, '模拟脚不应建 Dio 通道');
        if (c.drv.indexOf('HIGHZ') < 0) err(s, '模拟脚应为高阻，上下拉会改变分压结果（见 c06、c12）');
        if (c.mchg) warn(s, '模拟脚不需要运行期改模式');
      }
      if (r.kind === 'assembly') {
        if (c.mchg) err(s, '装配选项决定的脚应固定模式；运行期切换会让 SCB3 输出到不匹配的对端引脚');
        if (c.mode !== 'SPI' && c.mode.indexOf('UART') < 0) err(s, '该脚只在 SPI 或 UART 两种装配中有意义');
        if (c.dio) warn(s, '外设脚不需要 Dio 通道');
      }
      if (r.kind === 'wp') {
        if (c.dir !== 'OUT') err(s, '写保护控制须为输出');
        if (c.lvl === 'HIGH') warn(s, '初始 HIGH 表示上电即解除外部 Flash 写保护');
      }
      if (nErr + nWarn === before && !(r.kind === 'od' && read(i).dchg)) ok(s, '未发现问题');
    });
    out.unshift('错误 ' + nErr + ' 处，提醒 ' + nWarn + ' 处。');
    $('pd-out').innerHTML = out.join('\n');
  }

  function hex(s) { var v = parseInt(String(s).replace(/^0x/i, ''), 16); return isNaN(v) ? null : v; }
  function h2(v) { return '0x' + ('0' + v.toString(16).toUpperCase()).slice(-2); }

  function group() {
    var off = parseInt($('cg-off').value, 10), w = parseInt($('cg-w').value, 10);
    var lv = hex($('cg-lv').value), inn = hex($('cg-in').value);
    var o = $('cg-out');
    if (isNaN(off) || isNaN(w) || off < 0 || w < 1 || off + w > 8) { o.innerHTML = '<span class="bad">offset + 宽度须在 8 位端口内（通道组必须是同一端口内的相邻位，SWS_Dio_00056）</span>'; return; }
    if (lv === null || inn === null || inn > 0xFF) { o.innerHTML = '<span class="bad">请输入合法的十六进制值</span>'; return; }
    var mask = ((1 << w) - 1) << off;
    var lines = [];
    lines.push('DioPortMask = ' + h2(mask) + '，DioPortOffset = ' + off);
    if (lv >= (1 << w)) lines.push('<span class="bad">注意：Level = ' + h2(lv) + ' 超出组宽，高位会被掩码丢弃</span>');
    var set = (lv << off) & mask, clr = (~(lv << off)) & mask;
    lines.push('写 ' + h2(lv) + '：' + h2(lv) + ' &lt;&lt; ' + off + ' = ' + h2((lv << off) & 0xFF) + ' → OUT_SET = ' + h2(set) + '，OUT_CLR = ' + h2(clr));
    lines.push('读：(IN ' + h2(inn) + ' & ' + h2(mask) + ') &gt;&gt; ' + off + ' = ' + h2((inn & mask) >> off));
    o.innerHTML = lines.join('\n');
  }

  function init() {
    if (!$('pd-lab')) return;
    build();
    $('pd-run').addEventListener('click', check);
    $('pd-reset').addEventListener('click', function () { build(); $('pd-out').textContent = '已恢复初始配置。点击“核对”查看结果。'; });
    $('cg-run').addEventListener('click', group);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
