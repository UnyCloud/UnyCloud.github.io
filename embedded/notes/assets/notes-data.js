/* 嵌入式经验库 · 数据源
 * 字段：id / core(A|M|X) / chip / title / symptom / cause / check / fix / see / tags
 * see 为站内延伸阅读，路径相对 embedded/notes/index.html
 */
window.NOTES = [
  {
    id: 'a01',
    core: 'A',
    chip: ['imx6ull'],
    title: '上电后串口一个字都没有',
    symptom: '接上 USB-TTL，115200 8N1，上电后终端全静默，连乱码都没有，板子也不重启。',
    cause: 'BootROM 根本没跑到输出阶段。三种可能：启动介质没选对（拨码位或 eFuse 启动项）、SD 卡第一分区不是 FAT 或镜像没写进去、调试串口引脚被别的功能占了。',
    check: '先量 UART TX 空闲电平应为 3.3V；核对拨码位与 eFuse 启动顺序；把卡插回电脑确认第一分区是 FAT32 且里面有 zImage 与 dtb；示波器看 TX 上电瞬间有没有跳变。',
    fix: '按「拨码 → 卡内容 → 引脚复用」顺序排除，别一上来就怀疑内核。拨码切到 SD 启动、重新 dd 镜像、确认 dts 里 uart1 的 pinctrl 没被改。',
    see: [
      { t: '启动链：BootROM → SPL → U-Boot', u: '../imx6ull/docs/course-th08.html' },
      { t: '互动台：启动链路逐级点亮', u: '../imx6ull/docs/viz-boot.html' }
    ],
    tags: ['启动', 'BootROM', '串口', '拨码']
  },
  {
    id: 'a04',
    core: 'A',
    chip: ['imx6ull'],
    title: '停在 Starting kernel ... 再也不动',
    symptom: 'U-Boot 打印 Starting kernel ... 之后没有任何输出，板子也不重启，像卡死。',
    cause: '内核已经跳过去了，但没跑到能打印的地方。常见是加载地址与内核解压地址冲突、dtb 与 zImage 不是同一份源码编的、或者 earlycon 没配导致早期日志全丢。',
    check: '在 U-Boot 里确认 bootm 前 zImage 与 dtb 的加载地址不重叠；bootargs 加 earlycon=ec_imx6q,0x02020000,115200 看能不能出第一行；核对 console= 与 dts 里的 stdout-path。',
    fix: '先开 earlycon 看到第一条日志，再谈后面。dtb 必须与 zImage 同源；地址冲突就换加载地址，别硬试。',
    see: [
      { t: '内核怎么起来：head.S → start_kernel → init', u: '../imx6ull/docs/course-th09.html' }
    ],
    tags: ['启动', '内核', 'dtb', 'earlycon']
  },
  {
    id: 'a06',
    core: 'A',
    chip: ['imx6ull'],
    title: '驱动加载了，probe 一次都没进',
    symptom: 'insmod 返回 0，dmesg 里没有任何报错，/dev 下也没有对应节点，像什么都没发生。',
    cause: '匹配没成功。compatible 与驱动里的 of_device_id 差一个字符、节点被写成了 status = "disabled"、或依赖的 clock/regulator 驱动没编进内核，probe 一直返回 -EPROBE_DEFER。',
    check: 'ls /sys/bus/platform/devices/ 看设备节点在不在；cat /sys/kernel/debug/devices_deferred 看是否在等依赖；cat /proc/device-tree/<节点>/compatible 与驱动表逐字符对照。',
    fix: '先做字符串逐字符比对，再看 deferred 列表。依赖的驱动要么编进内核，要么在 insmod 之前先加载。',
    see: [
      { t: 'platform 总线模型：probe、匹配、资源与设备树', u: '../imx6ull/docs/d09-01.html' }
    ],
    tags: ['probe', '设备树', 'compatible', 'deferred']
  },
  {
    id: 'a08',
    core: 'A',
    chip: ['imx6ull'],
    title: '中断注册成功，但计数一直是 0',
    symptom: 'request_irq 返回 0，/proc/interrupts 里那一行存在，但右侧计数不动，数据永远收不到。',
    cause: '两级里漏了一级。一是引脚没切到 ALT 功能还在 GPIO 模式；二是触发边沿与硬件电平相反；三是外设自己的中断使能位没开，只开了 GIC 这一层。',
    check: '读 IOMUXC 的 pad 复用寄存器确认 ALT 号；cat /proc/interrupts 看计数；读外设状态寄存器确认中断标志有没有置起来。',
    fix: '保证「外设使能位 → GIC → request_irq」三段都通。边沿不确定时先用双边沿试通，通了再收紧类型。',
    see: [
      { t: '中断的上半部与下半部', u: '../imx6ull/docs/course-48.html' },
      { t: '互动台：中断优先级与抢占', u: '../imx6ull/docs/viz-nvic.html' }
    ],
    tags: ['中断', 'GPIO', '复用', 'GIC']
  },
  {
    id: 'a12',
    core: 'A',
    chip: ['imx6ull'],
    title: '交叉编译的程序，拷到板子上跑不了',
    symptom: '宿主机跑得好好的，拷到板子上执行报 No such file or directory，或者 Illegal instruction。',
    cause: '「文件不存在」通常不是文件不存在，而是 ELF 解释器路径缺失（/lib/ld-linux-armhf.so.3 之类）。Illegal instruction 多半是 ABI 不匹配：硬浮点跑在软浮点系统上，或者用了 ARMv7 指令而核只到 ARMv5。',
    check: 'file 看架构；readelf -l 看 INTERP 段；readelf -A 看 Tag_ABI_VFP_args；到板子上 ls 一下那个 ld-*.so 到底在不在。',
    fix: '用与板子 rootfs 同一套工具链与 sysroot。临时验证可以先静态链接；长期靠 Buildroot 统一工具链，别手工混。',
    see: [
      { t: '交叉编译与工程构建', u: '../imx6ull/docs/course-ch07.html' },
      { t: '静态库与动态链接：PLT / GOT / PIC', u: '../imx6ull/docs/d02-02.html' }
    ],
    tags: ['交叉编译', 'ABI', '动态链接', '工具链']
  },
  {
    id: 'm01',
    core: 'M',
    chip: ['tvii'],
    title: '上电直接进 HardFault，main 都没到',
    symptom: '复位后停在 HardFault_Handler 的 while(1)，断点打不到 main，也看不到任何 printf。',
    cause: '向量表位置不对。链接脚本把 .isr_vector 放在 0x0，但芯片实际从 Flash 或别的地址启动，VTOR 没跟着改；也可能是 BOOT 配置选了错的启动区。',
    check: '看 .map 里 .isr_vector 的实际地址与芯片启动地址是否一致；读 SCB->VTOR；核对 BOOT 引脚或选项字节。',
    fix: '让链接脚本起始地址与启动区一致；在 SystemInit 里显式写 SCB->VTOR，不要指望默认值。',
    see: [
      { t: '上电、复位和启动链', u: '../tvii/minimum/s01.html' }
    ],
    tags: ['HardFault', '向量表', 'VTOR', '链接脚本']
  },
  {
    id: 'm02',
    core: 'M',
    chip: ['tvii'],
    title: '进了 HardFault，但不知道从哪来',
    symptom: '停在 HardFault_Handler 里，调用栈是空的，看不出是哪一行触发的。',
    cause: '异常压栈帧在 MSP 或 PSP 上，普通栈回溯读不到；而且没读 CFSR/HFSR，分不清是总线错误、用法错误还是内存管理错误。',
    check: '取压栈帧第 7 个字（PC）用 addr2line 反查；读 CFSR(0xE000ED28)、HFSR(0xE000ED2C)、MMFAR/BFAR 定位类型与出错地址。',
    fix: '在 HardFault_Handler 里用汇编写现场打印：先看 EXC_RETURN 判断用的哪个栈，再依次打出 R0-R3/R12/LR/PC/xPSR 与 CFSR。一次写好，以后每次都能用。',
    see: [
      { t: '中断与异常全链路', u: '../tvii/minimum/s04.html' }
    ],
    tags: ['HardFault', 'CFSR', '栈帧', '现场']
  },
  {
    id: 'm06',
    core: 'M',
    chip: ['tvii'],
    title: '中断配好了，就是不进',
    symptom: '外设初始化完成，NVIC 也 EnableIRQ 了，中断服务函数里的断点从来没命中过。',
    cause: '三层里漏了一层：外设自己的中断使能位、NVIC 的 ISER、全局中断 PRIMASK。另外优先级分组配错时，抢占优先级为 0 的中断可能被更高的永久压住。',
    check: '读 NVIC->ISER 对应位；读外设中断使能寄存器；读 PRIMASK/FAULTMASK；最后看外设状态寄存器里的中断标志有没有置起来。',
    fix: '按「外设标志 → 外设使能 → NVIC 使能 → 全局开中断」四级顺序逐级用寄存器验证，不要靠改代码试。',
    see: [
      { t: '中断与异常', u: '../tvii/chip/c07.html' }
    ],
    tags: ['NVIC', '中断', '优先级', 'PRIMASK']
  },
  {
    id: 'm07',
    core: 'M',
    chip: ['tvii'],
    title: '在中断里调 RTOS API，系统就卡死',
    symptom: '中断触发一次后任务不再调度，或者直接停在 assert 里，串口打印出 port.c 某一行。',
    cause: '中断上下文里用了非 FromISR 版本（内部会尝试阻塞）；或者该中断的优先级数值小于 configMAX_SYSCALL_INTERRUPT_PRIORITY，落在内核管不着的高优先级区。',
    check: '看 assert 报的文件与行号；把所有 ISR 里调用的 API 列出来，逐个确认有没有 *FromISR 后缀；核对 NVIC 里该中断的优先级数值。',
    fix: 'ISR 里只用 *FromISR；把优先级数值调到 ≥ configMAX_SYSCALL_INTERRUPT_PRIORITY；确实有重活，用任务通知或队列甩给任务做。',
    see: [
      { t: 'OS、中断与临界区', u: '../tvii/autosar/a09.html' }
    ],
    tags: ['RTOS', '中断', 'FromISR', '优先级']
  },
  {
    id: 'm16',
    core: 'M',
    chip: ['tvii'],
    title: '调试器连不上，或连上就跑飞',
    symptom: 'J-Link 或 OpenOCD 报 cannot connect to target；偶尔能连上，一 resume 就掉线。',
    cause: 'SWD 两根线被应用复用成 GPIO；芯片进了低功耗把调试口关了；开了读保护；或者调试器抢在电源稳定前就去连。',
    check: '量 SWDIO/SWCLK 空闲电平与上拉；把 SWD 速率降到 1MHz 试；用 connect under reset；查选项字节里的读保护位。',
    fix: '固件里保留 SWD 引脚不做复用；低功耗前不要关调试时钟；调试时用 connect under reset + 复位后立刻 halt。',
    see: [
      { t: '调试接口、符号与 SVD', u: '../tvii/practice/p04.html' },
      { t: '复位到 CM0+ 运行', u: '../tvii/bringup/b01.html' }
    ],
    tags: ['SWD', 'J-Link', '调试', '低功耗', '读保护']
  },
  {
    id: 'x01',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: 'A 核发给 M 核的消息，M 核收不到',
    symptom: '共享内存里数据写好了，Mailbox 也触发了，M 核读出来全是 0 或者上一轮的旧值。',
    cause: 'cache 没维护。A 核写的是自己的 cache，没 clean 到 DDR；M 核读之前也没 invalidate，读到的是它自己的旧 cache 行。',
    check: '临时关掉 D-cache 复测，如果通了就是一致性问题；检查共享区起始地址与长度是否按 cache line（通常 32 或 64 字节）对齐。',
    fix: '发送侧 clean，接收侧 invalidate；更稳的是把共享区映射成 non-cacheable，或直接放在硬件一致的 SRAM 区。',
    see: [
      { t: '双核与核间通信', u: '../tvii/chip/c02.html' }
    ],
    tags: ['双核', '共享内存', 'cache', 'Mailbox']
  },
  {
    id: 'x02',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: '异构启动，两个核谁先谁后说不清',
    symptom: '有时 M 核先跑起来去访问还没初始化的 DDR，有时 A 核等 M 核的握手信号永远等不到。',
    cause: '启动契约没定义：M 核镜像由谁加载、DDR 由谁初始化、握手标志放哪块内存，全靠默认行为，换个版本就变。',
    check: '看复位向量与启动配置里两个核的启动顺序；确认 M 核镜像所在的地址是否要等 DDR 初始化后才可访问。',
    fix: '写死一份启动契约：A 核初始化 DDR 并写 magic → 释放 M 核 → M 核校验 magic 后初始化外设 → 置 ready 标志。两边都按契约实现，别依赖巧合。',
    see: [
      { t: 'CM4 启动和两个核协作', u: '../tvii/bringup/b02.html' },
      { t: '双核启动分析方法', u: '../tvii/practice/p02.html' }
    ],
    tags: ['双核', '启动', '握手', 'DDR']
  },
  {
    id: 'a02',
    core: 'A',
    chip: ['imx6ull'],
    title: 'U-Boot 有输出，但全是乱码',
    symptom: '串口能收到字节，屏幕上是一片乱码，偶尔夹几个能认出来的字母。',
    cause: '波特率对不上：终端设的和板子实际的不一致，或 U-Boot 里 CONFIG_BAUDRATE 与串口时钟算出来的分频不匹配。也可能引脚复用到了别的 ALT 功能。',
    check: '换 9600、38400 各试一次；示波器量一位宽度（115200 下约 8.68µs）；核对 dts 里该 uart 的时钟源。',
    fix: '时钟源与分频必须自己算一遍，别直接抄别人板子的值。U-Boot 早期串口在时钟初始化之前就用了，那一段乱码是正常的，看后面稳定输出即可。',
    see: [
      { t: 'U-Boot 与烧写', u: '../imx6ull/docs/course-ch09.html' }
    ],
    tags: ['U-Boot', '串口', '波特率']
  },
  {
    id: 'a03',
    core: 'A',
    chip: ['imx6ull'],
    title: '卡在 DDR 初始化，反复重启',
    symptom: 'SPL 打印几行后停住，或者板子周期性重启，串口最后一行总在 DDR 相关。',
    cause: 'DDR 参数用的是模板。颗粒型号、位宽、时序（tRCD/tRP/CL）、VREF 与焊在板上的颗粒不符，自检过不去。',
    check: '对照颗粒手册与 board 目录下的 DDR 配置脚本；用芯片厂商的 DDR 校准工具单独跑一遍。',
    fix: '用校准工具生成参数，别手改。一次只调一组时序，改完必须跑长时间压力测试；DDR 不稳会表现成随机死机，很容易误判成软件问题。',
    see: [
      { t: '最小系统必需外设（上）：DDR、中断、定时器', u: '../imx6ull/docs/course-th12.html' }
    ],
    tags: ['DDR', '启动', 'SPL']
  },
  {
    id: 'a05',
    core: 'A',
    chip: ['imx6ull'],
    title: '内核起了，rootfs 挂不上',
    symptom: '内核打印 VFS: Cannot open root device 之后 panic，停在 Kernel panic - not syncing。',
    cause: '三种：root= 的分区号写错（枚举顺序变了）、文件系统类型没编进内核、或者 init= 指向的路径根本不存在。',
    check: 'cat /proc/partitions 看实际分区名；核对 .config 里 CONFIG_EXT4_FS 是否 =y；把分区挂到别的机器上确认有 /sbin/init。',
    fix: '先用 root=/dev/ram0 加一个最小 initrd 验证内核本身没问题，再回头查分区与文件系统，别在 panic 现场瞎猜。',
    see: [
      { t: '根文件系统', u: '../imx6ull/docs/course-41.html' }
    ],
    tags: ['rootfs', '启动', 'panic']
  },
  {
    id: 'a07',
    core: 'A',
    chip: ['imx6ull'],
    title: '改了设备树，启动后没生效',
    symptom: 'dts 改完重新编译，行为一点没变，/proc/device-tree 里读出来还是旧值。',
    cause: '编出来的 dtb 根本没进启动分区；或者 U-Boot 加载的是另一个同名 dtb；用了 overlay 但没 apply。',
    check: '比对 dtb 的时间戳与 md5；hexdump /proc/device-tree/<节点>/<属性>；确认 bootargs 里没有指定别的 fdt。',
    fix: '固化一条命令链：make dtbs → cp 到启动分区 → sync → 重启，中间不留手工步骤。改一次验一次，别攒着一起改。',
    see: [
      { t: '内核裁剪与设备树', u: '../imx6ull/docs/course-ch10.html' }
    ],
    tags: ['设备树', 'dtb', '启动']
  },
  {
    id: 'a09',
    core: 'A',
    chip: ['imx6ull'],
    title: 'DMA 传完，缓冲区是旧数据',
    symptom: 'DMA 完成中断来了，读缓冲区还是上一轮内容，或者前半段新的、后半段旧的。',
    cause: 'cache 一致性没处理：发送前没 clean，接收后没 invalidate；或者已经用了 dma_alloc_coherent 又手工 flush 一遍。',
    check: '临时关 cache 复测，通了就是一致性问题；检查 map/unmap 是否成对；看缓冲区是否跨 cache line。',
    fix: '按方向处理：TO_DEVICE 用 clean，FROM_DEVICE 用 invalidate；描述符本身也要放在一致性内存里。',
    see: [
      { t: 'DMA 与 Cache 一致性：谁负责 flush，谁负责 invalidate', u: '../imx6ull/docs/d09-05.html' }
    ],
    tags: ['DMA', 'cache', '一致性']
  },
  {
    id: 'a10',
    core: 'A',
    chip: ['imx6ull'],
    title: '内核 oops 只有一堆地址',
    symptom: '打印 Unable to handle kernel paging request，后面全是十六进制，看不出是哪一行代码。',
    cause: '内核没带调试信息，或者手上没有与这次运行完全对应的 vmlinux。',
    check: '取报错里的 PC 值：addr2line -e vmlinux -f -i 0x...；确认 vmlinux 与板子上跑的是同一次编译产物。',
    fix: '每次发布都归档 vmlinux 与 System.map，按版本号命名。strip 过的 Image 反查不到行号，出事后补不回来。',
    see: [
      { t: 'oops 现场还原：寄存器、栈回溯、反汇编定位到行', u: '../imx6ull/docs/d11-01.html' }
    ],
    tags: ['oops', '调试', '符号']
  },
  {
    id: 'a11',
    core: 'A',
    chip: ['imx6ull'],
    title: '.ko 加载报 invalid module format',
    symptom: 'insmod 直接失败，dmesg 里说 version magic 不匹配。',
    cause: '模块与内核不是同一份配置编的。内核版本号、CONFIG_MODVERSIONS、编译器版本，任一不同都可能被拒。',
    check: 'modinfo xxx.ko 看 vermagic，与 uname -r 逐段比对；必要时 modprobe --dump-modversions。',
    fix: '模块必须用目标内核的 build 目录编：make -C /lib/modules/$(uname -r)/build M=$PWD。别拿主机头文件凑。',
    see: [
      { t: '驱动开发入门', u: '../imx6ull/docs/course-ch12.html' }
    ],
    tags: ['模块', 'vermagic', '内核']
  },
  {
    id: 'a13',
    core: 'A',
    chip: ['imx6ull'],
    title: 'eMMC / SD 卡识别不到',
    symptom: 'dmesg 里 mmc0: error -110 whilst initialising SD card，或者连扫描日志都没有。',
    cause: '时钟频率超过板子能承受的、引脚驱动能力不足、卡座供电或 CD 检测脚接错。',
    check: '看完整 mmc 日志确定卡在哪一步；把 max-frequency 降到 400kHz 试；示波器量 CLK/CMD/DAT。',
    fix: '先低速识别成功，再逐步提频；4 位/8 位模式最后再开。高速模式对走线和等长有要求，不是改个参数就能上。',
    see: [
      { t: '块设备与 eMMC：gendisk、请求队列与分区', u: '../imx6ull/docs/d09-04.html' }
    ],
    tags: ['eMMC', 'SD', '存储']
  },
  {
    id: 'a14',
    core: 'A',
    chip: ['imx6ull'],
    title: '跑几个小时越来越慢',
    symptom: '刚启动很流畅，几小时后响应明显变慢，重启就恢复。',
    cause: '内存碎片或 slab 增长、缓存压力、温度升高触发降频、某个驱动缓慢泄漏，这四类最常见。',
    check: 'free -m、slabtop、/proc/meminfo 里的 SReclaimable；cat /sys/class/thermal/thermal_zone*/temp；perf top 看热点。',
    fix: '先分清是内存还是 CPU：内存看 slab 与碎片，CPU 看频率与中断分布。别一上来就调内核参数，先把现象量化。',
    see: [
      { t: 'ftrace / perf / eBPF：内核里的可观测四件套', u: '../imx6ull/docs/d11-03.html' }
    ],
    tags: ['性能', '内存', '降频']
  },
  {
    id: 'a15',
    core: 'A',
    chip: ['imx6ull'],
    title: '用户态 mmap 寄存器就段错误',
    symptom: 'mmap /dev/mem 返回 MAP_FAILED，或者映射成功但一读就 SIGSEGV。',
    cause: '偏移没按页对齐（必须是 4096 的倍数）、映射长度没向上取整、或者 CONFIG_STRICT_DEVMEM 禁止访问这段物理地址。',
    check: '先看 errno；cat /proc/iomem 确认地址落在哪个区间；查内核配置里的 STRICT_DEVMEM / IO_STRICT_DEVMEM。',
    fix: 'mmap 的 offset 传「物理地址 / 页大小」，访问时用返回值加页内偏移。别把物理地址直接当指针用。',
    see: [
      { t: '文件 IO 与 mmap：从 read 到直接映射寄存器', u: '../imx6ull/docs/d10-01.html' }
    ],
    tags: ['mmap', '用户态', '寄存器']
  },
  {
    id: 'a16',
    core: 'A',
    chip: ['imx6ull'],
    title: '串口能看到日志，但登录不上',
    symptom: '内核日志一直在打，按回车没有 login: 提示，像终端没接管。',
    cause: 'getty 没起来（inittab 缺 respawn 行，或 systemd 没启 serial-getty@）、rootfs 里没有 login 程序、或 /etc/securetty 不允许该终端。',
    check: 'ps 里有没有 getty；ls /sbin/getty；检查 inittab 或 systemctl status serial-getty@ttySTM0。',
    fix: '先手工跑一次 /sbin/getty -L ttySTM0 115200 vt100，能出登录提示就说明是配置问题，再回去修 inittab。',
    see: [
      { t: '根文件系统构建', u: '../imx6ull/docs/course-ch11.html' }
    ],
    tags: ['getty', '串口', 'rootfs']
  },
  {
    id: 'm03',
    core: 'M',
    chip: ['tvii'],
    title: '程序不进 main，也没有任何输出',
    symptom: '下载后全速运行，串口没有任何打印，断点也停不下来。',
    cause: '启动文件里 Stack_Size 太小，一进 C 就压栈溢出；或者 SystemInit 卡在等 PLL 锁定；Reset_Handler 被改坏也会这样。',
    check: '从 Reset_Handler 单步走；看 .map 里栈顶地址是否落在 RAM 范围内；读 PLL 状态位看有没有锁定。',
    fix: '先把栈临时调到 2KB 以上排除掉；SystemInit 里的等待循环加超时，别死等——晶振不起振时死等就是永久卡住。',
    see: [
      { t: '最小系统边界与依赖图', u: '../tvii/minimum/s00.html' }
    ],
    tags: ['启动', '栈', 'PLL']
  },
  {
    id: 'm04',
    core: 'M',
    chip: ['tvii'],
    title: '时钟频率不对，波特率和延时全偏',
    symptom: '串口整体偏码、延时函数不准、定时器周期总差一截，但程序逻辑没错。',
    cause: 'PLL 倍频分频算错；外部晶振没起振而用了内部 RC；或者主频提上去了但 Flash 等待周期没跟着改。',
    check: '把时钟输出到 CLK_OUT 用示波器量；读回 PLL 配置寄存器；看晶振起振波形与负载电容。',
    fix: '按「晶振 → PLL → 分频 → 外设门控」四级逐级量，每级都对上再进行下一级。只看最终频率会掩盖中间错。',
    see: [
      { t: '时钟树全链路', u: '../tvii/minimum/s02.html' }
    ],
    tags: ['时钟', 'PLL', '晶振']
  },
  {
    id: 'm05',
    core: 'M',
    chip: ['tvii'],
    title: '外设初始化成功，引脚上没信号',
    symptom: '寄存器写进去了，函数返回成功，示波器量引脚一点波形都没有。',
    cause: '外设时钟没使能（门控默认是关的）、引脚没切到外设功能、或者 HSIOM 的直连/复用选择挡了一层。',
    check: '读 RCC/SCU 的使能位；读 PORT 的复用寄存器；示波器直接量引脚，别只看代码。',
    fix: '顺序固定为「开时钟 → 配引脚 → 配外设 → 使能输出」，每步都读回寄存器确认，不要一口气写完再查。',
    see: [
      { t: 'GPIO 和 HSIOM', u: '../tvii/chip/c06.html' }
    ],
    tags: ['GPIO', '外设', '时钟门控']
  },
  {
    id: 'm08',
    core: 'M',
    chip: ['tvii'],
    title: '任务死活不切换',
    symptom: '只有第一个任务在跑，其它任务永远轮不到，SysTick 计数也不走。',
    cause: '调度器没真正启动、SysTick 中断被屏蔽或优先级配错、或者所有任务同优先级又没有阻塞点。',
    check: '看 osKernelStart 是否返回了（正常不该返回）；读 SysTick 的 COUNTFLAG；打印各任务状态。',
    fix: '先确认 SysTick 中断在进，再确认调度器启动。同优先级任务必须靠时间片或阻塞点让出，否则就是一直跑第一个。',
    see: [
      { t: '最小 AUTOSAR 初始化与调度', u: '../tvii/minimum/s05.html' }
    ],
    tags: ['RTOS', '调度', 'SysTick']
  },
  {
    id: 'm09',
    core: 'M',
    chip: ['tvii'],
    title: '偶发跑飞，复位后又能跑',
    symptom: '运行几分钟到几小时随机 HardFault，复位就正常，复现极不稳定。',
    cause: '栈溢出踩到相邻变量、中断嵌套过深、或者 DMA 越界写了别人的内存。',
    check: '栈填充 0xCD 后跑一段时间看高水位；打开 MPU 栈保护；核对 DMA 缓冲区长度与目标地址范围。',
    fix: '栈按最坏嵌套层数算，不按平均值。中断里不做浮点运算和大数组，这两件事最容易把栈吃穿。',
    see: [
      { t: '芯片 Memory Map、链接布局和 AUTOSAR MemMap', u: '../tvii/minimum/s03.html' }
    ],
    tags: ['栈溢出', 'HardFault', 'MPU']
  },
  {
    id: 'm10',
    core: 'M',
    chip: ['tvii'],
    title: '高优先级任务偶发超时',
    symptom: '平时准时，偶尔整体延后几十毫秒，抓不到规律。',
    cause: '优先级反转：低优先级任务持有互斥量被中优先级抢占；或者某段临界区关中断太久。',
    check: '记录高优先级任务的响应时间分布；用翻转 GPIO 的方式量临界区实际时长。',
    fix: '互斥量开优先级继承；把长临界区拆开；ISR 只做搬运，处理放到任务里。',
    see: [
      { t: 'OS、中断与临界区', u: '../tvii/autosar/a09.html' }
    ],
    tags: ['优先级反转', '互斥量', '实时性']
  },
  {
    id: 'm11',
    core: 'M',
    chip: ['tvii'],
    title: 'Flash 编程失败或写坏',
    symptom: '擦除返回成功但读回校验不过；或者整片写完后程序跑飞。',
    cause: '擦除粒度按字而不是按扇区；编程过程中被中断打断；双 Bank 切换没做地址重映射。',
    check: '写完立即读回比对；看 Flash 控制器状态寄存器的错误位；确认编程函数是否在 RAM 里执行。',
    fix: '编程函数放 RAM 执行、编程期间关中断、地址按扇区对齐。升级路径必须带校验与回滚，否则一次写坏就变砖。',
    see: [
      { t: 'Flash 编程和 OTA 基础', u: '../tvii/chip/c16.html' }
    ],
    tags: ['Flash', 'OTA', '校验']
  },
  {
    id: 'm12',
    core: 'M',
    chip: ['tvii'],
    title: '看门狗莫名复位',
    symptom: '运行一阵就复位，读复位原因寄存器显示是 WDG 触发。',
    cause: '喂狗周期贴着超时边界；调试时没冻结看门狗；低功耗醒来后计数器没按预期重置。',
    check: '读复位原因寄存器确认来源；量实际喂狗间隔；查调试配置里的 WDG 冻结位。',
    fix: '喂狗放在最外层主循环，不要放在某个任务里——那个任务一卡就复位。周期取超时的一半以内。',
    see: [
      { t: '看门狗与故障', u: '../tvii/chip/c15.html' }
    ],
    tags: ['看门狗', '复位', '调试']
  },
  {
    id: 'm13',
    core: 'M',
    chip: ['tvii'],
    title: '低功耗进去就醒不来',
    symptom: '调 sleep 之后系统不动了，调试器也连不上，只能断电重启。',
    cause: '唤醒源没使能；进入前把唤醒外设的时钟关了；或者用了 WFI 但该中断被屏蔽。',
    check: '查唤醒源配置与 pending 位；确认进入前关了哪些时钟；WFI 与 WFE 分别试一次。',
    fix: '顺序固定：配唤醒源 → 清 pending → 关不用外设 → 进低功耗。唤醒后先恢复时钟，再恢复外设，顺序反了会二次挂死。',
    see: [
      { t: '电源和低功耗', u: '../tvii/chip/c14.html' }
    ],
    tags: ['低功耗', '唤醒', 'WFI']
  },
  {
    id: 'm14',
    core: 'M',
    chip: ['tvii'],
    title: 'CAN 偶发错误帧',
    symptom: '总线上偶发 error frame，错误计数上涨，负载高时更频繁。',
    cause: '位时序采样点不对、终端电阻缺失或阻值不对、支线太长导致反射。',
    check: '示波器量位宽与采样点位置；量总线两端并联电阻应接近 60Ω；看收发器的错误计数器。',
    fix: '采样点调到 75–80%，终端电阻只放两端，支线控制在 0.3m 内。波特率越高，这几条越不能省。',
    see: [
      { t: 'CAN FD', u: '../tvii/chip/c08.html' },
      { t: '配置 CAN 并完成收发', u: '../tvii/bringup/b06.html' }
    ],
    tags: ['CAN', '位时序', '终端电阻']
  },
  {
    id: 'm15',
    core: 'M',
    chip: ['tvii'],
    title: 'SPI 读回全 0 或全 FF',
    symptom: '读 ID 寄存器永远是 0x00 或 0xFF，写配置也没反应。',
    cause: 'CPOL/CPHA 组合与从设备不符；片选在传输中间被拉高；时钟超过从设备上限。',
    check: '逻辑分析仪抓 CS/CLK/MOSI/MISO 四线；把时钟降到 1MHz 试；换另外三种模式各试一次。',
    fix: '先低速、模式 0 打通，再逐步提频。片选尽量用硬件控制，GPIO 手动拉容易在字节之间漏高。',
    see: [
      { t: 'SCB：UART / SPI / I²C', u: '../tvii/chip/c09.html' },
      { t: 'SPI、串行外设与片选', u: '../tvii/autosar/a10.html' }
    ],
    tags: ['SPI', 'CPOL', '片选']
  },
  {
    id: 'x03',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: '两个核的时间越跑差越多',
    symptom: '同一事件在两边的日志里差几百毫秒到几秒，运行越久差得越多。',
    cause: '两个核各用各的时基（A 核 clocksource 与 M 核 SysTick），晶振精度不同，又没有同步机制。',
    check: '同一时刻两边各打一次时间戳，隔一小时再打一次，看漂移的方向与速率。',
    fix: '定一个主时基（通常 A 核），M 核定期校准；或者两边都读同一个 RTC 计数器，别各自累计。',
    see: [
      { t: 'RTC、Smart I/O、eFuse 与其他资源', u: '../tvii/chip/c18.html' }
    ],
    tags: ['双核', '时基', 'RTC']
  },
  {
    id: 'x04',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: '日志割裂，拼不出先后顺序',
    symptom: '出问题时 A 核 dmesg、M 核串口各说各的，时间戳对不上，还原不了现场。',
    cause: '两套日志走不同通道、时间戳不同源；串口还可能被两边抢着用。',
    check: '确认两边是否共用同一个串口；看两边时间戳的格式与时基是否一致。',
    fix: '统一时间戳来源与格式；串口只给一边用，另一边走 RTT 或共享内存环形缓冲，事后合并成一条时间线。',
    see: [
      { t: '调试接口、符号与 SVD', u: '../tvii/practice/p04.html' }
    ],
    tags: ['日志', '双核', '时间戳']
  },
  {
    id: 'x05',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: '升级完，两个核版本对不上',
    symptom: 'A 核升到新版本、M 核还是旧的，协议字段变了，通信直接失效。',
    cause: '两套固件分开打包、分开升级，没有版本绑定，也没有兼容性检查。',
    check: '两边各读一次版本号与协议版本；看升级包里到底带了几个镜像。',
    fix: '一个升级包带两个镜像，写入后校验版本；握手时先交换版本号，不兼容就拒绝启动业务，别带病运行。',
    see: [
      { t: '分区与双 Bank OTA：A/B 切换、回滚与校验', u: '../imx6ull/docs/d12-02.html' },
      { t: '安全/HSM 与 OTA 的常见边界', u: '../tvii/practice/p06.html' }
    ],
    tags: ['OTA', '版本', '双核']
  },
  {
    id: 'x06',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: '量产烧录效率低，产能上不去',
    symptom: '小批量还能忍，上百台时每台都要插调试器，一天做不了几台。',
    cause: '没有工装与批量方案：A 核还在逐台 dd 卡，M 核逐台 SWD 烧。',
    check: '统计单台耗时分布，看瓶颈在烧写、校验还是人工插拔。',
    fix: 'A 核做量产卡或网络烧写，M 核走 UART 引导或一拖多工装；烧完自动校验并记录序列号，便于追溯。',
    see: [
      { t: '存储和镜像基础', u: '../tvii/practice/p03.html' }
    ],
    tags: ['量产', '烧录', '工装']
  },
  {
    id: 'x07',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: '低功耗协同失效，睡不下去',
    symptom: 'A 核进 suspend 后 M 核还在跑，整机电流降不下来；或者唤醒后 M 核状态丢了。',
    cause: '两个核的电源模式没有协同：谁负责进、谁负责叫醒、外设归谁管，都没定。',
    check: '量各级睡眠下的整机电流；确认每个唤醒源挂在哪个核上。',
    fix: '定一份电源状态机：A 核主控，M 核收到进入命令后先保存状态再进低功耗；唤醒后由 A 核统一恢复外设。',
    see: [
      { t: '电源模式、唤醒和看门狗', u: '../tvii/autosar/a14.html' }
    ],
    tags: ['低功耗', '双核', '电源']
  },
  {
    id: 'x08',
    core: 'X',
    chip: ['imx6ull', 'tvii'],
    title: '开了安全启动，板子起不来',
    symptom: '启用安全启动后只打印到某一级就停住，没有任何错误码。',
    cause: '签名链断在某一段：镜像没签名、密钥哈希没烧进 eFuse、或者签名用的密钥与烧录的不一致。',
    check: '看停在哪一级（BootROM / HAB / U-Boot 验证）；读 eFuse 里的密钥哈希；用工具单独对镜像验签。',
    fix: '先不烧 eFuse，用 HAB 的日志验证签名全链路通过，再烧一次性熔丝。熔丝烧错不可逆，这一步必须慢。',
    see: [
      { t: 'HAB 安全启动：签名、验签、失败现象', u: '../imx6ull/docs/d12-03.html' },
      { t: '安全/HSM 与 OTA 的常见边界', u: '../tvii/practice/p06.html' }
    ],
    tags: ['安全启动', 'HAB', '签名']
  }
];

