/* Wave 5C：通用工程实践全卷（p01–p06）V3 显微镜剧场与逐行工程审计引擎 */
(function () {
  "use strict";

  function mountMicroscope(cfg) {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};
    const lab = document.getElementById(cfg.id);
    if (!lab) return;

    const q = id => lab.querySelector(`#${id}`);
    const scSel = q(`${cfg.p}-sc`);
    const btnAuto = q(`${cfg.p}-auto`);
    const btnNext = q(`${cfg.p}-next`);
    const btnReset = q(`${cfg.p}-reset`);
    const orb = q(`${cfg.p}-orb`), orbTxt = q(`${cfg.p}-orb-txt`);
    const cap = q(`${cfg.p}-svg-cap`), verdict = q(`${cfg.p}-verdict`);
    const mEls = cfg.metrics.map(k => q(`${cfg.p}-m-${k}`));
    let step = 0, timer = null;

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnAuto) btnAuto.textContent = cfg.playLabel || "▶ 自动慢放";
    }
    function setM(el, v, cls) {
      if (!el) return;
      const st = el.querySelector("strong");
      if (st) st.textContent = v;
      el.className = "v3-metric" + (cls ? " " + cls : "");
    }
    function render() {
      const sc = scSel ? scSel.value : Object.keys(cfg.scenarios)[0];
      const list = cfg.scenarios[sc] || cfg.scenarios[Object.keys(cfg.scenarios)[0]];
      if (step >= list.length) step = list.length - 1;
      const f = list[step];
      cfg.wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
      moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
      if (cap) cap.textContent = f.cap;
      mEls.forEach((el, idx) => {
        const val = f.m[idx] || "—";
        const cls = val.indexOf("💥") >= 0 || val.indexOf("❌") >= 0 ? "err" : (val.indexOf("✓") >= 0 ? "ok" : (val.indexOf("⚠") >= 0 ? "warn" : ""));
        setM(el, val, cls);
      });
      if (verdict) {
        verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : "");
        verdict.innerHTML = f.v;
      }
      if (f.tone === "err" && cfg.shakeId) pulseEl(q(cfg.shakeId), "v3-shake-now");
    }

    if (btnNext) btnNext.addEventListener("click", () => {
      stop();
      const list = cfg.scenarios[scSel.value];
      if (step < list.length - 1) { step++; render(); }
    });
    if (btnReset) btnReset.addEventListener("click", () => { stop(); step = 0; render(); });
    if (scSel) scSel.addEventListener("change", () => { stop(); step = 0; render(); });
    if (btnAuto) {
      btnAuto.addEventListener("click", () => {
        if (timer) { stop(); return; }
        step = 0; render();
        btnAuto.textContent = "⏸ 暂停演示";
        timer = setInterval(() => {
          const list = cfg.scenarios[scSel.value];
          if (step < list.length - 1) { step++; render(); } else stop();
        }, 1200);
      });
    }
    render();
  }

  function init() {
    const V3 = window.TVII_V3 || {};

    /* ================= p01：跨团队开发资料分工与基线治理显微镜 ================= */
    mountMicroscope({
      id: "p01-docs-microscope", p: "v3p01",
      playLabel: "▶ 自动慢放资料分工",
      wires: ["w-p1-1", "w-p1-2", "w-p1-3"],
      metrics: ["hw", "sw", "base", "audit"],
      shakeId: "b-p1-base",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "芯片+板级事实层", tone: "ok", w: [], m: ["原厂D1/D2/D3✓", "Errata 同步 ✓", "原理图+HSI ✓", "硬件真相锁定✓"], cap: "第 0 步：芯片能力由原厂手册+Errata 定调，板子真实连线由原理图与软硬件接口表（HSI）唯一定义！", v: "<strong>分工第一原则：</strong>一份资料只管一件事——硬件边界找原理图/HSI，软件规范找 AUTOSAR 与供应商手册！" },
          { x: 340, y: 86, t: "软件标准+MCAL层", tone: "ok", w: ["w-p1-1", "w-p1-2"], m: ["R22-11 SWS ✓", "供应商 MCAL ✓", "配置/生成物 ✓", "版本全绑定 ✓"], cap: "第 1 步：AUTOSAR SWS 决定接口语义，MCAL/BSW 用户手册决定具体芯片参数限制与配置工具界面的映射！", v: "<strong>✓ 不越界引用：</strong>绝不拿通用标准假想供应商参数，也绝不拿板卡私改覆盖芯片绝对极限！" },
          { x: 584, y: 86, t: "统一基线台账 ✓", tone: "ok", w: ["w-p1-1", "w-p1-2", "w-p1-3"], m: ["版本矩阵锁定✓", "单源真相 HSI✓", "变更联动评审✓", "0 口径扯皮 ✓"], cap: "✓ 第 2 步：建一张工程资料基线清单，把芯片步进、原理图版次、工具链/MCAL 版本锁死在一起，任何改板必须同步更新 HSI！", v: "<strong>🎉 高效团队秘诀：</strong>新人进组 10 分钟拿到这份基线目录，立刻知道遇到任何问题该翻哪一本书！" }
        ],
        stale_hsi: [
          { x: 340, y: 86, t: "硬件改板没更新 HSI!", tone: "err", w: ["w-p1-1", "w-p1-2"], m: ["B1 改了 CAN STB!", "💥 HSI 还是 A0 旧版!", "软件照旧表配错脚!", "💥 联调扯皮 2 天!"], cap: "💥 惨案 1：硬件 B1 样板把收发器 STB 从 P5.1 改到了 P5.2，但没更新 HSI 表格——软件照旧文档烧完死活发不出报文！", v: "<strong>💥 改板铁律：</strong>凡原理图变更必须伴随带版次与差异高亮的 HSI 表格发布，严禁微信群口头改脚！", cls: "danger" }
        ],
        mix_ver: [
          { x: 584, y: 86, t: "拿旧 MCAL 文档配新栈!", tone: "warn", w: ["w-p1-2", "w-p1-3"], m: ["⚠ 工具链 R22-11", "翻 R4.2 老教程!", "API/配置名全变!", "⚠ 越配越报错!"], cap: "⚠ 惨案 2：拿着前同事 6 年前整理的 R4.2 笔记去配 R22-11 新工具链，一堆配置项改名或废弃，白折腾整整三天！", v: "<strong>🛡 先对版本再动手：</strong>每份技术笔记首页必须写明适用芯片步进、MCAL 与 BSW 精确版本号！", cls: "warn" }
        ],
        no_owner: [
          { x: 96, y: 86, t: "信息散落微信群/私盘!", tone: "err", w: ["w-p1-1"], m: ["💥 无统一资料库!", "3 个人用 3 版原理图", "同一坑踩 4 遍!", "💥 交付不可审计!"], cap: "💥 惨案 3：Datasheet、Errata、原理图和排坑记录散落在聊天记录里，每人手里一份不同版次，评审时各执一词！", v: "<strong>🛡 单源真理仓库：</strong>所有项目受控资料统一放配置库按版次归档，聊天记录一律不得作为工程依据！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("p01-audit"), {
        good: [
          { code: "/* 资料基线卡 */ MCU=CYT2BL3CAS(RevA) | D1=Rev.*J | SCH=B1.2 | HSI=v1.2 | MCAL=v2.x", tag: "全链版本对齐", status: "ok", msg: "任何软硬件联调前 5 秒核对基线卡，瞬间消灭“我看的跟你看的不是同一版”的扯皮。" },
          { code: "/* 权威优先级 */ Silicon Errata > Device Datasheet > HSI/Schematic > Supplier UM > Notes", tag: "冲突裁决清晰", status: "ok", msg: "明确每份资料的管辖边界，硬件实测优先于个人经验口传。" },
          { code: "/* 脱敏与合规 */ 公开学习笔记仅用公开手册与假想板卡 HB-1，项目私有配置留在受控仓", tag: "合规零泄露", status: "ok", msg: "严格区分公开通用方法论与受 NDA 保护的客户/工程机密参数。" }
        ],
        bad: [
          { code: "/* 微信群里发一句“把那个 LED 脚换到旁边那个空脚了”，既不改原理图也不改 HSI */", tag: "💥 隐蔽地雷", status: "bad", msg: "两周后换人维护或量产返工时必然配错烧板！" },
          { code: "/* 把原厂 Datasheet 当成板级配置，或把芯片支持的功能直接说成“当前工程已开启” */", tag: "💥 混淆芯片能力与配置", status: "bad", msg: "芯片有双 Bank 和 HSM，绝不代表当前板卡已经配置并启用了它们！" },
          { code: "/* 直接把某供应商老版本生成代码的魔数抄进新项目，不查最新 UM 勘误 */", tag: "⚠ 盲抄遗留坑", status: "warn", msg: "老项目的临时绕行方案在新版芯片或新 MCAL 上可能反而触发新 Bug！" }
        ]
      }, "good", 0);
    }

    /* ================= p02：双核启动 6 站分层破案显微镜 ================= */
    mountMicroscope({
      id: "p02-bootdbg-microscope", p: "v3p02",
      playLabel: "▶ 自动慢放 6 站破案",
      wires: ["w-p2-1", "w-p2-2", "w-p2-3"],
      metrics: ["s12", "s34", "s56", "verdict"],
      shakeId: "b-p2-s56",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "1-2站：电源+ROM/FB", tone: "ok", w: [], m: ["VDD/VCCD/XRES✓", "ROM→FlashBoot✓", "未卡安全监听窗", "硬件基石过关✓"], cap: "第 0 步：先查 1–2 站（电源/复位 → ROM/Flash Boot）：确保硅片已完成引导并把控制权交给了 CM0+ 入口！", v: "<strong>破案永远从上游查：</strong>不要 CM0+ 都没醒呢就在 CM4 的 main() 上打断点傻等！" },
          { x: 340, y: 86, t: "3-4站：CM0+→放CM4", tone: "ok", w: ["w-p2-1", "w-p2-2"], m: ["CM0+ 到放核点✓", "VTOR+0x05FA ✓", "CM4_STATUS=1 ✓", "交接零差错 ✓"], cap: "第 1 步：再查 3–4 站（CM0+ 启动 → 放核 CM4）：用调试器读取 CM4_VECTOR_TABLE_BASE 与 CM4_STATUS 拿双核铁证！", v: "<strong>✓ 分界线一刀切：</strong>CM4_STATUS=0 找 CM0+；CM4_STATUS=1 却死机才查 CM4 自身启动汇编与时钟！" },
          { x: 584, y: 86, t: "5-6站：CM4建C→OS✓", tone: "ok", w: ["w-p2-1", "w-p2-2", "w-p2-3"], m: ["64位ECC清零 ✓", "PLL 160MHz ✓", "StartOS 调度 ✓", "10 分钟定根因✓"], cap: "✓ 第 2 步：最后查 5–6 站（CM4 建栈/ECC/搬 .data → 切钟与 StartOS）：二分法 6 站逐个打勾，任何启动故障 10 分钟必现形！", v: "<strong>🎉 专家级启动排障：</strong>手里有这 6 站路标+对应硬件寄存器，再诡异的“上电黑屏”也能一眼锁定断在哪一站！" }
        ],
        stuck_s2: [
          { x: 96, y: 86, t: "卡死在第 2 站 FlashBoot!", tone: "err", w: ["w-p2-1"], m: ["💥 TOC2/签名校验失败", "PC 停在 SFlash!", "CM0+ 0 指令执行", "直查 TOC2/镜像!"], cap: "💥 现场 1：附着 CM0+ 发现 PC 死停在 ROM/SFlash 区间且用户代码一行没跑——立刻锁定第 2 站（向量表空白/安全校验失败）！", v: "<strong>💥 绝不乱猜：</strong>直接读 <code>0x1000_0000</code>、TOC2 与 IPC 状态字，不用去翻 CM4 代码！", cls: "danger" }
        ],
        stuck_s4: [
          { x: 340, y: 86, t: "卡死在第 4 站漏放核!", tone: "err", w: ["w-p2-1", "w-p2-2"], m: ["CM0+ 正常跑 ✓", "💥 CM4_STATUS=0!", "VTOR错或漏0x05FA", "直查 CM0+ 放核!"], cap: "💥 现场 2：CM0+ 欢快跑着，CM4 却一动不动——读 CM4_STATUS 发现根本没放核成功，精准锁定第 4 站！", v: "<strong>🛡 3 秒切刀：</strong>查 <code>CPUSS->CM4_PWR_CTL</code> 与 <code>CM4_VECTOR_TABLE_BASE</code> 立破案！", cls: "danger" }
        ],
        stuck_s5: [
          { x: 584, y: 86, t: "卡死在第 5 站 CM4 Fault!", tone: "err", w: ["w-p2-1", "w-p2-2", "w-p2-3"], m: ["CM4 已醒 ✓", "💥 PC=HardFault!", "读 CFSR+BFAR!", "ECC/WS/栈溢出!"], cap: "💥 现场 3：CM4 醒了但 10 微秒内跳进 HardFault——直接读 Cortex-M4 的 CFSR/HFSR/BFAR 和异常栈帧 PC，一秒定罪！", v: "<strong>🛡 四大高频凶手：</strong>① 未建 SRAM ECC；② 漏升 Flash WS；③ VTOR 错位；④ 栈顶越界！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("p02-audit"), {
        good: [
          { code: "/* 必读诊断包 */ SRSS->RES_CAUSE + CPUSS->CM4_STATUS + CM4_VTOR + SCB->CFSR/BFAR", tag: "5 寄存器秒定段", status: "ok", msg: "不改一行代码、不靠盲猜，5 个硬件寄存器直接告诉你卡在 6 站中的哪一站。" },
          { code: "/* 二分定位 */ 先确认 CM0+ 到达放核点 → 再确认 CM4 到达 main() → 最后查 StartOS()", tag: "分段隔离极快", status: "ok", msg: "每一站都有硬证据签收，避免把 CM0+ 的锅甩给 AUTOSAR OS。" },
          { code: "/* 脱机验证 */ 拔掉调试器冷上电复测，排除调试器脚本暗中帮忙初始化的幻觉", tag: "防“插线好拔线死”", status: "ok", msg: "很多调试脚本会替你开时钟/清内存/屏蔽看门狗，脱机冷启才是最终考官！" }
        ],
        bad: [
          { code: "/* 上电不跑就直接重编译、换下载器、猜编译器 Bug，从不读 PC 和 RES_CAUSE */", tag: "💥 无头苍蝇式排障", status: "bad", msg: "瞎试一天不如用调试器 Halt 看一眼当前 PC 地址与 CFSR 寄存器！" },
          { code: "/* 插着 J-Link 跑得好好的就直接提测，从没拔掉调试器冷上电测一次 */", tag: "💥 调试脚本掩盖隐患", status: "bad", msg: "拔掉调试器后没有 .jlinkscript 兜底，装车第一秒就死给你看！" },
          { code: "/* CM4 进 HardFault 后直接复位，从不记录栈帧里的故障 PC 和 LR */", tag: "⚠ 丢掉第一案发现场", status: "warn", msg: "异常压栈里的 8 个寄存器直接指出了闯祸的那一行指令！" }
        ]
      }, "good", 0);
    }

    /* ================= p03：多镜像存储布局与双 Bank 地址对齐显微镜 ================= */
    mountMicroscope({
      id: "p03-image-microscope", p: "v3p03",
      playLabel: "▶ 自动慢放镜像对账",
      wires: ["w-p3-1", "w-p3-2", "w-p3-3"],
      metrics: ["link", "burn", "bank", "align"],
      shakeId: "b-p3-bank",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "按运行视图链接", tone: "ok", w: [], m: ["VMA=0x10xx ✓", "LMA 连续紧排 ✓", "HSM/App 分区清✓", "512B/扇区对齐✓"], cap: "第 0 步：候选镜像始终按“未来活动运行视图 `0x10xx_xxxx`”链接，预留前段 HSM/Boot 区与末段签名/Seal 槽！", v: "<strong>双 Bank 核心心法：</strong>链接按未来运行地址 `0x10xx`，烧写搬运时再统一加 `+0x0200_0000` 写入非活动 Bank！" },
          { x: 340, y: 86, t: "转 HEX/BIN/S19 核验", tone: "ok", w: ["w-p3-1", "w-p3-2"], m: ["ELF→HEX/S19 ✓", "无空洞误填 0 ✓", "校验和/签名就位", "边界 0 越界 ✓"], cap: "第 1 步：对比 `.map` 与生成的 `.hex/.s19/.bin`，确认未用间隙填 `0xFF`（擦除态）而非 `0x00`，且严格对齐物理扇区！", v: "<strong>✓ 与下方双 Bank 8 幕剧场联动：</strong>先把静态链接与镜像格式对齐，再跑动态擦写与切 Bank 才万无一失！" },
          { x: 584, y: 86, t: "写非活动 Bank + 切换✓", tone: "ok", w: ["w-p3-1", "w-p3-2", "w-p3-3"], m: ["写 0x12xx_xxxx✓", "首 16B Seal 留白", "验签写 Seal ✓", "重映射成 0x10xx✓"], cap: "✓ 第 2 步：OTA 写入非活动 Bank `0x12xx` → 验签通过后写 Seal → 切 Bank 重启，硬件无缝把新镜像映射到 `0x10xx` 开跑！", v: "<strong>🎉 存储布局 100% 闭环：</strong>一张全局存储地图管死 Boot、HSM、CM0+、CM4、WorkFlash 与双 Bank，永不踩踏！" }
        ],
        wrong_link: [
          { x: 96, y: 86, t: "按 0x12xx 链接候选包!", tone: "err", w: ["w-p3-1"], m: ["💥 VMA 写死 0x12xx!", "切 Bank 重启后", "硬件映在 0x10xx!", "💥 绝对跳转全飞!"], cap: "💥 惨案 1：以为写进非活动 Bank 就要把链接地址改成 `0x1200_0000`——切 Bank 重启后它被映射到 `0x1000_0000`，所有绝对指针全指歪！", v: "<strong>💥 铁律口诀：</strong>“链接永远看运行态 `0x10xx`，烧写才加偏移 `+0x0200_0000` 落到非活动态 `0x12xx`！”", cls: "danger" }
        ],
        sector_mix: [
          { x: 340, y: 86, t: "把末段 8KB 当 32KB 擦!", tone: "err", w: ["w-p3-1", "w-p3-2"], m: ["大区 32KB / 小区 8KB", "💥 静态按 32KB 擦除!", "💥 误擦制造数据区!", "💥 芯片校参丢失!"], cap: "💥 惨案 2：CYT2BL Code Flash 前段是 32KB 大扇区、末段是 8KB 小扇区！静态假设全是 32KB 会一刀擦穿边界误伤受保护数据！", v: "<strong>🛡 真实物理扇区表：</strong>擦除计划必须查真实芯片物理扇区表逐扇区计算，绝不允许偷懒假设等宽！", cls: "danger" }
        ],
        bin_bloat: [
          { x: 340, y: 86, t: "ELF→BIN 把空洞撑爆!", tone: "warn", w: ["w-p3-1", "w-p3-2"], m: ["⚠ 段跨 Work+Code", "objcopy 填满空洞!", "💥 产出 300MB 巨 BIN!", "刷写直接溢爆!"], cap: "⚠ 惨案 3：一个 ELF 里同时含 `0x1000` Code Flash 和 `0x1400` Work Flash，直接 `objcopy -O binary` 吐出几百 MB 空洞垃圾文件！", v: "<strong>🛡 选对镜像格式：</strong>多不连续段一律用带地址记录的 HEX/S19，或拆段打包成带段目录的三层刷写容器！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("p03-audit"), {
        good: [
          { code: "/* 双 Bank 链接与刷写 */ 链接地址 = 0x1003_0000 (运行态) | OTA 烧写地址 = addr + 0x0200_0000", tag: "运行/烧写视图分离", status: "ok", msg: "保证切换 Bank 重启后所有绝对地址、函数指针和中断向量 100% 精准命中。" },
          { code: "/* 分区留白校验 */ 前 192KB 安全/Boot 区禁止擦除；应用首页 16B Seal 槽保持 0xFF 待验签写入", tag: "护住安全根与 Seal", status: "ok", msg: "防止刷写阶段误擦引导区变砖，或提前写脏 Seal 槽导致 HSM 拒启。" },
          { code: "/* 镜像后处理 */ 构建脚本自动核查 .map 总大小、扇区对齐、CRC/签名并生成三层刷写包", tag: "自动化零手误", status: "ok", msg: "杜绝人工拼偏移、漏签或越界刷写进入产线。" }
        ],
        bad: [
          { code: "/* 把整个 ELF 用 objcopy -O binary 导出，把 Code+Work 间 60MB 空洞全填成 0x00 */", tag: "💥 巨型废包爆盘", status: "bad", msg: "既撑爆 OTA 传输带宽，又试图往非法保留地址刷写直接触发总线错！" },
          { code: "/* 静态写死“每扇区都是 32KB”，擦到 Code Flash 末段 8KB 小扇区直接越界 */", tag: "💥 误擦相邻保护区", status: "bad", msg: "必须按 CYT2BL 真实大/小扇区地址表分段擦除！" },
          { code: "/* 未对齐的尾部 7 字节直接原样写 512B Flash 页，多余字节填 0x00 而非 0xFF */", tag: "💥 破坏 ECC 与空态", status: "bad", msg: "Flash 编程页未用填充必须严格补 0xFF，不可补 0x00 污染原位！" }
        ]
      }, "good", 0);
    }

    /* ================= p04：SWD / ELF / MAP / SVD 四件套联调显微镜 ================= */
    mountMicroscope({
      id: "p04-dbg-microscope", p: "v3p04",
      playLabel: "▶ 自动慢放四件套联调",
      wires: ["w-p4-1", "w-p4-2", "w-p4-3"],
      metrics: ["elf", "map", "svd", "live"],
      shakeId: "b-p4-svd",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "ELF + BuildID 核对", tone: "ok", w: [], m: ["ELF 匹配板内镜像✓", "源码行号精确 ✓", "无错位断点 ✓", "符号 100% 对齐✓"], cap: "第 0 步：联调第一秒先核对板子里跑的固件 BuildID/Hash 与本地加载的 `.elf` 符号文件 100% 一致！", v: "<strong>防幻觉第一招：</strong>拿错版 `.elf` 调试会看到代码跳到空行、变量值全乱——先对 BuildID 省一天命！" },
          { x: 340, y: 86, t: ".map 查地址与体量", tone: "ok", w: ["w-p4-1", "w-p4-2"], m: ["查全局变量地址✓", "核栈顶/RAM 占用✓", "查 MemMap 落段✓", "0 越界踩踏 ✓"], cap: "第 1 步：拿 `.map` 文件核查每个段（`.data/.bss/.noinit/stack`）的精确起止地址，验证 MemMap 真的放进了预期区域！", v: "<strong>✓ .map 是内存体检报告：</strong>任何内存越界、DMA 进错区或代码膨胀，一眼就能在 `.map` 里抓到现行！" },
          { x: 584, y: 86, t: "SVD 透视硬件寄存器✓", tone: "ok", w: ["w-p4-1", "w-p4-2", "w-p4-3"], m: ["SVD 自动解位域✓", "直读 CAN/HSIOM✓", "避开读清副作用✓", "真相一秒现形 ✓"], cap: "✓ 第 2 步：加载原厂 `.svd` 寄存器描述文件，外设窗口直接按位域中文/英文名透视硬件真实状态，一秒戳穿配置假象！", v: "<strong>🎉 调试四件套闭环：</strong>SWD 通路 + 对版 ELF + .map 内存图 + .svd 寄存器透视 = 任何 Bug 无处遁形！" }
        ],
        wrong_elf: [
          { x: 96, y: 86, t: "ELF 与板内固件错版!", tone: "err", w: ["w-p4-1"], m: ["板内跑昨天的包", "💥 加载今天新 ELF!", "单步跳进注释行!", "💥 读出假变量值!"], cap: "💥 惨案 1：改完代码只编译没重新烧录（或烧了 CM4 没烧 CM0+），调试器加载新 ELF 对着旧固件单步，光标在注释行乱跳！", v: "<strong>🛡 铁习惯：</strong>每次 Attach 调试前先看固件版本变量/CRC，确认板内和本地符号完全同一版本！", cls: "danger" }
        ],
        svd_read_clr: [
          { x: 584, y: 86, t: "开着外设窗口读空 FIFO!", tone: "err", w: ["w-p4-1", "w-p4-2", "w-p4-3"], m: ["展开 SCB/CAN 窗口", "💥 调试器轮询 RX_FIFO!", "💥 偷吃走收到的数据!", "💥 停调试就复现!"], cap: "💥 惨案 2：在调试器里一直展开着外设寄存器窗口且开着实时刷新——调试器每次读 RX_FIFO_RD 都会把硬件数据偷弹出来！", v: "<strong>💥 海森堡观测坑：</strong>含读清/出队副作用的寄存器（RX FIFO / 读清状态位）严禁长期挂在调试器 Live Watch 里！", cls: "danger" }
        ],
        opt_var: [
          { x: 340, y: 86, t: "-O2 下看 <optimized out>!", tone: "warn", w: ["w-p4-1", "w-p4-2"], m: ["⚠ 局部变量被优化", "寄存器复用改值", "单步乱跳行!", "切汇编+看寄存器!"], cap: "⚠ 惨案 3：发布版开了 `-O2` 优化，Watch 窗口一片 `<optimized out>` 且断点乱跳——别慌，看反汇编+R0..R3 与内存窗口才是真！", v: "<strong>🛡 专家看现场法：</strong>遇到优化代码直接开 Disassembly + Registers + Memory 窗口，绝不被高级语言视图迷惑！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("p04-audit"), {
        good: [
          { code: "/* 符号对账 */ const char g_BuildTag[] = __DATE__ \" \" __TIME__; /* 联调前先读确认一致 */", tag: "杜绝错版 ELF", status: "ok", msg: "每次附着调试器一眼核对固件时间戳，永不发生对着旧代码瞎调一小时的乌龙。" },
          { code: "/* 数据观察点 */ 用硬件 Watchpoint 盯住被莫名篡改的变量地址，篡改瞬间当场抓现行！", tag: "秒抓野指针神技", status: "ok", msg: "对内存踩踏、数组越界和栈溢出而言，硬件数据断点比加 100 行 printf 快 100 倍！" },
          { code: "/* 双核联调 */ 明确当前调试会话附着的是 CM0+ DAP 还是 CM4 DAP，互不混淆", tag: "双核视角清晰", status: "ok", msg: "绝不拿着 CM4 窗口去猜为什么 CM0+ 的 SROM 没响应。" }
        ],
        bad: [
          { code: "/* 在 Live Watch 里一直展开着 UART/SPI 的 RX_FIFO_RD 寄存器 */", tag: "💥 调试器偷吃数据", status: "bad", msg: "每次 GUI 刷新就触发一次硬件出队，导致一连调试器就丢字节！" },
          { code: "/* 拿掉调试信息 (-g) 的裸 .hex 去排障，连函数名和行号都看不到 */", tag: "⚠ 排障效率暴跌", status: "warn", msg: "生产发布用 .hex/.s19，但 CI 构建必须同步归档对应的完整带符号 .elf 与 .map！" },
          { code: "/* 设了 8 个软件断点在 Code Flash 上，导致调试器反复擦写 Flash 拖慢或改坏时序 */", tag: "⚠ 超出硬件断点槽", status: "warn", msg: "Cortex-M4 FPB 硬件断点数量有限（通常 6 个），超出后在 Flash 打断点风险极高！" }
        ]
      }, "good", 0);
    }

    /* ================= p05：时钟 / 引脚 / CAN 跨层一致性对账显微镜 ================= */
    mountMicroscope({
      id: "p05-ledger-microscope", p: "v3p05",
      playLabel: "▶ 自动慢放三表对账",
      wires: ["w-p5-1", "w-p5-2", "w-p5-3"],
      metrics: ["clk", "pin", "can", "sync"],
      shakeId: "b-p5-can",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "第 1 账：时钟真值", tone: "ok", w: [], m: ["ECO=16MHz 实测✓", "HF0=160MHz ✓", "CAN_CLK=40MHz ✓", "源头无误差 ✓"], cap: "第 0 步：三账联动先锁源头时钟！拿实测 ECO 与分频器寄存器反算出精准的 CAN_CLK = 40.000 MHz！", v: "<strong>跨层对账第一原则：</strong>时钟、引脚、CAN 是串联杠杆——源头差 1 倍，后面调一百遍 CAN 寄存器都白搭！" },
          { x: 340, y: 86, t: "第 2 账：引脚四元组", tone: "ok", w: ["w-p5-1", "w-p5-2"], m: ["Pin38=P14.0 TX✓", "Pin39=P14.1 RX✓", "HSIOM+IN_EN=1✓", "STB=P5.1 Normal✓"], cap: "第 1 步：逐项核对原理图脚号 → 端口名 → HSIOM 复用值 → 数字输入缓冲 IN_EN 与收发器控制脚极性！", v: "<strong>✓ 跨文档零脱节：</strong>原理图、Datasheet、Port 配置和实读硬件寄存器 4 列完全对齐！" },
          { x: 584, y: 86, t: "第 3 账：CAN 位时序✓", tone: "ok", w: ["w-p5-1", "w-p5-2", "w-p5-3"], m: ["500k: 2.00μs ✓", "2M FD: 0.50μs✓", "SP 80%/75% ✓", "示波器一锤定音✓"], cap: "✓ 第 2 步：拿 40MHz 算出精确 TQ/TSEG1/TSEG2/SJW，并在示波器量出 1 bit = 2.00μs / 0.50μs，三账合一完美收官！", v: "<strong>🎉 杠杆排障法：</strong>把时钟、引脚、CAN 放进同一张总账单核对，95% 的“通信不通”在半小时内全部肃清！" }
        ],
        clk_drift: [
          { x: 96, y: 86, t: "Mcu 改了分频没通知 CAN!", tone: "err", w: ["w-p5-1"], m: ["Mcu 改分频 ÷4!", "💥 CAN_CLK 变 20M!", "Can 配的还是 40M!", "💥 实际 250kbps!"], cap: "💥 惨案 1：底层同事把 Mcu 里给 CAN 的分频改了一倍，但负责 CAN 栈的同事完全不知情——发出 250kbps 帧把 500kbps 总线打崩！", v: "<strong>💥 跨模块引用要挂钩：</strong>在配置工具里通过 <code>McuClockReferencePoint</code> 引用同一个时钟对象，变更自动联动！", cls: "danger" }
        ],
        stb_inv: [
          { x: 340, y: 86, t: "STB 高低有效极性搞反!", tone: "err", w: ["w-p5-1", "w-p5-2"], m: ["收发器 STB 低有效", "💥 软件拉高 3.3V!", "以为打开了收发器", "💥 实际强行休眠!"], cap: "💥 惨案 2：不同型号 CAN 收发器的 STB/EN 有效电平正好相反！照抄旧项目的拉高逻辑，把低有效 Normal 的收发器按进了休眠！", v: "<strong>🛡 极性必进总账单：</strong>每个控制引脚（STB/EN/CS/RST）必须在账单里注明“低有效还是高有效”并对照收发器 Datasheet！", cls: "danger" }
        ],
        sp_mismatch: [
          { x: 584, y: 86, t: "FD 数据段采样点太偏!", tone: "warn", w: ["w-p5-2", "w-p5-3"], m: ["⚠ 仲裁段通了 ✓", "💥 切 2M FD 就错!", "SP=60% vs 80%!", "⚠ 漏配 TDC 延迟补偿"], cap: "⚠ 惨案 3：经典 CAN 500kbps 通畅无阻，一发 CAN FD 2Mbps/5Mbps 就爆 CRC/Bit Error——因为数据段采样点偏差过大或漏配收发器延迟补偿 TDC！", v: "<strong>🛡 高速 FD 专项核对：</strong>2Mbps+ 数据段必须与整车网络规范对齐采样点（常 70–80%）并按需启用硬件 TDC！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("p05-audit"), {
        good: [
          { code: "/* 单源时钟账 */ McuClockRef_CAN = 40.000MHz -> CanController 唯一引用该时钟点", tag: "一改全联动", status: "ok", msg: "防止改了分频器却忘了重算 CAN 波特率寄存器。" },
          { code: "/* 极性账单 */ CANB_STB (Pin8=P5.1): 低电平=Normal，高电平=Standby（查收发器表）", tag: "显式标注有效电平", status: "ok", msg: "换不同厂家收发器或换板时 1 秒识别极性差异。" },
          { code: "/* 示波器终裁 */ 量 TXD 最小脉冲宽度 = 2.00μs(500k) / 0.50μs(2M)，眼图清晰无过冲", tag: "物理实证终裁", status: "ok", msg: "不争论代码写没写错，示波器波形一秒定乾坤。" }
        ],
        bad: [
          { code: "/* Mcu 模块和 Can 模块各自手填一个 40MHz 常量，互不引用 */", tag: "💥 改一处错两处", status: "bad", msg: "后期调低功耗改时钟树时，CAN 模块静默失效！" },
          { code: "/* 看不到报文就把波特率从 500k 瞎试 250k/1M，从不查 HSIOM 和收发器供电 */", tag: "💥 盲调浪费整天", status: "bad", msg: "按“供电/STB → 引脚/HSIOM → 时钟真值 → 波特率/滤波”四层顺序查 10 分钟必解！" },
          { code: "/* 5Mbps CAN FD 在长线束上关闭硬件 TDC 且不加共模电感与匹配电阻 */", tag: "⚠ 高速信号劣化", status: "warn", msg: "收发器环路延迟在 5Mbps 下接近半个 bit，必须评估 TDC 与终端匹配。" }
        ]
      }, "good", 0);
    }

    /* ================= p06：安全 / HSM 与 OTA 工程治理边界显微镜 ================= */
    mountMicroscope({
      id: "p06-secota-microscope", p: "v3p06",
      playLabel: "▶ 自动慢放安全OTA边界",
      wires: ["w-p6-1", "w-p6-2", "w-p6-3"],
      metrics: ["cap", "hsm", "ota", "verdict"],
      shakeId: "b-p6-ota",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "芯片能力 ≠ 已配置", tone: "ok", w: [], m: ["有 HSM 硬件 ✓", "有双 Bank ✓", "需独立配置激活", "先分清 4 层阶梯"], cap: "第 0 步：先破除最大误区！芯片 Datasheet 写着“支持 HSM、安全启动与双 Bank”，绝不等于刚焊上板的裸片就已经具备整车安全能力！", v: "<strong>四层能力阶梯：</strong>① 芯片硬件能力 → ② 安全固件/密钥烧录 → ③ 协议与状态机落地 → ④ 台架+实车掉电闭环验证！" },
          { x: 340, y: 86, t: "HSM 验签+不占锁✓", tone: "ok", w: ["w-p6-1", "w-p6-2"], m: ["ECDSA 验签中✓", "不持 Flash 锁 ✓", "NvM/看门狗畅通✓", "验签过写 Seal ✓"], cap: "第 1 步：CM4 刷完非活动 Bank 后交由 HSM/CM0+ 异步验签（期间释放 Flash 锁防阻塞 NvM），仅验签 PASS 才落盘安全 Seal！", v: "<strong>✓ 与下方三层流式解包+5大排障沙盘联动：</strong>把架构边界、锁边界和状态机边界全划清，OTA 才真正抗造！" },
          { x: 584, y: 86, t: "安全切换+掉电回退✓", tone: "ok", w: ["w-p6-1", "w-p6-2", "w-p6-3"], m: ["先回 $51 01 ✓", "确认发出再切Bank", "异常自动回退✓", "实板掉电过关✓"], cap: "✓ 第 2 步：`$11 01` 先回 `$51 01` 并等底层发包确认后再切 Bank 复位，且在真实台架完成任意时刻断电不死机验收！", v: "<strong>🎉 通用工程实践全卷收官：</strong>记住——主机桩测试通过 ≠ 实板已验证，所有安全与 OTA 声明必须带真实测试证据！" }
        ],
        lock_hold: [
          { x: 340, y: 86, t: "验签期间死抱 Flash 锁!", tone: "err", w: ["w-p6-1", "w-p6-2"], m: ["HSM 验签耗时 2s!", "💥 一直锁着 Flash!", "NvM/Fee 超时报错!", "💥 引发业务级联错!"], cap: "💥 惨案 1：在长达 2 秒的整包加密验签期间一直霸占 Flash 互斥锁，导致同期的 NvM/Fee 读写与看门狗监控全面超时！", v: "<strong>💥 锁粒铁律：</strong>Flash 锁只在真实擦/写扇区/页的短窗口持有，验签与等待下载期间必须释放！", cls: "danger" }
        ],
        stub_as_hw: [
          { x: 584, y: 86, t: "把主机桩测当实板已验!", tone: "err", w: ["w-p6-1", "w-p6-2", "w-p6-3"], m: ["PC 单元测试全绿", "💥 没测真实 RWW/ECC!", "💥 没测真实掉电!", "装车首刷就变砖!"], cap: "💥 惨案 2：PC 主机桩测试 100% PASS 就直接宣告 OTA 就绪——一上真实芯片撞上同 Bank 误读 BusFault、SBC 看门狗和掉电半页！", v: "<strong>🛡 证据诚信底线：</strong>严格区分“主机桩验证”与“实板/台架掉电验证”，绝不混淆两者结论！", cls: "danger" }
        ],
        reset_early: [
          { x: 584, y: 86, t: "发 $51 前就抢先复位!", tone: "err", w: ["w-p6-1", "w-p6-2", "w-p6-3"], m: ["收到 $11 01", "💥 立刻执行复位!", "诊断仪收不到 $51!", "💥 判刷写失败回滚!"], cap: "💥 惨案 3：没接管 `$11 01` 的发送确认钩子，或回复 `$51 01` 还没推上 CAN 总线就执行切 Bank 复位——刷写工具超时判 FAIL！", v: "<strong>🛡 经典时序守则：</strong>先发 `$51 01` → 等 `DCM_CONFIRMED_OK` → 启动激活计划切 Bank → 延时复位！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("p06-audit"), {
        good: [
          { code: "/* 边界声明 */ 硬件支持 HSM/双Bank -> 需独立完成：安全固件烧录 + 密钥注入 + 实板掉电验收", tag: "不夸大就绪度", status: "ok", msg: "把芯片潜力和当前工程已落地的真实安全等级彻底区分开。" },
          { code: "/* 激活时序 */ Verify==PASS -> 立即回 $51 01 -> 等发送确认(CONFIRMED_OK) -> 切 Bank + 延时复位", tag: "零抢跑无超时", status: "ok", msg: "彻底规避 Dcm 自带 ECUReset 抢跑与诊断仪收不到肯定响应的量产坑。" },
          { code: "/* 锁与排空 */ 验签不持 Flash 锁；取消/超时进 DRAINING 等 CFls 与 HSM 彻底空闲再清态", tag: "无野回调污染", status: "ok", msg: "杜绝上次中止的迟到异步回调误伤下一次全新 OTA 会话。" }
        ],
        bad: [
          { code: "/* “芯片手册说有 HSM 和双 Bank，所以我们项目天生支持安全无感 OTA” */", tag: "💥 混淆纸面能力与工程落地", status: "bad", msg: "没有密钥生命周期管理、安全启动配置、签名链路和异常回退测试，硬件能力等于零！" },
          { code: "/* 把主机桩模拟 1 MiB 刷写通过直接写成“实板台架 OTA 验证完成” */", tag: "💥 伪造实板证据红线", status: "bad", msg: "主机桩测不到真实的 SROM 耗时、RWW 冲突、SBC 喂狗窗和随机断电！" },
          { code: "/* 未确认验签 PASS 且未限制单次上电切换次数就允许反复翻转 Bank */", tag: "💥 切回旧包或半成品", status: "bad", msg: "切 Bank 是翻转操作，必须校验本会话已写 Seal 且本次上电未切过！" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
