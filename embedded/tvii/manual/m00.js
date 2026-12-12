/* m00 问题分诊台：按问题类型给出该查的资料、起始页、交叉核对与去处。纯前端，无依赖。 */
(function () {
  'use strict';
  var T = {
    cap: { name: '器件能力 / 资源数量', cases: {
      count: { name: '某外设在 64-LQFP 上有几路', first: 'D1 Table 1（p8–9）64-LQFP 列', start: 'p8', check: 'D1 Table 2（p10）实例编号；Table 59（p203）订货表同列', go: ['../chip/c01.html', 'c01 芯片总览'], trap: '把封面特性页或 D3 的家族最大值当成本封装的数量。' },
      feature: { name: '有没有某功能（如 HSM、AUTOSAR 包）', first: 'D1 Table 59（p203）对应订货型号一行', start: 'p203', check: 'D1 Table 60/61（p206–207）字段含义；Table 59 脚注 2）（p205）', go: ['m01.html', 'm01 型号与版本'], trap: '硬件选项“有”不等于固件、密钥已经就绪。' }
    } },
    pin: { name: '引脚与复用', cases: {
      alt: { name: '某个脚能当什么', first: 'D1 §13 Table 16（p54 起）', start: 'p54', check: 'D1 §11（p38 起）脚号↔端口；D2 HSIOM（p1031 起）编码', go: ['m05.html', 'm05 引脚查找法'], trap: '只看复用表，不看封装引脚表，结果查到 64 脚封装上不存在的端口。' },
      where: { name: '某功能能从哪些脚出来', first: 'D1 Table 2（p10）确认实例可用', start: 'p10', check: 'D1 §13 复用表逐行搜索功能名', go: ['../chip/c06.html', 'c06 GPIO 与 HSIOM'], trap: '实例“可用”只表示最少引脚能引出，不等于每个可选信号都能引出。' },
      power: { name: '电源脚、哪个端口属于哪个电源域', first: 'D1 §12 Table 15（p52）', start: 'p52', check: 'D1 Table 5（p19）I/O 端口电源来源', go: ['../chip/c01.html#hb1', 'c01 HB-1 实例'], trap: '按大封装的电源域划分推断 64 脚封装。' }
    } },
    elec: { name: '电气参数', cases: {
      supply: { name: '供电电压能取多少', first: 'D1 §27.2 SID40（p141）推荐工作条件', start: 'p141', check: 'D1 §27.1 SID10（p137）绝对最大值——只是“不损坏”的界限', go: ['m02.html', 'm02 读 Datasheet'], trap: '把绝对最大值当作可以长期工作的范围。' },
      timing: { name: '时间类参数（复位、擦除、唤醒）', first: 'D1 §27 对应小节（复位 §27.4 p147、存储 §27.9 p176、系统资源 §27.10 p178）', start: 'p147', check: 'D3 对应章节的流程与条件', go: ['../chip/c16.html', 'c16 Flash'], trap: '引用典型值做最坏情况设计。' },
      clock: { name: '时钟频率与晶体要求', first: 'D1 §27.11（p192 起）Table 48/49', start: 'p192', check: 'D3 §18 时钟系统（p228）', go: ['../chip/c05.html', 'c05 时钟树'], trap: '忘记 PLL 输入频率范围与各级分频上限。' }
    } },
    behave: { name: '模块行为与使用顺序', cases: {
      flow: { name: '某外设怎么初始化、状态机怎样跳转', first: 'D3 对应章（例：CAN FD §23 p319、SCB §24 p396）', start: 'D3 章首', check: 'D2 对应模块寄存器位域；D1 资源数量', go: ['../chip/c08.html', 'c08 CAN FD'], trap: '只看 D2 的位定义，拼出一个顺序错误的初始化。' },
      boot: { name: '上电、复位、启动流程', first: 'D1 §8（p26）', start: 'p26', check: 'D3 §11 BootROM（p164）、§19 复位（p253）、§34 Flash 引导（p708）', go: ['../minimum/s01.html', 's01 启动链'], trap: '以为复位后直接从用户向量表开始执行。' },
      reset: { name: '某种复位后哪些状态保留', first: 'D3 §19 表 19-1（p254）', start: 'p254', check: '勘误；D2 SRSS 复位原因寄存器', go: ['../chip/c15.html#rescause', 'c15 复位原因'], trap: '假设所有复位都保留 SRAM。' }
    } },
    reg: { name: '寄存器地址与位域', cases: {
      addr: { name: '某寄存器的地址、位域、复位值', first: 'D2 模块章（字母序：CPUSS p689、GPIO p980、HSIOM p1031、SRSS p1642 …）', start: 'D2 模块章', check: 'D2 p2–5 权限/访问类型/宽度约定；D3 使用顺序', go: ['m03.html', 'm03 读寄存器表'], trap: '把 Default 当成“上电后实际读到的值”。' },
      access: { name: '访问属性（RW1C、权限、宽度）', first: 'D2 p2（权限）、p3（软件访问）、p5（宽度）', start: 'p2', check: '具体寄存器条目是否另有说明', go: ['m04.html', 'm04 读写陷阱'], trap: '对 RW1C 寄存器做读-改-写，误清其他标志。' }
    } },
    errata: { name: '已知缺陷', cases: {
      known: { name: '某现象是不是硅片缺陷', first: '现行独立勘误（文档号待核实）', start: '勘误汇总表', check: '料号与硅版本是否在适用表中；D1/D3 描述', go: ['m01.html#errata', 'm01 勘误对应'], trap: 'Datasheet Rev. *I 起已不含勘误，只翻 Datasheet 会以为“没有已知问题”。' }
    } },
    board: { name: '板级连接', cases: {
      net: { name: '某信号接到哪里、上下拉多大', first: '原理图', start: '原理图对应页', check: 'D1 §11 脚号；D1 §27.5 I/O 规格', go: ['../bringup/b00.html', 'b00 上电前检查'], trap: '把网络名当成芯片信号名去手册里搜。' },
      part: { name: '板上贴的到底是哪颗料', first: '物料表完整订货代码', start: '—', check: '原理图器件代码；D1 Table 59；芯片标识寄存器', go: ['m01.html#hb1', 'm01 料号核对'], trap: '只看原理图的器件代码，忽略温度等级、样品等级与包装后缀。' }
    } },
    std: { name: 'AUTOSAR 标准接口', cases: {
      api: { name: '某 API 的签名、同步性、返回值', first: '对应 SWS 第 8 章（例：MCU Driver §8.3.3 p26–27）', start: 'SWS §8', check: 'SWS 第 7 章行为需求；分层说明', go: ['../autosar/a02.html', 'a02 Mcu/Port/Dio'], trap: '从 PDF 文本复制 API 表，行标签错位（见本篇第九节）。' },
      cfg: { name: '某配置参数的含义与范围', first: '对应 SWS 第 10 章 ECUC 参数', start: 'SWS §10', check: '供应商扩展参数另见其手册', go: ['../autosar/a01.html', 'a01 配置与初始化'], trap: '把供应商扩展参数当成标准参数。' }
    } },
    impl: { name: '实际软件实现', cases: {
      vendor: { name: '驱动实际怎么做（是否等待、是否用 DMA）', first: '供应商用户手册', start: '—', check: '源码与生成配置；必要时实测', go: ['../autosar/a00.html', 'a00 分层与边界'], trap: '用标准规范推断实现细节。' }
    } }
  };
  var CONF = {
    none: '',
    ver: '冲突处理：两份资料修订或适用料号不同 → 排除不适用的那份，换到正确修订再比较。',
    errata: '冲突处理：勘误有相关条目 → 先核对料号与硅版本是否在适用表中；适用则按勘误执行，并在设计记录中写明 Errata ID。',
    same: '冲突处理：修订都对仍矛盾 → 参数以 D1、位定义以 D2、行为与顺序以 D3 为准；跨类仍无法判定时标“待核实”，按保守方案设计并向原厂确认，同时写下两处页码。'
  };
  function $(id) { return document.getElementById(id); }
  var typeSel = $('m00-type'), caseSel = $('m00-case'), confSel = $('m00-conflict'), out = $('m00-out');
  if (!typeSel || !caseSel || !confSel || !out) return;
  Object.keys(T).forEach(function (k) {
    var o = document.createElement('option'); o.value = k; o.textContent = T[k].name; typeSel.appendChild(o);
  });
  function fillCases() {
    caseSel.innerHTML = '';
    var cs = T[typeSel.value].cases;
    Object.keys(cs).forEach(function (k) {
      var o = document.createElement('option'); o.value = k; o.textContent = cs[k].name; caseSel.appendChild(o);
    });
  }
  function render() {
    var c = T[typeSel.value].cases[caseSel.value];
    if (!c) return;
    out.textContent = '';
    var lines = [
      ['先查', c.first],
      ['起始位置', c.start],
      ['交叉核对', c.check],
      ['常见误判', c.trap]
    ];
    lines.forEach(function (l) {
      var p = document.createElement('div');
      var b = document.createElement('strong'); b.textContent = l[0] + '：';
      p.appendChild(b); p.appendChild(document.createTextNode(l[1]));
      if (l[0] === '常见误判') p.className = 'bad';
      out.appendChild(p);
    });
    var g = document.createElement('div');
    var gb = document.createElement('strong'); gb.textContent = '去哪学：';
    var a = document.createElement('a'); a.href = c.go[0]; a.textContent = c.go[1];
    g.appendChild(gb); g.appendChild(a); out.appendChild(g);
    var cf = CONF[confSel.value];
    if (cf) { var d = document.createElement('div'); d.className = 'ok'; d.textContent = cf; out.appendChild(d); }
  }
  typeSel.addEventListener('change', function () { fillCases(); render(); });
  caseSel.addEventListener('change', render);
  confSel.addEventListener('change', render);
  fillCases(); render();
})();
