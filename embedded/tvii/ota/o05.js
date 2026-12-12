/* o05 交互排障沙盘：5 大量产级 OTA 事故急救室 */
(function () {
  'use strict';

  var logBox = document.getElementById('o5-log');
  if (!logBox) return;

  var kvBox = document.getElementById('o5-kv');
  var choicesBox = document.getElementById('o5-choices');
  var noteBox = document.getElementById('o5-note');
  var scoreEl = document.getElementById('o5-score');

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  var CASES = [
    {
      title: '案1：迟到异步回调毒杀下一轮升级',
      tags: [['现场状态', 'DCM_CANCEL 后秒接新 FF00', 'bad'], ['异常现象', '新升级刚进 PREPARING 就莫名报完成!', 'bad'], ['嫌疑模块', 'ABORTING / 硬件排空', 'chg']],
      logs: [
        ['l-warn', '[00:10.000] 第1次擦除超时 → Dcm 触发 DCM_CANCEL'],
        ['l-err',  '[00:10.002] (错误代码) SM 不等硬件停稳，当场直接切回 IDLE！'],
        ['l-tx',   '[00:10.050] 诊断仪立刻发起第2次 31 01 FF 00 → SM 进入 PREPARING'],
        ['l-err',  '[00:10.120] 第1次残留的 CFls 异步完成回调迟到砸入！SM 误判第2次擦除完成！'],
        ['l-err',  '[00:10.200] 紧接着写未擦净的旧扇区 → ECC 全面崩坏！']
      ],
      choices: [
        { ok: false, txt: '方案 A：延长诊断仪重发 FF00 的等待时间到 10 秒' },
        { ok: true,  txt: '方案 B：进入 ABORTING + 底层 DRAINING 等硬件彻底空闲才回 IDLE，期间新 FF00 回 NRC 0x21' },
        { ok: false, txt: '方案 C：收到 DCM_CANCEL 时直接软件复位整颗 MCU' }
      ],
      okMsg: '神医一针见血！绝不能指望外部诊断仪“自觉等 10 秒”，更不能随便暴力复位影响整车功能。标准工业解法是两级异步排空：主状态机守在 ABORTING 拒绝新 FF00（回 NRC 0x21），等底层 DRAINING 彻底停稳放锁上报 ABORT_DONE 后再干干净净回 IDLE！',
      badMsg: '不够彻底！靠诊断仪自觉延时不可靠，暴力整片复位会破坏整车诊断与通信状态。想想怎么在 ECU 内部用 ABORTING + DRAINING 把旧硬件彻底排空！'
    },
    {
      title: '案2：写到第 142 块时车主突然拔掉电瓶',
      tags: [['断电瞬间', 'DOWNLOADING 块 #142/257', 'chg'], ['Bank A', 'v1.0 未动过', 'ok'], ['Bank B', '半截 v2.0 + 空封印槽', 'bad']],
      logs: [
        ['l-tx',   '[01:15.400] $36 8E (块 #142) 正在写入 Bank B 扇区 #22...'],
        ['l-err',  '[01:15.412] ⚡ KL30 突然掉电！ECU 瞬间黑屏！'],
        ['l-dim',  '[01:20.000] 重新上电 BootROM / 安全引导自检...'],
        ['l-rx',   '[01:20.015] 硬件 Bank 映射仍指向 Bank A，且 Bank B 封印槽为全 0xFF'],
        ['l-rx',   '[01:20.030] 系统从 Bank A (v1.0) 平稳启动！']
      ],
      choices: [
        { ok: false, txt: '方案 A：上电后自动从第 143 块接着往 Bank B 里续写刚才那半截扇区' },
        { ok: true,  txt: '方案 B：安全留在 Bank A 运行，下次重刷必须从 FF00 完整重擦 Bank B 再从头传输' },
        { ok: false, txt: '方案 C：已经变砖，必须拆下 ECU 用烧录器救砖' }
      ],
      okMsg: '完全正确！半编程中断的 NOR 扇区可能存在浮栅电位不稳（ECC 不可靠），绝不能直接续写半截扇区；因为未切 Bank 且首页 16B 封印槽留空，汽车稳稳从 Bank A 复活，下次走 FF00 全擦干净即可 100% 恢复！',
      badMsg: '小心陷阱！掉电那一刻正在写的 Flash 页处于半编程不确定态，直接接着写会留下 ECC 暗雷；同时只要 Bank A 没动且没切 Bank，车绝对不会变砖！'
    },
    {
      title: '案3：耗时擦除撞穿 NRC 0x78 最大次数上限',
      tags: [['触发条件', '5 次 NRC 0x78 × P2* 5s = 25s', 'bad'], ['Dcm 动作', '回调 DCM_CANCEL', 'chg'], ['响应禁令', '严禁再发 $71/$7F', 'bad']],
      logs: [
        ['l-tx',   '[00:00.000] 31 01 FF 00（某从节点响应极慢）'],
        ['l-warn', '[00:00.050] ~ [00:20.050] Dcm 连续发出 5 次 7F 31 78 续命'],
        ['l-err',  '[00:25.050] 达到最大 Pending 上限！Dcm 自动回 7F 31 10 并调用 Adapter(DCM_CANCEL)'],
        ['l-warn', '[00:25.060] 问题：此时适配器与状态机应该怎么响应？']
      ],
      choices: [
        { ok: true,  txt: '方案 A：适配器向状态机投递 ABORT_REQ 且不再向 Dcm 写任何响应字节，状态机排空回 IDLE' },
        { ok: false, txt: '方案 B：适配器强行再发一个 7F 31 72 覆盖 Dcm 的错误码' },
        { ok: false, txt: '方案 C：忽略 DCM_CANCEL，继续默默把剩下的计划跑完进入 WAIT_DOWNLOAD' }
      ],
      okMsg: '精准命中！AUTOSAR Dcm 一旦下发 DCM_CANCEL，表明本次诊断事务已由 Dcm 终结，适配器绝不能再往响应缓冲写数据，只需触发 ABORT_REQ 走排空回 IDLE 保持前后端同步！',
      badMsg: '会闯大祸！如果忽略 DCM_CANCEL，诊断仪以为失败了而 ECU 偷偷进了 WAIT_DOWNLOAD，下次再发 FF00 就会吃 NRC 0x24 彻底死锁！'
    },
    {
      title: '案4：擦除 Flash 时整车突然被 SBC 看门狗硬复位',
      tags: [['硬件现象', '进入 FF00 后约 200 ms 突然重启', 'bad'], ['SBC 器件', '窗口看门狗 WDT 触发', 'chg'], ['根因嫌疑', '死循环阻塞主线程', 'bad']],
      logs: [
        ['l-tx',   '[00:01.000] 收到 FF00，启动片上 Code Flash 擦除'],
        ['l-err',  '[00:01.005] (错误代码) while (SROM_Erase_IsBusy()) { /* 死等 150ms */ }'],
        ['l-err',  '[00:01.180] WdgM 10ms 周期喂狗任务被彻底饿死，错过 SBC 开窗时间！'],
        ['l-err',  '[00:01.200] ⚡ SBC 拉低 nRST 复位脚，主控硬重启！']
      ],
      choices: [
        { ok: false, txt: '方案 A：在 while 死等循环里手动狂喂看门狗' },
        { ok: true,  txt: '方案 B：改成非阻塞异步状态机（每 5ms 轮询一次硬件状态），让 OS 与 WdgM 正常按窗口喂狗' },
        { ok: false, txt: '方案 C：做 OTA 前把 SBC 看门狗彻底关闭' }
      ],
      okMsg: '架构师级答案！窗口看门狗在死循环里乱喂容易撞进“关闭窗口”照样复位，而功能安全严禁随便关闭看门狗！唯有把所有 Flash 擦写做成非阻塞异步步进状态机，OS 调度和 WdgM 才能丝滑喂狗！',
      badMsg: '在车规窗口看门狗（Window WDT）下，循环里盲目狂喂会触发“过早喂狗复位”，而关闭看门狗更直接违反功能安全要求！'
    },
    {
      title: '案5：FF01 验签期间全车 NvM 写故障码集体超时报错',
      tags: [['耗时操作', 'HSM ECDSA 验签约 2.5 秒', 'chg'], ['连带受害', 'NvM / Fee 写 Work Flash 全超时', 'bad'], ['嫌疑资源', '全局 Flash 互斥锁', 'bad']],
      logs: [
        ['l-dim',  '[02:10.000] 下载完成，主控节点仍占着全局 Flash 锁不放'],
        ['l-tx',   '[02:10.050] 收到 FF01，HSM 启动 2.5 秒整镜像哈希与签名验证（纯只读！）'],
        ['l-err',  '[02:11.200] 车身应用请求 NvM_WriteBlock 存故障码 → 抢不到 Flash 锁干等！'],
        ['l-err',  '[02:12.500] 多个 NvM 任务排队超期报 FEE_BUSY 故障！']
      ],
      choices: [
        { ok: true,  txt: '方案 A：下载写完最后一页立即释锁；HSM 验签全程不持锁；验签 PASS 准备写 16B 封印前再重新拿锁' },
        { ok: false, txt: '方案 B：把全车 NvM 的超时时间改成 60 秒' },
        { ok: false, txt: '方案 C：取消 Flash 互斥锁，允许 CFls 和 Fee 同时操作闪存控制器' }
      ],
      okMsg: '太漂亮了！锁的持有范围要“极小化”——验签只读不写，绝不该占着写锁不放；只有真正写 Code Flash（擦除、页编程、写 16B 封印）那几毫秒才上锁，既保安全又不拖垮整车 NvM！',
      badMsg: '千万不能拆掉互斥锁（CFls 与 Fee 同时写闪存控制器会硬件冲突），也不能靠拉长全车超时掩盖问题！想想验签到底需不需要写 Flash？'
    }
  ];

  var curIdx = 0;
  var solved = [false, false, false, false, false];

  function updateScore() {
    var cnt = solved.filter(Boolean).length;
    scoreEl.textContent = '破案进度：' + cnt + ' / 5' + (cnt === 5 ? ' 🏆 专家通关！' : '');
  }

  function renderCase(idx, feedback) {
    curIdx = idx;
    var c = CASES[idx];
    for (var i = 0; i < 5; i++) {
      var b = document.getElementById('o5-c' + i);
      b.classList.toggle('active', i === idx);
      if (solved[i] && b.textContent.indexOf('✓ ') !== 0) b.textContent = '✓ ' + b.textContent;
    }

    kvBox.textContent = '';
    c.tags.forEach(function (t) {
      var d = el('div', 'ota-kv ' + t[2]);
      d.appendChild(el('span', null, t[0]));
      d.appendChild(el('strong', null, t[1]));
      kvBox.appendChild(d);
    });

    logBox.textContent = '';
    c.logs.forEach(function (l) { logBox.appendChild(el('div', l[0], l[1])); });

    choicesBox.textContent = '';
    c.choices.forEach(function (ch) {
      var btn = el('button', 'pri', ch.txt);
      btn.type = 'button';
      btn.addEventListener('click', function () {
        if (ch.ok) {
          solved[idx] = true;
          updateScore();
          renderCase(idx, { kind: 'ok', pill: '破案成功！', text: c.okMsg });
        } else {
          renderCase(idx, { kind: 'err', pill: '处方有误，再想想！', text: c.badMsg });
        }
      });
      choicesBox.appendChild(btn);
    });

    noteBox.textContent = '';
    if (feedback) {
      noteBox.appendChild(el('span', 'pill ' + feedback.kind, feedback.pill));
      noteBox.appendChild(document.createTextNode(feedback.text));
    } else {
      noteBox.appendChild(el('span', 'pill', '等待专家开处方'));
      noteBox.appendChild(document.createTextNode('阅读上面的故障日志证据链，点击下方你认为最专业、最安全的工程解决方案！'));
    }
    updateScore();
  }

  for (var k = 0; k < 5; k++) {
    (function (i) {
      document.getElementById('o5-c' + i).addEventListener('click', function () { renderCase(i, null); });
    })(k);
  }
  renderCase(0, null);
})();
