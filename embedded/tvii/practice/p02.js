(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  if (!$("p02-run")) return;

  // 选项：[值, 显示文本]
  const OPT = {
    "p02-cm0": [["na", "未读取"], ["rom", "PC 在 ROM/原厂区域不动"], ["fault", "PC 在用户区但处于硬故障"], ["ok", "PC 在用户区，正常运行"]],
    "p02-boot": [["na", "未读取"], ["busy", "显示停在加载器/空转"], ["other", "其他/正常"]],
    "p02-pwr": [["na", "未读取"], ["reset", "RESET（1）"], ["enabled", "ENABLED（3）"], ["other", "OFF 或 RETAINED"]],
    "p02-vtb": [["na", "未读取"], ["placeholder", "占位值 0xFFFF_0000"], ["set", "已设置（与符号表一致）"], ["mismatch", "已设置（与符号表不一致）"]],
    "p02-cm4": [["na", "未读取"], ["rom", "在 ROM 或故障处理"], ["entry", "在用户复位入口附近或之后，C 环境前后"], ["app", "在用户 C 代码/OS 中运行"]],
    "p02-hs": [["na", "未读取"], ["none", "无握手"], ["stale", "有握手但启动代次旧"], ["fresh", "有握手且代次为本次"]]
  };
  const S = {};
  Object.keys(OPT).forEach((id) => {
    const el = $(id); S[id] = el;
    OPT[id].forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; el.appendChild(o); });
  });
  const out = $("p02-out");

  function judge() {
    const v = (id) => S[id].value;
    const dbg = $("p02-dbg").checked;
    let station = "", stop = "", can = "", cannot = "", next = "", level = "推断";

    if (v("p02-cm0") === "rom" || v("p02-boot") === "busy") {
      station = "③ Flash 引导（也可能是②）"; stop = "D（或 C）";
      can = "CM0+ 尚未进入用户代码；应用区可能为空或格式不匹配。";
      cannot = "不能对 CM4 或用户软件下任何结论——它们还没有运行。";
      next = "只读：读应用起始地址头两个字，看是否为全 1；核对镜像是否位于应用起始地址（见 s01 停点 D）。";
    } else if (v("p02-cm0") === "fault") {
      station = "④⑤ CM0+ 向量表/用户启动"; stop = "F";
      can = "CM0+ 进入了用户区但在到达释放步骤前出了故障。";
      cannot = "不能说明 CM4 的任何情况；CM4 此时多半仍在复位。";
      next = "读 SP、故障状态；对照映射文件查栈、数据拷贝区、ECC 初始化（s03）；静态核对 CM0+ 向量表头两个字。";
    } else if (v("p02-cm0") === "na") {
      station = "①②（信息不足）"; stop = "A/B/C";
      can = "还没有关于 CM0+ 的证据，无法判断。";
      cannot = "不能从 CM4 现象倒推原因。";
      next = "先补证据：电源与复位波形、复位原因、CM0+ 的 PC 位置。找到“最后一个有证据通过的站”再往下查。"; level = "未证实";
    } else {
      // CM0+ 正常运行
      if (v("p02-pwr") === "reset" || v("p02-vtb") === "placeholder") {
        station = "⑥ CM4 释放"; stop = "G";
        can = "CM0+ 正常运行，但 CM4 仍在复位或基址从未被设置：释放步骤没有发生。";
        cannot = "不能说明 CM4 的表或软件有问题——它还没读过表。";
        next = "静态：在 CM0+ 源码里找释放代码，看是否被条件宏排除、是否在当前变体里编译；动态：确认 CM0+ 是否执行到该函数。";
        level = (v("p02-pwr") === "reset" && v("p02-vtb") === "placeholder") ? "已证实（电源模式字段与基址读数互相印证）" : "推断（只有一个读数，另一个寄存器待读）";
      } else if (v("p02-pwr") === "other") {
        station = "⑥ CM4 释放（模式异常）"; stop = "G";
        can = "电源模式不是 ENABLED。RETAINED 只在 CM4 已处于 DeepSleep 时才生效。";
        cannot = "不能把“CM4 不运行”归因于 CM4 软件。";
        next = "查释放写入的值与前提；只读 STATUS 的 PWR_DONE 位；不要尝试修改。";
      } else if (v("p02-pwr") === "enabled") {
        if (v("p02-cm4") === "rom" || v("p02-vtb") === "mismatch") {
          station = "⑦ CM4 向量表与入口"; stop = "H";
          can = "CM4 已被释放，但读到的表不对：基址写错、低位被丢弃（对齐）、内容与符号不配套之一。";
          cannot = "不能说明 C 环境或 OS 的问题——CM4 还没走到那里。";
          next = "静态：映射文件里 CM4 向量表段起始低 10 位是否为 0；动态：基址寄存器读数 vs 符号地址；读该处头两个字（栈顶在 SRAM、复位入口为奇数）。";
          level = "推断（对齐与读数核对后可升为已证实）";
        } else if (v("p02-cm4") === "entry") {
          station = "⑧ CM4 C 环境"; stop = "I";
          can = "CM4 取到了表并进入入口，之后停在 C 环境前后。";
          cannot = "不能说明 OS 配置有问题；也不能说明“应用就绪”。";
          next = "查 CM4 栈区（SP 是否在 CM4 SRAM 内）、数据拷贝源、清零区是否与共享区冲突；读栈指针与 .bss 边界。";
        } else if (v("p02-cm4") === "app") {
          if (v("p02-hs") === "fresh") {
            station = "八站全部通过"; stop = "—";
            can = "CM4 的 C 代码在运行，且握手属于本次启动。启动链本身没有问题。";
            cannot = "不能说明业务功能正常。";
            next = "转入应用层问题：驱动与服务是否就绪、OS 启动与同步（多核 OS 无同步超时）。"; level = "已证实";
          } else if (v("p02-hs") === "stale") {
            station = "⑧ 应用就绪（握手可疑）"; stop = "—";
            can = "握手变量存在，但启动代次不是本次：很可能是热复位后的旧值残留。";
            cannot = "不能把它当作“本次 O 里程碑已通过”。";
            next = "确认 CM0+ 是否在每次启动更新代次；确认共享区谁负责清零；区分复位类型对 SRAM 保持的影响（s03）。";
          } else {
            station = "⑧ 应用就绪"; stop = "—";
            can = "CM4 的代码在运行，但握手没有出现。";
            cannot = "不能说“CM4 没起来”——更准确的说法是“应用握手没完成”。";
            next = "查 OS 启动（多核时各核是否都到 StartOS）、驱动依赖与应用就绪条件。";
          }
        } else {
          station = "⑥⑦（信息不足）"; stop = "G/H";
          can = "CM4 已被释放，但缺少 CM4 的 PC 或基址读数。";
          cannot = "不能判断 CM4 读到的表是否有效。";
          next = "只读补证据：基址寄存器读数、CM4 的 PC、基址处头两个字。"; level = "未证实";
        }
      } else {
        station = "⑥（信息不足）"; stop = "G";
        can = "CM0+ 正常，但缺少 CM4 电源模式与基址读数。";
        cannot = "不能判断释放是否发生。";
        next = "只读：CPUSS_CM4_PWR_CTL、CPUSS_CM4_STATUS、CPUSS_CM4_VECTOR_TABLE_BASE。"; level = "未证实";
      }
    }
    let t = "对应启动站：" + station + "\n对应 s01 停点：" + stop + "\n能下的结论：" + can + "\n不能下的结论：" + cannot + "\n下一步（只读）：" + next + "\n结论强度：" + level;
    if (dbg) t += "\n观察条件提醒：调试器已连接。调试器可能让 Flash 引导进入监听窗口、暂停核或改变看门狗行为，这条证据要单独记账，并尽量用不依赖调试器的证据交叉确认。";
    out.textContent = t;
    out.className = "lab-out " + (level.indexOf("已证实") === 0 ? "ok" : level.indexOf("未证实") === 0 ? "bad" : "");
  }
  $("p02-run").addEventListener("click", judge);
  Object.keys(S).forEach((id) => S[id].addEventListener("change", judge));
  $("p02-dbg").addEventListener("change", judge);
  judge();
})();
