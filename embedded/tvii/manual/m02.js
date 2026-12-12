/* m02 参数行阅读练习：给一行数据手册参数和一个场景，判断能否直接使用。数据均取自 CYT2BL Datasheet Rev. *J。 */
(function () {
  'use strict';
  var Q = [
    { row: 'Table 29 · SID40 · VDDD/VDDA/VDDIO 电源电压 · Min 2.7²⁾ · Max 5.5³⁾ V（第 141 页）',
      scene: '课堂板 HB-1 全部电源接 3.3 V ±2%（假想精度）。',
      a: 'yes',
      why: '3.234–3.366 V 落在 2.7–5.5 V 推荐范围内，可以用。但脚注 2 说明下限与 BOD 档位有关：应选“保证全部工作条件”的较高档，档位另查 c14。' },
    { row: 'Table 28 · SID10 · VDDD_ABS · Min VSSD−0.3 · Max VSSD+6.0 V（第 137 页）',
      scene: '想让 VDDD 长期工作在 5.8 V，理由是“没超过极限 6.0 V”。',
      a: 'no',
      why: '这是绝对最大额定值表。表前说明：极限内但超出正常工作条件，不保证规格且长期影响可靠性。设计必须落在 Table 29 的 2.7–5.5 V。' },
    { row: 'Table 52 · SID334 · 4 MHz ECO 起振时间 · Max 10 ms¹⁾；SID335 · 33 MHz · Max 1 ms（第 194–195 页）',
      scene: '用两点插值，推出 16 MHz 晶体起振时间约 6 ms，并写进启动超时设计。',
      a: 'more',
      why: '脚注 1：起振时间主要取决于外部晶体。手册只给了两个代表点，不能插值。需要晶体厂家数据或实测，并按脚注 16 和用户指南 002-30194 设置 TRIM。' },
    { row: 'Table 29 · SID41 · CS1 平滑电容 · Min 3.76 · Max 11 µF⁵⁾ ⁶⁾（第 141 页）',
      scene: 'VCCD 上只放一只标称 10 µF、容差 ±20% 的 X5R 电容。',
      a: 'more',
      why: '下限没问题，但 +20% 时标称上限 12 µF 已超过 11 µF；脚注 6 又要求按实际偏压与温度下的容量判断。需要电容厂家的偏压曲线才能下结论，或改用容差更紧的电容。' },
    { row: 'Table 33 · SID101 · A_VINS 输入电压范围 · Min VREFL · Max VREFH（第 157 页）',
      scene: 'VREFH = VDDA = 3.3 V，某个传感器输出最高 3.6 V，直接接到 ADC 输入。',
      a: 'no',
      why: '超出 VREFH 的部分读数会饱和在满量程，且 3.6 V 已接近引脚极限 VDDD+0.5 V（Table 28 SID15A）。应先分压或改变参考。' },
    { row: 'Table 33 · SID102A · A_VDDA · 2.7–5.5 V¹⁾；脚注 1：启用 ADC[2] 时 VDDD 必须 > 0.8 × VDDA（第 158 页）',
      scene: '改版后 VDDA 改为 5 V，VDDD 仍为 3.3 V，继续用 SAR2 测电池电压。',
      a: 'no',
      why: '0.8 × 5 = 4.0 V，3.3 V 不满足脚注 1。另外 VDDIO_2 必须等于 VDDA（Table 28），P10–P15 的电平也会跟着变。' },
    { row: 'Table 50 · SID310A · IMO 工作频率 · Min 7.68 · Typ 8 · Max 8.32 MHz（第 194 页）',
      scene: '板上不装晶体，直接用 IMO 作 CAN 250 kbit/s 的时钟源。',
      a: 'no',
      why: 'IMO 偏差 ±4%，而 CAN 位时序对两端时钟总偏差的容忍通常只有零点几个百分点（见 s02 的容差算例）。这一行能告诉你 IMO 不够准，但“够不够”要和 CAN 的要求一起算。' },
    { row: 'Table 31 · SID70 · tXRES_ACT · XRES_L 释放到 Active · Max 265 µs · 条件：Without boot runtime（第 148 页）',
      scene: '把 265 µs 当作“松开复位按钮到程序跑到 main”的时间，用来设计 SBC 看门狗首次喂狗窗口。',
      a: 'no',
      why: '条件列写明不含引导时间。Figure 17 显示其后还有 ROM 引导（SID80 系列）和 Flash 引导（SID81 系列），再加用户启动代码，合计是毫秒级（见 s01、s05）。' }
  ];
  var LBL = { yes: '能直接用', no: '不能', more: '还需要更多信息' };
  var i = 0, done = {};
  var $ = function (id) { return document.getElementById(id); };
  var lab = $('m02lab');
  if (!lab) return;
  function render() {
    var q = Q[i];
    $('m02-progress').textContent = '第 ' + (i + 1) + ' / ' + Q.length + ' 题';
    $('m02-row').textContent = '参数行：' + q.row;
    $('m02-scene').textContent = '场景：' + q.scene;
    var d = done[i];
    $('m02-out').innerHTML = d ? feedback(d) : '选择一个答案。';
    score();
  }
  function feedback(choice) {
    var q = Q[i], ok = choice === q.a;
    return '<span class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓ 正确' : '✗ 你选了“' + LBL[choice] + '”，参考答案是“' + LBL[q.a] + '”') +
      '</span>\n' + q.why;
  }
  function score() {
    var n = 0, c = 0;
    for (var k in done) { n++; if (done[k] === Q[k].a) c++; }
    $('m02-score').textContent = n ? ('已答 ' + n + ' 题，正确 ' + c + ' 题') : '';
  }
  var btns = $('m02-btns').querySelectorAll('button');
  for (var b = 0; b < btns.length; b++) {
    btns[b].addEventListener('click', function () {
      done[i] = this.getAttribute('data-a');
      $('m02-out').innerHTML = feedback(done[i]);
      score();
    });
  }
  $('m02-prev').addEventListener('click', function () { i = (i + Q.length - 1) % Q.length; render(); });
  $('m02-next').addEventListener('click', function () { i = (i + 1) % Q.length; render(); });
  render();
})();
