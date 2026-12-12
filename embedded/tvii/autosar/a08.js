/* a08 MemMap 关键字生成器与 SRAM 保持判定器：纸面工具，规则见正文（SWS Memory Mapping R22-11；D3 表 19-1）。无依赖。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  // 段类型：是否带初始化策略、是否必须带对齐、是否允许 coreScope、是否必须 refinement
  var TYPES = {
    'VAR': { pol: true, align: true, core: 'policy', ref: false, dest: 'CM4_RAM（.data 复制或 .bss 清零）' },
    'VAR_FAST': { pol: true, align: true, core: 'policy', ref: false, dest: 'CM4_RAM（本芯片无紧耦合 RAM）' },
    'VAR_SLOW': { pol: true, align: true, core: 'policy', ref: false, dest: 'CM4_BULK（SRAM1）' },
    'INTERNAL_VAR': { pol: true, align: true, core: 'policy', ref: false, dest: 'CM4_RAM' },
    'VAR_SAVED_ZONE': { pol: false, align: true, core: false, ref: true, dest: 'KEEP_RAM 一类保持区，策略隐含 POWER-ON-CLEARED' },
    'CONST_SAVED_RECOVERY_ZONE': { pol: false, align: true, core: false, ref: true, dest: 'CM4_FLASH' },
    'CONST': { pol: false, align: true, core: false, ref: false, dest: 'CM4_FLASH' },
    'CALIB': { pol: false, align: true, core: false, ref: false, dest: 'CM4_FLASH（标定方案另议）' },
    'CONFIG_DATA': { pol: false, align: true, core: false, ref: false, cfg: true, dest: 'CM4_FLASH；POSTBUILD 可独立成扇区对齐段' },
    'CODE': { pol: false, align: false, core: true, ref: false, dest: 'CM4_FLASH' },
    'CALLOUT_CODE': { pol: false, align: false, core: true, ref: false, dest: 'CM4_FLASH' },
    'CODE_FAST': { pol: false, align: false, core: true, ref: false, dest: 'CM4_FLASH，或评估后复制到 SRAM 执行' },
    'CODE_SLOW': { pol: false, align: false, core: true, ref: false, dest: 'CM4_FLASH' }
  };

  function keyword() {
    var pre = $('mk-prefix').value.trim(), t = $('mk-type').value, pol = $('mk-pol').value;
    var ref = $('mk-ref').value.trim().toUpperCase(), saf = $('mk-saf').value, core = $('mk-core').value;
    var al = $('mk-align').value, cfg = $('mk-cfg').value;
    var d = TYPES[t], msg = [], bad = 0;
    function e(m) { msg.push('<span class="bad">✗ ' + m + '</span>'); bad++; }
    function w(m) { msg.push('<span class="bad">△ ' + m + '</span>'); }
    function ok(m) { msg.push('<span class="ok">✓ ' + m + '</span>'); }
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(pre)) e('前缀须是合法的 C 标识符');
    else if (pre !== pre.toUpperCase()) w('BSW 模块前缀通常为大写模块实现前缀；SWC 用组件类型名（区分大小写，SWS_MemMap_00022）');
    var parts = [t];
    if (d.cfg) parts.push(cfg);
    if (d.pol) {
      if (pol === '—') e(t + ' 必须带 {INIT_POLICY}');
      else { parts.push(pol); if (pol === 'NO_INIT' || pol === 'POWER_ON_INIT') w(pol + ' 已废弃，将在后续版本移除；改用 CLEARED / INIT / POWER_ON_CLEARED（第 27 页）'); }
    } else if (pol !== '—') e(t + ' 的关键字不带 {INIT_POLICY}');
    if (d.ref && !ref) e(t + ' 必须带 {refinement}，说明保存区内容');
    if (ref) { if (!/^[A-Z0-9_]+$/.test(ref)) e('refinement 只用大写字母、数字和下划线'); else parts.push(ref); }
    if (saf !== '—') { if (saf === 'QM') w('QM 可以省略（SWS_MemMap_00037）'); parts.push(saf); }
    if (core !== '—') {
      var allowed = d.core === true || (d.core === 'policy' && (pol === 'CLEARED' || pol === 'INIT'));
      if (!allowed) e('{coreScope} 不适用于 ' + t + (d.core === 'policy' ? '（VAR 类只在 CLEARED / INIT 时允许，第 30 页）' : ''));
      else { if (core === 'GLOBAL') w('GLOBAL 可以省略；LOCAL 必须写出（SWS_MemMap_00039）'); parts.push(core); }
    }
    if (d.align) { if (al === '—') e(t + ' 必须带 {ALIGNMENT}'); else parts.push(al); }
    else if (al !== '—') e(t + ' 的关键字不带 {ALIGNMENT}');
    var name = parts.join('_');
    var out = [];
    if (!bad) {
      out.push('#define ' + pre + '_START_SEC_' + name);
      out.push('#include "' + pre + '_MemMap.h"');
      out.push('/* 对象定义（只放同一类：' + (t.indexOf('CODE') >= 0 ? '代码' : (t.indexOf('CONST') >= 0 || t === 'CALIB' || t === 'CONFIG_DATA' ? '常量' : '变量')) + '，SWS_MemMap_00016） */');
      out.push('#define ' + pre + '_STOP_SEC_' + name);
      out.push('#include "' + pre + '_MemMap.h"');
      ok('HB-1 假想布局中的去向：' + d.dest);
      if (pol === 'POWER_ON_CLEARED') w('保持段：只在低压类复位后有效；放在首个 32 KB 块内、避开 SRAM 最后 6 KB、用 32 位写更新（第五节）');
    }
    $('mk-out').innerHTML = (out.length ? out.join('\n').replace(/</g, '&lt;') + '\n' : '') + msg.join('\n');
  }

  var RESETS = {
    POR: ['HV', false, '上电复位'], XRES: ['HV', false, '外部 XRES（HB-1：SBC 拉复位）'], BOD: ['HV', false, '欠压'],
    WDT: ['HV', false, '基本 WDT'], HIB: ['HV', false, 'Hibernate 唤醒'], MCWDT: ['LV', true, 'MCWDT'],
    SOFT: ['LV', true, 'AIRCR.SYSRESETREQ（软件复位）'], DBG: ['LV', true, 'CDBGRSTREQ（调试复位）'], FAULT: ['LV', true, '故障结构请求'],
    CSVHF0: ['LV', false, 'CSV 监测 CLK_HF0'], CSVHF: ['LV', true, 'CSV 监测其他 CLK_HF'], CSVREF: ['LV', false, 'CSV 参考时钟']
  };
  function retain() {
    var r = RESETS[$('rt-reset').value], reg = $('rt-region').value, wid = $('rt-width').value, wb = $('rt-wb').value === '1';
    var lines = [], ok = r[1];
    lines.push('复位类别：' + r[0] + '（' + r[2] + '）');
    if (!r[1]) lines.push('<span class="bad">✗ 该复位后 SRAM 不保持（D3 表 19-1）。启动代码必须用 32 位写重新初始化该段，任何“保持”数据都不可信。</span>');
    else {
      lines.push('<span class="ok">✓ 该类复位在 RAM 有序关闭时保持 SRAM（表注 i/k）</span>');
      if (wid === '8' && !wb) { ok = false; lines.push('<span class="bad">✗ 最后一次更新是部分写且未确认写缓冲排空：部分写经写缓冲，复位前未排空可能丢失（D3 §10.2、§10.4）</span>'); }
      else if (wid === '8') lines.push('△ 部分写已确认 WB_EMPTY=1，可接受；更稳妥的是一律 32 位写');
    }
    if (reg === 'last6k') { ok = false; lines.push('<span class="bad">✗ SRAM 最后 6 KB 可能被原厂启动固件改写，跨复位不保证保持（D3 第 255 页）</span>'); }
    if (reg === 'sram1') lines.push('△ SRAM1：若 DeepSleep 时选择不保持 SRAM1，睡眠唤醒后内容也会丢失');
    if (reg === 'blk0') lines.push('✓ 首个 32 KB 块按 D1 图 2 注 13 必须在各模式下保持供电或保持');
    lines.push(ok ? '<span class="ok">结论：可以读取，但仍须校验版本与校验字后再使用。</span>' : '<span class="bad">结论：不能信任旧值；按冷启动处理（判断依据用 RES_CAUSE，而不是读这个段本身）。</span>');
    $('rt-out').innerHTML = lines.join('\n');
  }
  function init() {
    if (!$('mm-lab')) return;
    $('mk-run').addEventListener('click', keyword);
    $('rt-run').addEventListener('click', retain);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
