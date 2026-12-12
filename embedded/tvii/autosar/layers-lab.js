(() => {
  if (!document.getElementById('layer-lab')) return;
  const get = id => document.getElementById('layer-' + id);
  const paths = {
    gpio: [
      ['应用', '应用发出假想输出请求，未直接指定寄存器。'],
      ['RTE', 'RTE 将请求连接到配置好的软件接口。'],
      ['I/O 抽象', 'I/O 抽象层把逻辑输出与具体硬件访问联系起来；是否采用此路径取决于配置。'],
      ['Dio / MCAL', 'Dio 驱动操作已配置的通道；引脚方向和复用通常由 Port 等负责。'],
      ['引脚 / 电路', '芯片引脚和外部电路产生物理效果；这不是实板测量。']
    ],
    can: [
      ['应用', '应用产生假想发送请求；网络参数和信号均未指定。'],
      ['RTE', 'RTE 连接应用与已配置的通信接口。'],
      ['通信服务', '通信服务对假想信号和 PDU 进行配置与路由，实际链依系统而异。'],
      ['CanIf', 'CanIf 提供控制器无关的通信接口，转接到对应驱动。'],
      ['Can / MCAL', 'Can 驱动管理芯片 CAN 控制器；实际硬件和软件实例要核对。'],
      ['控制器 / 物理层', '控制器与外部收发器及总线协作；收发器并非芯片控制器本身。']
    ]
  };
  let step = 0;
  function render() {
    const path = paths[get('mode').value];
    for (let n = 0; n < 6; n++) {
      const node = get('node-' + n);
      node.hidden = n >= path.length;
      node.textContent = n < path.length ? path[n][0] : '';
      node.classList.toggle('active', n === step);
    }
    get('status').textContent = path[step][1];
    get('status').dataset.step = String(step);
    get('prev').disabled = step === 0;
    get('next').disabled = step === path.length - 1;
  }
  get('mode').addEventListener('change', () => { step = 0; render(); });
  get('next').addEventListener('click', () => { if (step < paths[get('mode').value].length - 1) { step++; render(); } });
  get('prev').addEventListener('click', () => { if (step > 0) { step--; render(); } });
  render();
})();
