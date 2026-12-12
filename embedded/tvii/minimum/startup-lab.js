(() => {
  const lab = document.getElementById('startup-lab');
  if (!lab) return;
  const get = id => document.getElementById('startup-' + id);
  let step = 0;
  function show(message) {
    get('status').textContent = message;
    get('status').dataset.step = String(step);
    for (let n = 1; n <= 6; n++) get('node-' + n).classList.toggle('active', n === step);
  }
  get('next').addEventListener('click', () => {
    if (step === 0) {
      if (!get('runtime').checked) return show('C 运行环境未就绪：检查栈、数据初始化和可执行代码。');
      step = 1; show('C 运行环境已准备：进入假想 EcuM 初始化。');
    } else if (step === 1) {
      if (!get('config').checked) return show('配置尚未选择或一致性检查失败：此模型不继续启动。');
      step = 2; show('PreOS：假想配置已检查，完成启动 OS 所需的初始化。');
    } else if (step === 2) {
      step = 3; show('OS 已启动：等待正确应用模式中的自启动任务。');
    } else if (step === 3) {
      if (!get('autostart').checked) return show('自启动任务未触发：检查任务和应用模式映射。');
      step = 4; show('自启动任务运行：转入假想的 OS 后初始化。');
    } else if (step === 4) {
      step = 5; show('PostOS 初始化已完成：等待周期计数器与触发链。');
    } else if (step === 5) {
      if (!get('tick').checked) return show('计数器未推进：本模型的周期事件不会触发任务。');
      step = 6; show('周期任务执行：模型计数器推进，假想周期触发链激活任务。'); get('next').disabled = true;
    }
  });
  get('reset').addEventListener('click', () => { step = 0; get('next').disabled = false; show('等待：按“下一步”开始演示。'); });
})();
