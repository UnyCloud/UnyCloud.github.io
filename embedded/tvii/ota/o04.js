/* o04 交互实验室：CYT2BL 双 Bank 烧写、绕槽落印与切 Bank 撤回沙盒 */
(function () {
  'use strict';

  var gridA = document.getElementById('o4-grid-a');
  if (!gridA) return;

  var gridB = document.getElementById('o4-grid-b');
  var kvBox = document.getElementById('o4-kv');
  var noteBox = document.getElementById('o4-note');
  var aTag = document.getElementById('o4-a-tag');
  var bTag = document.getElementById('o4-b-tag');

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* 每个 Bank 用 16 格代表真实 4 区几何：
     0-1: 安全引导保护区(32K×)
     2: 首页(含16B封印槽)
     3-11: 大扇区区(32K×)
     12-14: 小扇区区(8K× 标定+签名)
     15: 末尾8K制造数据保护区 */
  var NAMES = [
    'HSM引导0', 'HSM引导1', '首页+封印槽', '大扇区 32K',
    '大扇区 32K', '大扇区 32K', '大扇区 32K', '大扇区 32K',
    '大扇区 32K', '大扇区 32K', '大扇区 32K', '大扇区 32K',
    '小扇区 8K', '小扇区 8K', '8K+64B签名', '制造数据8K'
  ];

  var step = 0; /* 0:init 1:erased 2:page0 3:allprog 4:sealed 5:switched */
  var activeBank = 'A';
  var flashLock = '释放';
  var sealState = '擦除空槽 (0xFF)';
  var switchedThisBoot = false;
  var faultMode = ''; /* '' | 'rww' | 'revert' */

  function makeBankCells(isTarget) {
    var arr = [];
    for (var i = 0; i < 16; i++) {
      if (i <= 1 || i === 15) {
        arr.push({ cls: 'prot', txt: NAMES[i] });
      } else if (!isTarget) {
        arr.push({ cls: i === 2 ? 'sealed' : 'old', txt: i === 2 ? 'v1.0 已封印' : NAMES[i] });
      } else {
        if (faultMode === 'rww' && i >= 2 && i <= 6) {
          arr.push({ cls: 'fault', txt: 'BusFault!' });
        } else if (step === 0) {
          arr.push({ cls: 'old', txt: '旧残留' });
        } else if (step === 1) {
          arr.push({ cls: 'erased', txt: '已擦 0xFF' });
        } else if (step === 2) {
          if (i === 2) arr.push({ cls: 'seal', txt: '槽空/后496B✓' });
          else arr.push({ cls: 'erased', txt: '已擦 0xFF' });
        } else if (step === 3) {
          if (i === 2) arr.push({ cls: 'seal', txt: '槽仍空(待印)' });
          else if (i === 14) arr.push({ cls: 'prog', txt: '64B 签名✓' });
          else arr.push({ cls: 'prog', txt: 'v2.0 写入✓' });
        } else if (step >= 4) {
          if (i === 2) arr.push({ cls: 'sealed', txt: 'v2.0 已封印!' });
          else if (i === 14) arr.push({ cls: 'prog', txt: '验签 PASS' });
          else arr.push({ cls: 'prog', txt: 'v2.0 就绪' });
        }
      }
    }
    return arr;
  }

  function render(pill, kind, note) {
    aTag.className = 'bank-tag ' + (activeBank === 'A' ? 'run' : 'idle');
    aTag.textContent = activeBank === 'A' ? '运行 0x1000_0000' : '备份 0x1200_0000';
    bTag.className = 'bank-tag ' + (activeBank === 'B' ? 'run' : 'idle');
    bTag.textContent = activeBank === 'B' ? '★ 新运行 0x1000_0000' : '非活动 0x1200_0000';

    var cellsA = makeBankCells(false);
    var cellsB = makeBankCells(true);

    gridA.textContent = '';
    cellsA.forEach(function (c) { gridA.appendChild(el('div', 'sec-cell ' + c.cls, c.txt)); });
    gridB.textContent = '';
    cellsB.forEach(function (c) { gridB.appendChild(el('div', 'sec-cell ' + c.cls, c.txt)); });

    kvBox.textContent = '';
    [
      ['当前活动视图', 'Bank ' + activeBank + ' @ 0x1000_0000', activeBank === 'B' ? 'ok' : ''],
      ['Flash 互斥锁', flashLock, flashLock.indexOf('持有') >= 0 ? 'chg' : 'ok'],
      ['Bank B 封印槽', sealState, sealState.indexOf('已盖章') >= 0 ? 'ok' : (faultMode ? 'bad' : '')],
      ['本次上电已切', switchedThisBoot ? 'TRUE (防二次翻转)' : 'FALSE', switchedThisBoot ? 'ok' : '']
    ].forEach(function (it) {
      var d = el('div', 'ota-kv ' + it[2]);
      d.appendChild(el('span', null, it[0]));
      d.appendChild(el('strong', null, it[1]));
      kvBox.appendChild(d);
    });

    noteBox.textContent = '';
    noteBox.appendChild(el('span', 'pill ' + kind, pill));
    noteBox.appendChild(document.createTextNode(note));
  }

  function reset() {
    step = 0; activeBank = 'A'; flashLock = '释放 (NvM可用)'; sealState = '旧残留';
    switchedThisBoot = false; faultMode = '';
    render('初始状态', '', 'Bank A 正在 0x1000_0000 平稳运行 v1.0。请按 ①→②→③→④→⑤ 顺序体验双 Bank 烧写，或随时点击红色/橙色异常按钮体验 RWW 雷区和 Revert 后悔药！');
  }

  document.getElementById('o4-s1').addEventListener('click', function () {
    faultMode = '';
    step = 1; activeBank = 'A'; flashLock = '擦完已释放'; sealState = '擦除空槽 (0xFF)'; switchedThisBoot = false;
    render('① 擦除完成', 'ok', '先调 HSM CommitBank 确认当前 Bank A 解锁 Bank B，再持 Flash 锁按真实扇区边界擦净 57×32 KB 大扇区 + 7×8 KB 小扇区！注意紫色保护区（首部安全引导 & 末尾 8 KB 制造数据）丝毫未动！');
  });

  document.getElementById('o4-s2').addEventListener('click', function () {
    if (step < 1) {
      render('请先擦除！', 'err', '违反 Flash 第一红线：不擦不能写！直接往旧数据上覆写会破坏 64+8 位 SECDED ECC，请先点「① Commit + 擦除 Bank B」！');
      return;
    }
    faultMode = '';
    step = 2; flashLock = '持有中 (页写入)'; sealState = '刻意留空 16B (待印)';
    render('② 首页绕槽编程！', 'ok', '地址自动加 +0x0200_0000 落到 Bank B 首页！512 B 页缓冲攒满后，驱动精准绕开首 16 B 启动封印槽（保持真擦除态），分 2×8 B + 15×32 B 写完后 496 B！');
  });

  document.getElementById('o4-s3').addEventListener('click', function () {
    if (step < 2) {
      render('请先写首页！', 'err', '页编程要求地址严格单调递增，请先完成 ① 擦除 → ② 写首页绕槽！');
      return;
    }
    faultMode = '';
    step = 3; flashLock = '已释放 (准备验签)'; sealState = '仍为空槽 (等验签)';
    render('③ 全部页 + 签名落盘', 'ok', '所有 32 KB 大扇区和 8 KB 小扇区按 512 B 整页递增写完，末尾 64 B ECDSA 签名已收到。最后一页下刷完立刻释放 Flash 锁，防止后续数秒验签饿死 NvM！');
  });

  document.getElementById('o4-s4').addEventListener('click', function () {
    if (step < 3) {
      render('尚未写完镜像！', 'err', '镜像和 64 B 签名还没收齐，无法触发 HSM 验签！请先走完 ①→②→③。');
      return;
    }
    faultMode = '';
    step = 4; flashLock = '验签无锁 → 落印持锁 → 释放'; sealState = '★ HSM 已盖章封印!';
    render('④ 验签 PASS + 盖章封印', 'ok', 'HSM 在【不持 Flash 锁】状态下读 Bank B 做整包哈希与 ECDSA 验签（NvM 全程畅通）！验签 PASS 后重新上锁，往那 16 B 空白槽写入安全启动封印，最后放锁！');
  });

  document.getElementById('o4-s5').addEventListener('click', function () {
    if (step < 4) {
      render('拒绝切 Bank！', 'err', 'Bank B 还没验签落印（封印槽是空的），硬切 Bank 会导致芯片无法启动！驱动严格拦下，请先完成 ④ 验签落印！');
      return;
    }
    if (switchedThisBoot) {
      render('拦截二次翻转！', 'err', 'bankSwitchedThisBoot == TRUE！SwitchBank 是翻转开关，本次上电已切过一次，绝不允许再切第二次把刚上线的 Bank B 翻回旧 Bank A！');
      return;
    }
    faultMode = '';
    step = 5; activeBank = 'B'; switchedThisBoot = true; flashLock = '释放';
    render('⑤ 双 Bank 切换成功！', 'ok', 'SwitchBankVerify 成功 → 置 bankSwitchedThisBoot=TRUE → 延时触发硬复位！重启后硬件视图翻转：现在 0x1000_0000 运行的是崭新的 Bank B (v2.0)，Bank A (v1.0) 作为底牌保留！');
  });

  document.getElementById('o4-rww').addEventListener('click', function () {
    faultMode = 'rww';
    render('💥 触发 RWW 硬件 BusFault!', 'err', '惨案演示！CM0+ 正在擦写物理 Bank B 时，你的代码或 DMA 违规去读了 0x1200_xxxx（同一个物理 Bank B），AHB 总线当场抛出 BusFault 死机！牢记：擦写哪个 Bank，绝不能去读它！');
  });

  document.getElementById('o4-rev').addEventListener('click', function () {
    if (step < 4) {
      render('先走到落印阶段', '', '请先点 ①→②→③→④ 让镜像落印就绪，再演练「切 Bank 超时 → 自动 Revert 保命」！');
      return;
    }
    faultMode = 'revert';
    activeBank = 'A'; switchedThisBoot = false;
    render('🛟 SwitchBankRevert 吃后悔药成功！', 'ok', '演练 S4 保命流程：SwitchBank 回执超时 → 驱动读取 HSM 实时 Bank 标记，发现硬件其实已经偷偷翻成了 B（≠ 上电时的 bootBank A）→ 立刻下发 SwitchBankRevert 强制扳回 Bank A！避免下次上电落入不确定状态！');
  });

  document.getElementById('o4-reset').addEventListener('click', reset);
  reset();
})();