/* 交叉引用：按「查圈」组织，凑成一条能把问题定位完的路径 */
(function () {
  var REL = {
    a01: ['a02', 'a03'],
    a02: ['a01', 'a03'],
    a03: ['a01', 'a04'],
    a04: ['a07', 'a05'],
    a05: ['a16', 'a07'],
    a06: ['a07', 'a08'],
    a07: ['a04', 'a06'],
    a08: ['m06', 'm07'],
    a09: ['x01', 'a14'],
    a10: ['a11', 'a14'],
    a11: ['a12', 'a10'],
    a12: ['a11'],
    a13: ['a15'],
    a14: ['a10', 'a09'],
    a15: ['a09', 'a13'],
    a16: ['a05'],
    m01: ['m02', 'm03'],
    m02: ['m01', 'm09'],
    m03: ['m01', 'm04'],
    m04: ['m03', 'm05'],
    m05: ['m04', 'm06'],
    m06: ['m07', 'a08'],
    m07: ['m06', 'm10'],
    m08: ['m10', 'm07'],
    m09: ['m02', 'm10'],
    m10: ['m07', 'm08'],
    m11: ['x05', 'm12'],
    m12: ['m09', 'm11'],
    m13: ['x07', 'm12'],
    m14: ['m15', 'm05'],
    m15: ['m14', 'm05'],
    m16: ['m01', 'm02'],
    x01: ['a09', 'x02'],
    x02: ['x01', 'x07'],
    x03: ['x04'],
    x04: ['x03'],
    x05: ['m11', 'x08'],
    x06: ['x05'],
    x07: ['m13', 'x02'],
    x08: ['x05']
  };
  window.NOTES.forEach(function (n) { if (REL[n.id]) n.rel = REL[n.id]; });
})();