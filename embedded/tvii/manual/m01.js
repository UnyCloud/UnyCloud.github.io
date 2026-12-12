/* m01 订货码解码器：按 D1 Rev. *J Table 59–61 解释 CYT2BL 器件代码、订货代码与 JTAG IDCODE。纯前端，无依赖。 */
(function () {
  'use strict';
  var PKG = {
    '3': { name: '64-LQFP', res: [27, 7, 7, 5, 2], rsv: '0', sid: { B: 0xEA01, C: 0xEA02 } },
    '4': { name: '80-LQFP', res: [34, 8, 9, 7, 3], rsv: '0', sid: { B: 0xEA03, C: 0xEA04 } },
    '5': { name: '100-LQFP', res: [39, 8, 9, 8, 4], rsv: '0', sid: { B: 0xEA05, C: 0xEA06 } },
    '7': { name: '144-LQFP', res: [54, 8, 12, 8, 4], rsv: '0', sid: { B: 0xEA07, C: 0xEA08 } },
    '8': { name: '176-LQFP', res: [64, 8, 12, 8, 4], rsv: '1', sid: { B: 0xEA09, C: 0xEA0A } }
  };
  var HW = { B: 'eSHE on，HSM off，RSA-2048（Table 59 脚注 2：不支持 3DES、SHA-1/2/3、CRC、非对称加密向量单元）', C: 'eSHE on，HSM on，RSA-2048（HSM 功能由单独固件启用）' };
  var MKT = { A: 'No options', X: 'AUTOSAR package（Rev. *J 新增）' };
  var TEMP = { S: '−40 ~ 105 °C', E: '−40 ~ 125 °C' };
  var QUAL = { ES: '工程样品（Engineering samples）', GS: '车规标准等级（Standard grade of automotive）' };
  // Table 59 中真实存在的器件代码（封装 × 选项 × 温度）
  function inTable(p, h, m, t) {
    if (!PKG[p]) return false;
    if (m === 'A') return (h === 'B' || h === 'C') && (t === 'S' || t === 'E');
    if (m === 'X') return h === 'C' && t === 'E';
    return false;
  }
  function hex(n, w) { var s = n.toString(16).toUpperCase(); while (s.length < w) s = '0' + s; return '0x' + s; }
  function jtag(p, h) { return (0x1 << 28 | PKG[p].sid[h] << 12 | 0x069) >>> 0; }

  function decodeId(v) {
    var n = parseInt(v, 16);
    if (isNaN(n)) return [['bad', '无法解析为十六进制数。']];
    n = n >>> 0;
    var out = [['', 'IDCODE ' + hex(n, 8)],
      ['', '  位 31–28 版本 = ' + hex(n >>> 28, 1)],
      ['', '  位 27–12 器件号/硅片 ID = ' + hex((n >>> 12) & 0xFFFF, 4)],
      ['', '  位 11–1 制造商 = ' + hex((n >>> 1) & 0x7FF, 3)],
      ['', '  位 0 = ' + (n & 1)]];
    if (n === 0x6BA00477) { out.push(['ok', '这是 Arm CoreSight DAP 的 IDCODE（D1 p202），不是器件 ID。']); return out; }
    if ((n & 1) !== 1) out.push(['bad', '位 0 应恒为 1，读数可能有误。']);
    var sid = (n >>> 12) & 0xFFFF, hit = [];
    Object.keys(PKG).forEach(function (p) { ['B', 'C'].forEach(function (h) { if (PKG[p].sid[h] === sid) hit.push(p + h); }); });
    if (hit.length) {
      var p = hit[0][0], h = hit[0][1];
      out.push(['ok', '硅片 ID 对应：' + PKG[p].name + '，' + h + ' 型（CYT2BL' + p + h + 'A S/E' + (h === 'C' ? '、CYT2BL' + p + 'CX E' : '') + '）']);
      out.push(['', '注意：硅片 ID 不区分温度等级、营销选项、质量等级与包装。']);
      if (n !== jtag(p, h)) out.push(['bad', '版本或制造商字段与 Table 59 不同（期望 ' + hex(jtag(p, h), 8) + '）。']);
    } else out.push(['bad', '硅片 ID ' + hex(sid, 4) + ' 不在 D1 Rev. *J Table 59 中。']);
    return out;
  }

  function decode(raw) {
    var v = (raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!v) return [['bad', '请输入代码。']];
    if (/^0X[0-9A-F]{1,8}$/.test(v)) return decodeId(v);
    if (/^CYT2A0/.test(v) || /^CYT2BL\dD/.test(v)) return [['bad', v + '：D2 第 6 页适用料号表中可见此类型号，但 D1 Rev. *J 的 Table 60/61 未定义其字段，不能按本规则解码（待核实）。']];
    var m = /^CYT2BL([0-9])([A-Z])([A-Z])(.*)$/.exec(v);
    if (!m) return [['bad', '不是 CYT2BL 代码：应以 CYT2BL 开头，随后为 封装 + 硬件选项 + 营销选项。']];
    var p = m[1], h = m[2], mk = m[3], rest = m[4], out = [], ok = true;
    out.push(['', '前缀 CY（Cypress，Infineon 旗下）· 类别 T（TRAVEO）· 家族 2（T2G，Core M4）· 应用 B（Body）· 存储 L（4160/128/512 KB）']);
    if (PKG[p]) out.push(['', '封装 ' + p + '：' + PKG[p].name]); else { out.push(['bad', '封装 ' + p + '：Table 60 只定义 3/4/5/7/8。']); ok = false; }
    if (HW[h]) out.push(['', '硬件选项 ' + h + '：' + HW[h]]); else { out.push(['bad', '硬件选项 ' + h + '：Table 60 只定义 B/C。']); ok = false; }
    if (MKT[mk]) out.push(['', '营销选项 ' + mk + '：' + MKT[mk]]); else { out.push(['bad', '营销选项 ' + mk + '：Table 60 只定义 A/X。']); ok = false; }
    var t, kind;
    if (/^[SE]$/.test(rest)) { kind = '器件代码'; t = rest; out.push(['', '温度 ' + t + '：' + TEMP[t]]); }
    else {
      var o = /^([A-Z])([A-Z])([0-9])([A-Z]{2})([A-Z])(ES|GS)(T?)$/.exec(rest);
      if (!o) { out.push(['bad', '后缀无法按 Table 61 拆分：应为 修订(1) 晶圆厂(1) 保留(1) 封装代码(2) 温度(1) 质量(2) [包装 T]。']); return out; }
      kind = '订货代码'; t = o[5];
      out.push([o[1] === 'A' ? '' : 'bad', '修订 ' + o[1] + '：' + (o[1] === 'A' ? 'First revision（第一版硅）' : 'Table 61 只定义 A')]);
      out.push([o[2] === 'Q' ? '' : 'bad', '晶圆厂 ' + o[2] + '：' + (o[2] === 'Q' ? 'UMC（Fab 12i）Singapore' : 'Table 61 只定义 Q')]);
      var rsvOk = PKG[p] && o[3] === PKG[p].rsv;
      out.push([rsvOk ? '' : 'bad', '保留位 ' + o[3] + (rsvOk ? '' : '：Table 59 中该封装为 ' + (PKG[p] ? PKG[p].rsv : '?') + '（176 脚为 1，其余为 0）')]);
      out.push([o[4] === 'AZ' ? '' : 'bad', '封装代码 ' + o[4] + '：' + (o[4] === 'AZ' ? 'LQFP' : 'Table 61 只定义 AZ')]);
      out.push([TEMP[t] ? '' : 'bad', '温度 ' + t + '：' + (TEMP[t] || 'Table 61 只定义 S/E')]);
      out.push([o[6] === 'GS' ? '' : 'bad', '质量 ' + o[6] + '：' + QUAL[o[6]] + (o[6] === 'ES' ? ' —— 样品不在 Rev. *J 订货表中，不能用于车规测试记录' : '')]);
      out.push(['', '包装：' + (o[7] ? 'T = 编带（Tape and Reel）' : '空 = 托盘（Tray，默认）')]);
      if (!rsvOk || o[1] !== 'A' || o[2] !== 'Q' || o[4] !== 'AZ' || o[6] !== 'GS') ok = false;
    }
    if (!TEMP[t]) ok = false;
    var exists = ok && inTable(p, h, mk, t);
    out.push([exists ? 'ok' : 'bad', kind + (exists ? ' 在 D1 Rev. *J Table 59 中存在。' : ' 不在 D1 Rev. *J Table 59 中（命名合法不等于可订购）。')]);
    if (PKG[p] && HW[h]) {
      var r = PKG[p].res;
      out.push(['', PKG[p].name + ' 资源：ADC ' + r[0] + ' 路 · SCB ' + r[1] + ' · LIN ' + r[2] + ' · CAN FD ' + r[3] + ' · CXPI ' + r[4]]);
      out.push(['', '期望 JTAG IDCODE：' + hex(jtag(p, h), 8) + '（硅片 ID ' + hex(PKG[p].sid[h], 4) + '）；Arm DAP：0x6BA00477']);
      out.push(['', '器件代码 = CYT2BL' + p + h + mk + (t || '?')]);
    }
    return out;
  }

  function $(id) { return document.getElementById(id); }
  var inp = $('m01-in'), go = $('m01-go'), pre = $('m01-preset'), out = $('m01-out');
  if (!inp || !go || !out) return;
  function render() {
    out.textContent = '';
    decode(inp.value).forEach(function (l) {
      var d = document.createElement('div'); if (l[0]) d.className = l[0]; d.textContent = l[1]; out.appendChild(d);
    });
  }
  go.addEventListener('click', render);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') render(); });
  if (pre) pre.addEventListener('change', function () { if (pre.value) { inp.value = pre.value; render(); } });
  render();
  if (typeof window !== 'undefined') window.__m01decode = decode;
})();
