(() => {
  if (!document.getElementById('boot-lab')) return;
  const get = id => document.getElementById('boot-' + id);
  let step = 0;
  function show(message) {
    get('status').textContent = message;
    get('status').dataset.step = String(step);
    for (let n = 1; n <= 7; n++) get('node-' + n).classList.toggle('active', n === step);
  }
  function reset() {
    step = 0;
    get('next').disabled = false;
    show('等待：先选单核或双核，再按“下一步”。');
  }
  get('mode').addEventListener('change', reset);
  get('reset').addEventListener('click', reset);
  get('next').addEventListener('click', () => {
    if (step === 0) {
      if (!get('power').checked) return show('供电与复位条件未满足：模型不能开始；真实硬件应按资料和授权方式核查。');
      step = 1; show('供电与复位条件：本模型假设满足，并进入系统启动。');
    } else if (step === 1) {
      step = 2; show('CM0+ ROM Boot：教学模型进入原厂启动阶段；不模拟保护及认证细节。');
    } else if (step === 2) {
      step = 3; show('CM0+ Flash Boot：模型继续到原厂启动流程；具体条件以芯片资料为准。');
    } else if (step === 3) {
      step = 4; show('CM0+ 复位入口：进入软件启动，并不等于应用或 OS 已就绪。');
    } else if (step === 4) {
      step = 5; show('CM0+ 软件准备：模型假设必要的运行环境已完成；是否使用 CM4 取决于系统设计。');
    } else if (step === 5) {
      if (get('mode').value === 'single') {
        step = 6; get('next').disabled = true; return show('单核假想方案：CM0+ 继续运行，模型不要求释放 CM4。');
      }
      if (!get('vector').checked) return show('CM4 向量、镜像或访问条件未确认：教学模型不进行释放。');
      step = 6; show('CM4 释放：模型假设已满足向量、镜像和访问条件；释放不证明用户程序已运行。');
    } else if (step === 6) {
      step = 7; get('next').disabled = true;
      show('CM4 复位入口：假想模型到达 CM4 启动代码；尚不能证明 C 初始化、OS 或外设工作。');
    }
  });
})();
