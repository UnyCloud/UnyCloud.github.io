/* b00 上电前核对表打分器：纯纸面判断，不连接硬件。 */
(function () {
  'use strict';
  var ITEMS = [
    { id: 'part', cls: 'block', step: '1', text: '器件料号与封装已确认（64-LQFP 列）', pre: 'pass' },
    { id: 'rails', cls: 'block', step: '2', text: 'VDDD×3、VDDIO_2、VDDA 均接 3.3 V，在 2.7–5.5 V 内；VSSD 全部接地', pre: 'pass' },
    { id: 'vccd', cls: 'block', step: '3', text: 'VCCD 只接电容，CS1 标称值在 3.76–11 µF 内', pre: 'pass' },
    { id: 'surge', cls: 'block', step: '3', text: '供电能力能承受 375 mA 浪涌（或已评估跌落不低于 2.7 V）', pre: 'nodoc' },
    { id: 'xres', cls: 'block', step: '4', text: 'XRES_L 满足 VIH/VIL、脉宽 ≥ 5 µs，无其他器件持续拉低', pre: 'pass' },
    { id: 'dbg', cls: 'block', step: '7', text: '调试连接器线序与 P23.4–P23.7、XRES_L 一致', pre: 'pass' },
    { id: 'pins', cls: 'block', step: '8', text: '每根外设出线在 MCU 复位期间的外部电平已逐根确认', pre: 'nodoc' },
    { id: 'xtal', cls: 'warn', step: '5', text: '晶体负载电容与 CL 规格匹配，TRIM 参数来源明确', pre: 'nodoc' },
    { id: 'vssq', cls: 'warn', step: '5', text: 'VSSQ 单点接地、晶体走线远离高速信号（已看 PCB）', pre: 'pass' },
    { id: 'wco', cls: 'warn', step: '6', text: 'WCO 不可用、低频只有 ILO 的约束已告知软件', pre: 'pass' },
    { id: 'adec', cls: 'warn', step: '2', text: 'VDDA、VREFH 去耦就近放置', pre: 'pass' },
    { id: 'vbat', cls: 'warn', step: '9', text: '电池分压在最坏电压下的过压与注入电流已评估', pre: 'nodoc' },
    { id: 'sbcrst', cls: 'warn', step: '4', text: 'SBC 复位输出结构（开漏/推挽）已知', pre: 'nodoc' },
    { id: 'sbcwd', cls: 'warn', step: '4', text: 'SBC 看门狗首次服务期限已知', pre: 'nodoc' },
    { id: 'tools', cls: 'warn', step: '7', text: '限流电源、示波器测量点、记录表已准备', pre: 'pass' }
  ];
  var LABEL = { pass: '通过', fail: '不通过', nodoc: '缺资料' };
  var FOLLOW = {
    surge: '算例 1：比较 SBC 限流与浪涌，上电时必须看 VDDD 最低点',
    pins: '步骤 8：协处理器复位线、安全元件复位线、5 V 使能线、ICAN 线的上下拉',
    xtal: '影响 b04 时钟配置：ECO 不能在没有 TRIM 参数依据时启用',
    vbat: '影响 ADC 越限处理与硬件钳位决策',
    sbcrst: '影响调试器能否拉低 XRES_L 的判断',
    sbcwd: '影响 b01/b03：第一次服务 SBC 看门狗的最晚时刻',
    vssq: '晶体起振裕量与 EMC',
    wco: 'RTC 精度与低频时钟选择',
    adec: 'ADC 精度',
    tools: '第一次上电取证无法记录',
    part: '所有引脚表与配置工具器件选择',
    rails: '供电错误会损坏器件',
    vccd: '内核电压稳定性',
    xres: '芯片无法可靠进入或离开复位',
    dbg: '无法取证'
  };

  var box = document.getElementById('b00-items');
  var out = document.getElementById('b00-out');
  if (!box || !out) return;

  function build() {
    box.innerHTML = '';
    ITEMS.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'lab-row';
      var lab = document.createElement('label');
      lab.setAttribute('for', 'b00-' + it.id);
      lab.textContent = (it.cls === 'block' ? '【阻断】' : '【警告】') + ' 步骤 ' + it.step + '：' + it.text;
      var sel = document.createElement('select');
      sel.id = 'b00-' + it.id;
      ['pass', 'fail', 'nodoc'].forEach(function (v) {
        var o = document.createElement('option');
        o.value = v; o.textContent = LABEL[v];
        if (v === it.pre) o.selected = true;
        sel.appendChild(o);
      });
      row.appendChild(lab); row.appendChild(sel);
      box.appendChild(row);
    });
  }

  function val(id) { return document.getElementById('b00-' + id).value; }

  function evaluate() {
    var bFail = [], bDoc = [], wFail = [], wDoc = [], pass = 0;
    ITEMS.forEach(function (it) {
      var v = val(it.id);
      if (v === 'pass') { pass++; return; }
      var list = it.cls === 'block' ? (v === 'fail' ? bFail : bDoc) : (v === 'fail' ? wFail : wDoc);
      list.push(it);
    });
    var lines = [];
    var verdict, cls;
    if (bFail.length) {
      verdict = '结论：不可上电。先解决阻断项的不通过。'; cls = 'bad';
    } else if (bDoc.length) {
      verdict = '结论：只能在限流条件下做只读上电取证（第七节），不能进入 b01 之后的配置。'; cls = 'bad';
    } else if (wFail.length) {
      verdict = '结论：可以上电取证；有警告项不通过，相关配置必须等问题解决。'; cls = 'ok';
    } else {
      verdict = '结论：可以上电取证，并按顺序进入 b01。'; cls = 'ok';
    }
    lines.push(verdict);
    lines.push('通过 ' + pass + ' / ' + ITEMS.length + ' 项。');
    function dump(title, arr) {
      if (!arr.length) return;
      lines.push('');
      lines.push(title);
      arr.forEach(function (it) { lines.push('  · 步骤 ' + it.step + ' ' + it.text + ' → ' + FOLLOW[it.id]); });
    }
    dump('阻断项 · 不通过：', bFail);
    dump('阻断项 · 缺资料：', bDoc);
    dump('警告项 · 不通过：', wFail);
    dump('警告项 · 缺资料（上电后对应配置要等）：', wDoc);
    out.innerHTML = '';
    var head = document.createElement('span');
    head.className = cls;
    head.textContent = lines.shift();
    out.appendChild(head);
    out.appendChild(document.createTextNode('\n' + lines.join('\n')));
  }

  document.getElementById('b00-run').addEventListener('click', evaluate);
  document.getElementById('b00-reset').addEventListener('click', function () { build(); evaluate(); });
  document.getElementById('b00-allpass').addEventListener('click', function () {
    ITEMS.forEach(function (it) { document.getElementById('b00-' + it.id).value = 'pass'; });
    evaluate();
  });
  box.addEventListener('change', evaluate);
  build();
  evaluate();
})();
