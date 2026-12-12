(() => {
  "use strict";
  const lab = document.getElementById("p06-lab");
  if (!lab) return;

  const LEVELS = ["C1 器件能力", "C2 固件与软件功能", "C3 已配置", "C4 已验证"];
  const CLAIMS = {
    dualbank: {
      title: "“支持双 bank OTA”",
      what: "双 bank 升级能力",
      items: [
        ["手册列出双 bank 与读写同时进行，条件与页码已记录", "映射选择只改变读视图这一点已读懂", "适用的型号字段与封装列已核对"],
        ["有写入新镜像的软件，接口与版本已知", "有切换启动映射并确认的软件", "有失败后回退的软件，或明确声明没有"],
        ["配置选用了双 bank 模式", "映像布局与每半容量一致，链接映射已核对", "配置、生成物、映像是同一次构建"],
        ["做过各断点掉电后的恢复测试", "做过切换失败后回到旧版本的测试", "记录写明版本与条件，并包含负向用例"]
      ]
    },
    secureboot: {
      title: "“支持安全启动”",
      what: "安全启动",
      items: [
        ["手册描述了安全阶段的认证机制与耗时", "生命周期与保护状态的对应关系已读懂", "已知最大器件安全状态下外部接口被禁用这一事实"],
        ["启动固件版本与认证流程已确认", "映像认证数据的要求已知，由受控流程提供", "认证失败时的行为已知"],
        ["这块板子的生命周期阶段已确认（只读确认，不涉及迁移）", "映像带有符合要求的认证数据，且前后一致", "生产与返修流程在该状态下能工作已确认"],
        ["被篡改的应用被拒绝启动，并有记录", "正常应用能启动，启动时间满足预算", "记录写明版本、板子状态和条件"]
      ]
    },
    hsm: {
      title: "“经 HSM 校验”",
      what: "经 HSM 的校验服务",
      items: [
        ["订货码的硬件选项含 HSM", "加密引擎只能由 CM0+ 访问、其他核经 IPC 请求这一点已读懂", "适用料号的算法族已核对"],
        ["HSM 固件版本已知，并有发布说明", "服务清单包含所需算法", "应用侧驱动与服务栈版本已知"],
        ["应用侧作业、通道、密钥引用已配置", "配置、生成物、映像一致", "已确认配置里是引用（编号）而不是密钥材料"],
        ["正向作业通过", "负向作业（错误输入）失败且被记录", "异步完成通知的上下文已在实际目标上确认"]
      ]
    },
    signed: {
      title: "“镜像已签名”",
      what: "镜像签名与验证",
      items: [
        ["加密引擎支持所需算法（手册）", "校验和、哈希、签名的区别已明确"],
        ["签名与验证的软件和流程已确认", "验证用公钥或摘要的保护方式已知"],
        ["映像里带有签名数据", "签名数据与映像内容对应同一版本"],
        ["正确镜像通过", "被改动的镜像被拒绝", "旧版本镜像被拒绝（若有防回退要求）"]
      ]
    },
    rollback: {
      title: "“有回滚”",
      what: "回滚",
      items: [
        ["双 bank 在物理上保留旧版本（手册）", "回滚与防回退的关系已读懂"],
        ["有确认机制与尝试计数的软件", "有回退条件的软件实现", "防回退策略对回滚的例外已定义"],
        ["回退阈值与条件已配置", "旧版本在新版本确认前保持可用的布局已核对"],
        ["新版本故障注入下回到旧版本", "回滚后不被防回退规则拒绝", "掉电发生在切换前后均可恢复"]
      ]
    },
    msgauth: {
      title: "“报文已认证”",
      what: "报文认证",
      items: [
        ["硬件支持所需的 MAC 运算（手册）", "加密引擎访问边界（CM0+ 与 IPC）已读懂"],
        ["通信认证模块与驱动版本已知", "密钥使用的服务路径（Csm、CryIf、驱动）已确认"],
        ["作业、密钥引用、PDU 已配置且一致", "认证相关的时间与回调配置已核对"],
        ["被篡改的报文被丢弃并记录", "正确报文的延迟满足时间预算", "记录写明版本与条件"]
      ]
    }
  };

  const sel = document.getElementById("p06-claim");
  const ver = document.getElementById("p06-ver");
  const host = document.getElementById("p06-items");
  const out = document.getElementById("p06-out");
  let boxes = [];

  for (const key of Object.keys(CLAIMS)) {
    const o = document.createElement("option");
    o.value = key;
    o.textContent = CLAIMS[key].title;
    sel.appendChild(o);
  }
  sel.value = Object.keys(CLAIMS)[0];

  function render() {
    while (host.firstChild) host.removeChild(host.firstChild);
    boxes = [];
    const claim = CLAIMS[sel.value];
    claim.items.forEach((list, li) => {
      const fs = document.createElement("fieldset");
      fs.className = "lab-row";
      const lg = document.createElement("legend");
      lg.textContent = LEVELS[li];
      fs.appendChild(lg);
      boxes[li] = [];
      list.forEach((text, ii) => {
        const id = "p06-i-" + li + "-" + ii;
        const wrap = document.createElement("span");
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.id = id;
        const lb = document.createElement("label");
        lb.htmlFor = id;
        lb.textContent = " " + text;
        wrap.append(cb, lb);
        fs.appendChild(wrap);
        boxes[li].push(cb);
      });
      host.appendChild(fs);
    });
    out.textContent = "已切换到 " + claim.title + "。勾选已有的证据，然后点“判定”。";
  }

  function phrase(level, what, v) {
    const tail = v ? "（" + v + "）" : "";
    switch (level) {
      case 0: return "目前没有任何一级的证据能支持“" + what + "”这句话；只能写“待调查”。";
      case 1: return "手册" + tail + "列出该型号在所列条件下具备" + what + "相关的能力；这不说明所用固件提供了它，也不说明本系统使用了它。";
      case 2: return "所用固件与软件" + tail + "提供" + what + "相关的功能；这不说明本构建已启用，也不说明运行时确实这样工作。";
      case 3: return "本构建" + tail + "的配置选用并写入了" + what + "相关功能，且配置、生成物、映像一致；尚无运行验证，不能写“已验证”。";
      default: return "在" + (v || "〔版本与条件〕") + " 下，对所列用例观察到" + what + "的预期结果；结论只适用于这些版本与条件，其他版本、其他条件未验证。";
    }
  }

  function run() {
    const claim = CLAIMS[sel.value];
    const v = ver.value.trim();
    let reached = 0;
    const lines = [];
    let blocked = false;
    boxes.forEach((row, li) => {
      const done = row.filter(c => c.checked).length;
      const full = done === row.length;
      lines.push(LEVELS[li] + "：" + done + " / " + row.length + (full ? "（满足）" : "（未满足）"));
      if (!blocked && full) reached = li + 1; else blocked = true;
    });
    const result = [];
    result.push("最多能说到：" + (reached === 0 ? "尚未到达 C1" : LEVELS[reached - 1]) + "。");
    result.push("建议措辞：" + phrase(reached, claim.what, v));
    if (reached < 4) {
      const next = claim.items[reached];
      const miss = next.filter((t, i) => !boxes[reached][i].checked);
      result.push("下一级（" + LEVELS[reached] + "）还缺：");
      miss.forEach(t => result.push("  · " + t));
    } else {
      result.push("四级都满足。仍须保留版本与条件；固件或软件版本变化后，C2 到 C4 要重新判断。");
    }
    // 逐级累积提示：高级已勾但低级未满足
    boxes.forEach((row, li) => {
      if (li >= reached + 1 && row.some(c => c.checked)) {
        result.push("提示：" + LEVELS[li] + " 有勾选，但更低的级别没有全部满足，逐级累积规则下这些勾选暂不计入。");
      }
    });
    out.textContent = result.concat(["", "—— 各级勾选情况 ——"], lines).join("\n");
  }

  sel.addEventListener("change", render);
  document.getElementById("p06-run").addEventListener("click", run);
  document.getElementById("p06-reset").addEventListener("click", () => {
    boxes.forEach(row => row.forEach(c => { c.checked = false; }));
    out.textContent = "已清空勾选。";
  });
  render();
})();
