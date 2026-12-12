(() => {
  const lab = document.getElementById('interrupt-lab');
  if (!lab) return;
  const get = id => document.getElementById('irq-' + id);
  const stages = ['event-node', 'source-node', 'pending-node', 'isr-node', 'return-node'];
  let step = 0;
  function show(message) {
    get('status').textContent = message;
    get('status').dataset.step = String(step);
    stages.forEach((id, i) => get(id).classList.toggle('active', step === i + 1));
  }
  get('next').addEventListener('click', () => {
    if (step === 0) { step = 1; show('事件发生：假想外设状态已置位，尚未检查源使能。'); }
    else if (step === 1) {
      if (!get('source').checked) return show('源使能关闭：事件状态已发生，但教学模型中的请求不向下游传递。');
      step = 2; show('源使能有效：准备检查到目标核的路由。');
    } else if (step === 2) {
      if (!get('route').checked) return show('路由无效：请求没有到达所选核的 CPU IRQ。');
      step = 3; show('路由有效：教学模型中请求已到达，进入待处理阶段；能否执行还要检查屏蔽条件。');
    } else if (step === 3) {
      if (!get('nvic').checked) return show('NVIC 未使能：模型停在待处理阶段，先允许该 CPU IRQ。');
      if (!get('mask').checked) return show('处理受到屏蔽：请求等待，解除屏蔽后再推进。');
      if (!get('vector').checked) return show('向量入口未匹配：不能认为已进入目标 ISR；检查目标核和向量表。');
      step = 4; show('CPU 进入 ISR：识别外设原因，再按该外设规则确认请求。');
    } else if (step === 4) {
      if (!get('ack').checked) { step = 3; return show('ISR 返回但假想电平请求仍有效：再次待处理；这不是所有事件的通用行为。'); }
      step = 5; show('源已确认：本次假想请求结束，ISR 返回原执行流。'); get('next').disabled = true;
    }
  });
  get('reset').addEventListener('click', () => { step = 0; get('next').disabled = false; show('等待：按“下一步”产生一次假想事件。'); });
})();
