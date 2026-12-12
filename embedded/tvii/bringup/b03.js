/* b03 初始化列表与周期检查器：纸面模型，规则来自 EcuM / OS / RTE / BswM R22-11 与本篇假想方案。 */
(function () {
  'use strict';
  var LOCS = [
    { v: 'B0', t: 'Block 0' }, { v: 'B1', t: 'Block I' }, { v: 'BSWM', t: 'BswM 列表' },
    { v: 'NVM', t: 'NvM 读完后' }, { v: 'NONE', t: '不放入列表' }
  ];
  var RANK = { B0: 0, B1: 1, BSWM: 2, NVM: 3, NONE: 99 };
  /* noInit：R22-11 中没有初始化函数 */
  var MODS = [
    { id: 'Det', deps: [] },
    { id: 'Dem_PreInit', label: 'Dem（预初始化）', deps: [] },
    { id: 'Mcu', deps: [] },
    { id: 'Clock', label: '时钟切换（集成者函数）', deps: ['Mcu'] },
    { id: 'Port', deps: ['Mcu'] },
    { id: 'Dio', deps: ['Port'], noInit: true },
    { id: 'Spi', deps: ['Port', 'Clock'] },
    { id: 'SBC', label: 'SBC 驱动（含首次喂狗）', deps: ['Spi'] },
    { id: 'Wdg', deps: ['Mcu'] },
    { id: 'Gpt', deps: ['Mcu'] },
    { id: 'Icu', deps: ['Port'] },
    { id: 'Adc', deps: ['Port'] },
    { id: 'WdgIf', deps: ['Wdg'], noInit: true },
    { id: 'WdgM', deps: ['Wdg', 'SBC'] },
    { id: 'CanTrcv', deps: ['Port'] },
    { id: 'Can', deps: ['Port', 'Clock'] },
    { id: 'CanIf', deps: ['Can', 'CanTrcv'] },
    { id: 'CanSM', deps: ['CanIf'] },
    { id: 'CanNm', deps: ['CanIf'] },
    { id: 'PduR', deps: ['CanIf'] },
    { id: 'Com', deps: ['PduR'] },
    { id: 'ComM', deps: ['CanSM'] },
    { id: 'Fls', deps: ['Mcu'] },
    { id: 'Fee', deps: ['Fls'] },
    { id: 'NvM', deps: ['Fee'] },
    { id: 'Dem_Init', label: 'Dem（完整初始化）', deps: ['NvM', 'Dem_PreInit'] },
    { id: 'Dcm', deps: ['Dem_Init', 'PduR', 'ComM'] }
  ];
  var COMM = ['CanTrcv', 'Can', 'CanIf', 'CanSM', 'CanNm', 'PduR', 'Com', 'ComM'];
  var MEM = ['Fls', 'Fee', 'NvM'];
  var TASKS = [
    { v: 'T_Bsw_4ms', p: 0.004 }, { v: 'T_Sys_8ms', p: 0.008 }, { v: 'T_App_8ms', p: 0.008 }, { v: 'T_Mem_32ms', p: 0.032 }
  ];
  var MF = [
    { id: 'CanRd', fn: 'Can_MainFunction_Read', par: 'CanMainFunctionPeriod' },
    { id: 'CanTrcv', fn: 'CanTrcv_MainFunction', par: 'CanTrcvMainFunctionPeriod' },
    { id: 'CanSM', fn: 'CanSM_MainFunction', par: 'CanSMMainFunctionTimePeriod' },
    { id: 'CanNm', fn: 'CanNm_MainFunction', par: 'CanNmMainFunctionPeriod' },
    { id: 'ComM', fn: 'ComM_MainFunction_<Channel>', par: 'ComMMainFunctionPeriod' },
    { id: 'ComRx', fn: 'Com_MainFunctionRx', par: 'ComMainRxTimeBase' },
    { id: 'ComTx', fn: 'Com_MainFunctionTx', par: 'ComMainTxTimeBase' },
    { id: 'CanBo', fn: 'Can_MainFunction_BusOff', par: 'CanMainFunctionBusoffPeriod' },
    { id: 'EcuM', fn: 'EcuM_MainFunction', par: 'EcuMMainFunctionPeriod' },
    { id: 'BswM', fn: 'BswM_MainFunction', par: 'BswMMainFunctionPeriod' },
    { id: 'Dem', fn: 'Dem_MainFunction', par: 'DemTaskTime' },
    { id: 'NvM', fn: 'NvM_MainFunction', par: 'NvMMainFunctionPeriod' },
    { id: 'Fee', fn: 'Fee_MainFunction', par: 'FeeMainFunctionPeriod' },
    { id: 'Fls', fn: 'Fls_MainFunction', par: 'FlsMainFunctionPeriod' }
  ];

  var OK_INIT = {
    Det: 'B0', Dem_PreInit: 'B0', Mcu: 'B1', Clock: 'B1', Port: 'B1', Dio: 'NONE', Spi: 'B1', SBC: 'B1', Wdg: 'B1',
    Gpt: 'B1', Icu: 'B1', Adc: 'B1', WdgIf: 'NONE', WdgM: 'B1', CanTrcv: 'BSWM', Can: 'BSWM', CanIf: 'BSWM',
    CanSM: 'BSWM', CanNm: 'BSWM', PduR: 'BSWM', Com: 'BSWM', ComM: 'BSWM', Fls: 'BSWM', Fee: 'BSWM', NvM: 'BSWM',
    Dem_Init: 'NVM', Dcm: 'NVM'
  };
  var OK_MF = {
    CanRd: ['T_Bsw_4ms', '0.004'], CanTrcv: ['T_Bsw_4ms', '0.004'], CanSM: ['T_Bsw_4ms', '0.004'], CanNm: ['T_Bsw_4ms', '0.004'],
    ComM: ['T_Bsw_4ms', '0.004'], ComRx: ['T_Bsw_4ms', '0.004'], ComTx: ['T_Bsw_4ms', '0.004'], CanBo: ['T_Bsw_4ms', '0.004'],
    EcuM: ['T_Sys_8ms', '0.008'], BswM: ['T_Sys_8ms', '0.008'], Dem: ['T_Sys_8ms', '0.008'],
    NvM: ['T_Mem_32ms', '0.032'], Fee: ['T_Mem_32ms', '0.032'], Fls: ['T_Mem_32ms', '0.032']
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var PRESETS = { ok: { init: OK_INIT, mf: OK_MF } };
  var bi = clone(OK_INIT), bm = clone(OK_MF);
  bi.Det = 'B1'; bi.Dio = 'B1'; bi.Clock = 'BSWM'; bi.Spi = 'BSWM'; bi.SBC = 'BSWM'; bi.Dem_Init = 'BSWM';
  bm.CanSM = ['T_Bsw_4ms', '0.008']; bm.NvM = ['T_Bsw_4ms', '0.032']; bm.EcuM = ['T_App_8ms', '0.008'];
  PRESETS.bad = { init: bi, mf: bm };

  /* 首次喂狗时刻：来自 s05 第十一节的假想时间线（ms） */
  var T_FEED_BLOCK1 = 19.66, T_FEED_BSWM = 37.66;

  function $(id) { return document.getElementById(id); }
  function label(m) { return m.label || m.id; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function opts(list) { return list.map(function (o) { return '<option value="' + o.v + '">' + esc(o.t || o.v) + '</option>'; }).join(''); }

  function build() {
    var tb = $('b03-init').tBodies[0]; tb.innerHTML = '';
    MODS.forEach(function (m) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<th scope="row">' + esc(label(m)) + '</th><td><select id="b03-i-' + m.id + '" aria-label="' + esc(label(m)) + ' 初始化位置">' + opts(LOCS) + '</select></td>';
      tb.appendChild(tr);
    });
    var tb2 = $('b03-mf').tBodies[0]; tb2.innerHTML = '';
    MF.forEach(function (f) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<th scope="row"><code>' + esc(f.fn) + '</code></th><td><select id="b03-t-' + f.id + '" aria-label="' + esc(f.fn) + ' 所在任务">' + opts(TASKS) + '</select></td>' +
        '<td><input id="b03-p-' + f.id + '" size="6" aria-label="' + esc(f.par) + '"> <small>' + esc(f.par) + '</small></td>';
      tb2.appendChild(tr);
    });
  }

  function load(name) {
    var p = PRESETS[name] || PRESETS.ok;
    MODS.forEach(function (m) { $('b03-i-' + m.id).value = p.init[m.id]; });
    MF.forEach(function (f) { $('b03-t-' + f.id).value = p.mf[f.id][0]; $('b03-p-' + f.id).value = p.mf[f.id][1]; });
    $('b03-out').textContent = '已载入。点“检查”。';
  }

  function check() {
    var errs = [], warns = [], info = [];
    var loc = {}, idx = {};
    MODS.forEach(function (m, i) { loc[m.id] = $('b03-i-' + m.id).value; idx[m.id] = i; });
    function before(a, b) { /* a 是否在 b 之前执行 */
      if (loc[a] === 'NONE') return false;
      return RANK[loc[a]] < RANK[loc[b]] || (loc[a] === loc[b] && idx[a] < idx[b]);
    }
    MODS.forEach(function (m) {
      var L = loc[m.id], name = label(m);
      if (m.noInit) {
        if (L !== 'NONE') errs.push(name + '：R22-11 中没有初始化函数，不能放进任何初始化列表（生成或链接时会失败）。');
        return;
      }
      if (L === 'NONE') { errs.push(name + '：没有放进任何列表，永远不会被初始化。'); return; }
      if (L === 'B0' && m.id !== 'Det' && m.id !== 'Dem_PreInit') errs.push(name + '：Block 0 在选定后构建配置之前执行，只能放 VOID / NULL_PTR 的项（EcuM 表 7.1）。');
      m.deps.forEach(function (d) {
        var dm = MODS[idx[d]];
        if (dm.noInit) { if (!before(dm.deps[0], m.id)) errs.push(name + ' 依赖 ' + label(dm) + '，而后者所依赖的 ' + dm.deps[0] + ' 尚未就绪。'); return; }
        if (!before(d, m.id)) errs.push(name + ' 依赖 ' + label(dm) + '，但 ' + label(dm) + ' 没有在它之前初始化（当前位置：' + loc[d] + ' → ' + L + '）。');
      });
    });
    if (loc.Det !== 'B0') errs.push('Det 应在 Block 0 最先初始化，其他模块才能上报开发错误（EcuM 表 7.3）。');
    if (loc.Dem_PreInit !== 'B0') warns.push('Dem 预初始化不在 Block 0：在它之前上报的事件可能丢失。');
    ['Mcu', 'Clock', 'Port'].forEach(function (k) {
      if (loc[k] !== 'B1' && loc[k] !== 'NONE') errs.push(label(MODS[idx[k]]) + ' 应在 Block I（StartOS 之前）' + (k === 'Clock' ? '：否则 OS 节拍在 PLL 切换前按参考时钟走，周期任务慢十几倍（s05）。' : '。'));
    });
    if (loc.Dem_Init !== 'NVM') errs.push('Dem 完整初始化应在 NvM 读完之后（规则 R_NvmReady），否则读不到已存的故障数据。');
    if (loc.Dcm !== 'NVM' && loc.Dcm !== 'NONE') warns.push('Dcm 在 NvM 读完之前初始化：它依赖 Dem 的完整初始化。');
    COMM.forEach(function (k) { if (loc[k] === 'B1') warns.push(k + ' 放在 Block I：规范推荐放 BswM 列表；会拉长首次喂狗前的时间，且 Block I 不能用二类中断。'); });
    MEM.forEach(function (k) { if (loc[k] === 'B1') warns.push(k + ' 放在 Block I：存储栈初始化要靠主函数推进（Fee_Init 异步），OS 未运行时无法完成。'); });

    var win = Number($('b03-win').value);
    var feed = (loc.Spi === 'B1' && loc.SBC === 'B1') ? T_FEED_BLOCK1 : T_FEED_BSWM;
    if (loc.SBC === 'NONE' || loc.Spi === 'NONE') errs.push('SBC 驱动或 Spi 没有初始化：SBC 看门狗不会被喂，MCU 将被反复复位。');
    else if (!(win > 0)) errs.push('SBC 窗口不是有效数字。');
    else {
      var m = win - feed;
      var msg = '首次喂狗约 ' + feed.toFixed(2) + ' ms（s05 第十一节假想时间线），窗口 ' + win + ' ms，余量 ' + m.toFixed(2) + ' ms。';
      if (m < 0) errs.push(msg + ' 超出窗口：上电后会被 SBC 复位。');
      else if (m < 0.2 * win) { warns.push(msg + ' 余量不足 20%。'); }
      else info.push(msg);
    }

    var tp = {}; TASKS.forEach(function (t) { tp[t.v] = t.p; });
    MF.forEach(function (f) {
      var task = $('b03-t-' + f.id).value, v = Number($('b03-p-' + f.id).value), real = tp[task];
      if (!(v > 0)) { errs.push(f.fn + '：' + f.par + ' 不是有效的正数。'); return; }
      if (Math.abs(v - real) > 1e-9) {
        var r = v / real;
        errs.push(f.fn + '：' + f.par + ' = ' + v + ' s，但所在任务 ' + task + ' 的周期是 ' + real + ' s。模块按 ' + v + ' s 换算超时，实际每 ' + real + ' s 调用一次 → 内部计时' + (r > 1 ? '快' : '慢') + ' ' + (r > 1 ? r : 1 / r).toFixed(2) + ' 倍。');
      }
      if (f.id === 'EcuM' && task === 'T_App_8ms') warns.push('EcuM_MainFunction 不应放在调用可运行实体的任务里（EcuM SWS 第 145 页）。');
    });
    if ($('b03-t-NvM').value !== 'T_Mem_32ms' || $('b03-t-Fls').value !== 'T_Mem_32ms') warns.push('存储栈主函数不在最低优先级任务：Flash 擦除期间若驱动忙等，会拖住更紧急的周期工作。');

    var html = '';
    html += errs.length ? '<span class="bad">✘ ' + errs.length + ' 个错误：</span>\n' + errs.map(function (e) { return '  · ' + esc(e); }).join('\n') + '\n' : '<span class="ok">✔ 没有发现错误。</span>\n';
    if (warns.length) html += '提醒 ' + warns.length + ' 条：\n' + warns.map(function (e) { return '  · ' + esc(e); }).join('\n') + '\n';
    if (info.length) html += info.map(function (e) { return '  · ' + esc(e); }).join('\n');
    $('b03-out').innerHTML = html;
    return { errors: errs, warnings: warns, info: info };
  }

  function init() {
    if (!$('b03-lab')) return;
    build(); load('ok');
    $('b03-out').textContent = '点“载入”再点“检查”。';
    $('b03-load').addEventListener('click', function () { load($('b03-preset').value); });
    $('b03-run').addEventListener('click', check);
  }
  if (typeof window !== 'undefined') window.b03Lab = { load: load, check: check };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
