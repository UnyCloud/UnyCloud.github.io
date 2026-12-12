/* b01 启动停点定位器与 TOC2_FLAGS 解码器：纸面推理，不连接硬件。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var out = $('b01-out'), fout = $('b01-fout');
  if (!out || !fout) return;

  function locate(o) {
    if (o.xres === 'low') return ['A 电源/复位未释放', 'XRES_L 一直为低，MCU 根本没有离开复位。问题在 SBC 或复位电路一侧，与软件无关。', '回到 b00 步骤 4：查 SBC 复位释放条件、VCC1 是否达到门限、线上是否有别的器件拉低。'];
    if (o.xres === 'pulse') return ['B 反复复位（外部）', 'XRES_L 周期性被外部拉低，MCU 的 RES_CAUSE 只会记 XRES。HB-1 上最常见的来源是 SBC 看门狗未被服务。', '测低脉冲间隔并与 SBC 看门狗首次期限比较；见 b01 算例 1 与 b00 步骤 4。'];
    if (o.dbg === 'none') return ['A（先排除）/ 连接问题', 'XRES_L 正常但调试器完全连不上。先确认供电与复位，再查连接器线序。', '核对 8 针连接器与 P23.4–P23.7、XRES_L；不要尝试任何擦除或解锁操作。'];
    if (o.dbg === 'ap') return ['C ROM 引导受限', '调试端口可连但访问 CM0+ 受限，可能是器件保护状态限制了调试访问。', '只读确认保护状态与授权；本教程不涉及改变保护状态。'];
    if (o.pc === 'rom' || o.pc === 'sflash') {
      if (o.head === 'ff') return ['D Flash 引导找不到应用', '0x1000_0000 头两个字都是 0xFFFF_FFFF：Flash 是空的，满足条件时 Flash 引导进入内置加载器等待命令。', '查下载地址是否为 0x1000_0000、链接起点是否一致（b01 步骤 1）。'];
      if (o.st === 'toc') return ['D TOC2 无效', '状态字 0xF100_0101：TOC2 为空或无效。', '核对构建流程生成的 TOC2；不要手工改写 SFlash。'];
      if (o.st === 'app' || o.head === 'even') return ['D 应用结构无效', '状态字 0xF100_0107 或入口地址最低位为 0：格式不符或复位入口不在合法区域。', '核对基本应用格式（无头部、向量表在起点、256 B 对齐）与向量表第二个字（b01 步骤 2）。'];
      if (o.st === 'busy') return ['D 空转 / 加载器', '状态字 0xA100_0101：调试器在测试模式下接管，或正在执行内置加载器（原文两者同值）。', '确认调试器是否请求了测试模式；脱离调试器重新上电对比。'];
      if (o.st === 'err') return ['D Flash 引导报错', '状态字为其他 0xF100_01xx。', '对照 D3 表 34-3（第 725–726 页）逐项判读。'];
      if (o.bp === 'late' || o.st === 'ok') return ['E 在监听窗口内', '状态正常而 PC 仍在 ROM/SFlash：多半是在监听窗口里停住了（默认 20 ms）。', '放行运行，确认之后进入用户代码；需要时读 TOC2_FLAGS 的监听窗口字段。'];
      return ['D/E 待区分', 'PC 在 ROM/SFlash，但缺少状态字证据。', '在不改任何配置的前提下读 IPC_STRUCT2_DATA0（0x4022_004C）与 0x1000_0000 头两个字。'];
    }
    if (o.bp === 'miss') return ['D/F 入口不对', 'PC 在用户区但 Reset_Handler 断点不命中：CPUSS_CM0_VECTOR_TABLE_BASE 指向的表不是你以为的那张，或第二个字指向别处。', '读 CPUSS_CM0_VECTOR_TABLE_BASE（0x4020_1120）与该地址的头两个字，对照 map。'];
    if (o.main === 'fault' || o.pc === 'sram') return ['F 启动代码异常', '入口已命中，之后进入故障或跑到 SRAM：常见原因是栈非法、建立 ECC 前访问了 SRAM、拷贝源目颠倒。', '读 SP、故障地址；检查 ①② 是否使用了栈（b01 步骤 4）。'];
    if (o.main === 'none') return ['F 未到 main 或卡在自检', '入口命中但测试引脚不翻转：可能卡在拷贝/清零循环，或 main 自检失败进入停住循环。', '单步到 main；看自检两项哪一项失败；确认 P7.1 的 HSIOM 与驱动模式。'];
    if (o.main === 'reset') return ['WDT 片内看门狗', '翻转约 1 s 后复位，周而复始：复位后默认使能的 WDT 未被服务（上限约 0.952–1.050 s）。', '读 RES_CAUSE 确认 bit0；按 b01 步骤 5 方案 A 在期限内服务；注意调试器连接时 WDT 可能暂停。'];
    return ['完成标志', 'CM0+ 已进入 main 并持续运行。CM4 仍应处于复位（CPUSS_CM4_VECTOR_TABLE_BASE = 0xFFFF_0000）。', '用示波器测 P7.1 频率推算交接时钟（算例 2），然后进入 b02。'];
  }

  $('b01-run').addEventListener('click', function () {
    var o = {};
    ['xres', 'dbg', 'pc', 'st', 'head', 'bp', 'main'].forEach(function (k) { o[k] = $('b01-' + k).value; });
    var r = locate(o);
    out.innerHTML = '';
    var h = document.createElement('span');
    h.className = r[0] === '完成标志' ? 'ok' : 'bad';
    h.textContent = '停点：' + r[0];
    out.appendChild(h);
    out.appendChild(document.createTextNode('\n现象解释：' + r[1] + '\n下一步：' + r[2]));
  });

  var CLK = ['8 MHz IMO，不用 FLL', '25 MHz（IMO + FLL）', '50 MHz（IMO + FLL）', '沿用 ROM 引导的时钟配置（手册条件 100 MHz）'];
  var LW = { 0: '20 ms（默认）', 1: '10 ms', 2: '1 ms', 3: '0 ms', 4: '100 ms' };
  function decode() {
    var s = $('b01-flags').value.trim().replace(/_/g, '');
    var v = /^0x[0-9a-f]+$/i.test(s) ? parseInt(s, 16) : NaN;
    if (isNaN(v) || v < 0 || v > 0x7FF) { fout.textContent = '请输入 0x000–0x7FF 之间的十六进制数，例如 0x2CF。'; return; }
    var clk = v & 3, lw = (v >> 2) & 7, swj = (v >> 5) & 3, auth = (v >> 7) & 3, btl = (v >> 9) & 3;
    var bin = v.toString(2); while (bin.length < 11) bin = '0' + bin;
    var lines = [
      '0x' + v.toString(16).toUpperCase() + ' = 0b' + bin,
      '[1:0]  CLOCK_CONFIG   = ' + clk + ' → 交接时钟 ' + CLK[clk],
      '[4:2]  LISTEN_WINDOW  = ' + lw + ' → ' + (LW[lw] || '保留值，按手册核对'),
      '[6:5]  SWJ_PINS_CTL   = ' + swj + ' → ' + (swj === 2 ? '引导中配置调试脚' : '不配置调试脚，且跳过监听窗口'),
      '[8:7]  APP_AUTH_CTL   = ' + auth + ' → ' + (auth === 1 ? '不鉴别应用' : '鉴别应用签名'),
      '[10:9] FB_BOOTLOADER  = ' + btl + ' → ' + (btl === 1 ? '满足条件时允许内置加载器' : '禁用内置加载器')
    ];
    var eff = (swj !== 2) ? '实际监听窗口：0（因为调试脚未配置）' : '实际监听窗口：' + (LW[lw] || '保留值');
    lines.push(eff);
    lines.push('依据：D3 表 34-8（第 733–734 页）。只读解码，不涉及修改 TOC2。');
    fout.textContent = lines.join('\n');
  }
  $('b01-dec').addEventListener('click', decode);
  $('b01-flags').addEventListener('keydown', function (e) { if (e.key === 'Enter') decode(); });
  decode();
})();
