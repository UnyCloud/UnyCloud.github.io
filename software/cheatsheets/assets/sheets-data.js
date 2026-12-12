/* 速查库 · 数据源
 * 结构：sheet -> groups -> rows
 * row: { c: 命令/条目, d: 干什么, n: 备注（可空） }
 */
window.SHEETS = [
  {
    id: 'gdb',
    name: 'GDB',
    desc: '命令行调试，本机与交叉调试通用',
    groups: [
      {
        g: '启动与连接',
        rows: [
          { c: 'gdb ./app', d: '加载可执行文件', n: '编译时带 -g，否则没有行号' },
          { c: 'gdb -p 1234', d: '附加到运行中的进程', n: '需要 ptrace 权限；容器里加 --cap-add=SYS_PTRACE' },
          { c: 'target remote :3333', d: '连 OpenOCD / J-Link 的 GDB Server', n: '连之前先 monitor reset halt' },
          { c: 'monitor reset halt', d: '复位并停住目标', n: '连不上时先来这一下' },
          { c: 'file vmlinux', d: '加载内核符号', n: '内核调试必备，配合 set sysroot' },
          { c: 'set sysroot /opt/sysroot', d: '指定目标库路径', n: '交叉调试找不到 .so 时用' }
        ]
      },
      {
        g: '断点',
        rows: [
          { c: 'b file.c:42', d: '行断点', n: '开了优化行号会飘，用 info line 核对' },
          { c: 'b func', d: '函数断点', n: '被内联的函数打不上，改用 file:line' },
          { c: 'tbreak func', d: '一次性断点', n: '命中一次后自动删除' },
          { c: 'rbreak ^foo_', d: '正则批量下断点', n: '排查一族函数很方便' },
          { c: 'condition 1 x == 5', d: '条件断点', n: '比在代码里临时加 if 干净' },
          { c: 'ignore 1 100', d: '跳过前 100 次命中', n: '循环里只想看第 N 次' },
          { c: 'watch v', d: '变量被写时停下', n: '硬件 watchpoint 数量有限，通常 2–4 个' },
          { c: 'catch syscall write', d: '在系统调用处停', n: '查谁在写文件或发网络包' }
        ]
      },
      {
        g: '执行与现场',
        rows: [
          { c: 'bt full', d: '带局部变量的调用栈', n: '优化后变量可能显示 optimized out' },
          { c: 'frame 2', d: '切到第 2 层栈帧', n: '配合 info locals / info args' },
          { c: 'finish', d: '跑到当前函数返回', n: '顺便能看到返回值' },
          { c: 'until 42', d: '跑到当前帧第 42 行', n: '快速跳过整个循环' },
          { c: 'info registers', d: '看寄存器', n: '汇编级排查的第一步' },
          { c: 'x/16xb 0x40000000', d: '按字节看内存', n: '查 DMA 缓冲、寄存器都靠它' },
          { c: 'thread apply all bt', d: '打印所有线程的栈', n: '死锁现场第一手材料' },
          { c: 'set scheduler-locking on', d: '调试时只让当前线程跑', n: '多线程竞态复现用' }
        ]
      }
    ]
  },
  {
    id: 'cmake',
    name: 'CMake',
    desc: '从最小工程到交叉编译工具链',
    groups: [
      {
        g: '最小工程',
        rows: [
          { c: 'cmake_minimum_required(VERSION 3.20)', d: '声明最低版本', n: '写在第一行' },
          { c: 'project(demo C CXX)', d: '工程名与启用语言', n: '不写语言会默认 C 和 CXX' },
          { c: 'add_executable(app main.c)', d: '定义可执行目标', n: '源文件列表别用变量拼，容易漏依赖' },
          { c: 'add_library(mylib STATIC a.c b.c)', d: '静态库', n: '换成 SHARED 就是动态库' }
        ]
      },
      {
        g: '目标属性',
        rows: [
          { c: 'target_include_directories(app PRIVATE include)', d: '头文件搜索路径', n: 'PRIVATE 不传给依赖方，PUBLIC 会传' },
          { c: 'target_link_libraries(app PRIVATE mylib)', d: '链接库', n: '顺序由 CMake 处理，不用手工排' },
          { c: 'target_compile_definitions(app PRIVATE DEBUG=1)', d: '加宏定义', n: '等价于 -DDEBUG=1' },
          { c: 'target_compile_options(app PRIVATE -Wall -Wextra)', d: '加编译选项', n: '别用全局 add_compile_options 污染所有目标' },
          { c: 'find_package(Threads REQUIRED)', d: '找依赖包', n: '链接时用 Threads::Threads' }
        ]
      },
      {
        g: '交叉编译',
        rows: [
          { c: 'cmake -B build -DCMAKE_TOOLCHAIN_FILE=toolchain.cmake', d: '用工具链文件配置', n: '工具链文件里至少要设三个变量' },
          { c: 'set(CMAKE_SYSTEM_NAME Linux)', d: '声明目标系统', n: '不设就按宿主编，编出来跑不了' },
          { c: 'set(CMAKE_C_COMPILER arm-linux-gnueabihf-gcc)', d: '指定交叉编译器', n: 'CXX 也要一起设' },
          { c: 'set(CMAKE_SYSROOT /opt/sysroot)', d: '指定目标根文件系统', n: '头文件和库都从这里找' },
          { c: 'set(CMAKE_FIND_ROOT_PATH_MODE_LIBRARY ONLY)', d: '只在 sysroot 里找库', n: '防止误链宿主机的 glibc' }
        ]
      },
      {
        g: '日常操作',
        rows: [
          { c: 'cmake -B build -DCMAKE_BUILD_TYPE=Debug', d: '生成构建目录', n: '类型还有 Release / RelWithDebInfo' },
          { c: 'cmake --build build -j8', d: '并行编译', n: '比进目录 make 更稳' },
          { c: 'cmake -B build -DCMAKE_EXPORT_COMPILE_COMMANDS=ON', d: '生成 compile_commands.json', n: 'clangd、clang-tidy 都靠它' },
          { c: 'cmake --trace-expand', d: '打印每一步变量展开', n: '排查变量为什么是空的最快方式' },
          { c: 'install(TARGETS app DESTINATION bin)', d: '定义安装规则', n: '配合 cmake --install build --prefix /usr' }
        ]
      }
    ]
  },
  {
    id: 'linux',
    name: 'Linux 排障',
    desc: '进程、内存、IO、网络、内核，一眼定位',
    groups: [
      {
        g: '进程',
        rows: [
          { c: 'ps -eo pid,ppid,stat,rss,cmd --sort=-rss | head', d: '按内存占用排进程', n: 'rss 是常驻内存，不是虚拟内存' },
          { c: 'top -H -p 1234', d: '看进程内各线程的 CPU', n: '找出到底是哪个线程在烧' },
          { c: 'pstree -p', d: '进程树', n: '看清谁拉起了谁' },
          { c: 'cat /proc/1234/status', d: '进程状态与内存明细', n: 'VmRSS 与 Threads 最常看' }
        ]
      },
      {
        g: '内存',
        rows: [
          { c: 'free -m', d: '内存总量与可用', n: '看 available，别看 free' },
          { c: 'slabtop -s c', d: '内核 slab 占用排行', n: '内核态内存一直涨先查这里' },
          { c: 'pmap -x 1234', d: '进程内存映射明细', n: '能看出是哪一段在增长' },
          { c: 'cat /proc/meminfo', d: '完整内存统计', n: 'SReclaimable 高说明可回收缓存多' }
        ]
      },
      {
        g: 'IO 与磁盘',
        rows: [
          { c: 'iostat -x 1', d: '磁盘利用率与等待', n: '%util 接近 100 且 await 高才是真瓶颈' },
          { c: 'iotop -oPa', d: '按进程看磁盘 IO', n: '需要 root' },
          { c: 'lsof -p 1234', d: '进程打开的文件与句柄', n: '句柄泄漏一看便知' },
          { c: 'df -h; du -sh /* 2>/dev/null | sort -h', d: '定位谁把磁盘吃满', n: 'du 从根往下逐层缩' }
        ]
      },
      {
        g: '网络',
        rows: [
          { c: 'ss -lntp', d: '监听端口与对应进程', n: '比 netstat 快' },
          { c: 'ss -s', d: '连接数统计', n: 'TIME_WAIT 堆积会在这里显形' },
          { c: 'tcpdump -i any -nn port 502', d: '按端口抓包', n: '抓完用 Wireshark 打开' },
          { c: 'ethtool eth0', d: '网卡速率、双工与丢包', n: 'Speed 掉到 100M 常见于线序问题' }
        ]
      },
      {
        g: '内核与追踪',
        rows: [
          { c: 'dmesg -T | tail -50', d: '带时间戳的内核日志', n: '设备探测失败基本都在这' },
          { c: 'cat /proc/interrupts', d: '各 CPU 的中断计数', n: '某个中断疯涨说明设备在刷中断' },
          { c: 'cat /proc/loadavg', d: '系统负载', n: '要看是 CPU 队列还是不可中断睡眠' },
          { c: 'strace -f -p 1234 -T', d: '跟踪系统调用与耗时', n: '程序卡在哪一步，一眼就看出来' },
          { c: 'perf top -p 1234', d: '实时热点函数', n: '需要内核带符号' }
        ]
      }
    ]
  },
  {
    id: 'uds',
    name: 'UDS 诊断',
    desc: '服务号、子功能与常用否定响应码',
    groups: [
      {
        g: '常用服务',
        rows: [
          { c: '0x10 会话控制', d: '切换诊断会话', n: '01 默认 / 02 编程 / 03 扩展' },
          { c: '0x11 ECU 复位', d: '让 ECU 重启', n: '01 硬复位 / 02 点火关开 / 03 软复位' },
          { c: '0x14 清除诊断信息', d: '清 DTC', n: '后面跟 3 字节组号，FFFFFF 表示全部' },
          { c: '0x19 读取 DTC 信息', d: '读故障码', n: '02 按状态掩码读，0x09 读支持的 DTC' },
          { c: '0x22 按标识读数据', d: '按 DID 读数据', n: '两个字节 DID，可一次读多个' },
          { c: '0x27 安全访问', d: 'Seed/Key 解锁', n: '01 请求种子，02 发密钥' },
          { c: '0x28 通信控制', d: '开关收发', n: '01 使能 / 02 使能并抑制响应 / 03 关闭' },
          { c: '0x2E 按标识写数据', d: '写 DID', n: '写之前通常要先过 0x27' },
          { c: '0x31 例程控制', d: '执行例程', n: '01 启动 / 02 停止 / 03 查结果' },
          { c: '0x3E 待机握手', d: '保持会话不超时', n: '子功能 0x80 抑制响应，定时器一般 2–5s' },
          { c: '0x85 控制 DTC 设置', d: '开关故障码记录', n: '01 开 / 02 关' }
        ]
      },
      {
        g: '否定响应码',
        rows: [
          { c: '0x7F 负响应格式', d: '7F + 服务号 + NRC', n: '所有否定响应都是这个结构' },
          { c: '0x11 服务不支持', d: '该服务未实现', n: '先确认是不是发错了服务号' },
          { c: '0x12 子功能不支持', d: '子功能或参数不支持', n: '常见于会话类型写错' },
          { c: '0x13 长度或格式错误', d: '报文长度不对', n: '多半是 DID 少发或多发了字节' },
          { c: '0x22 条件不满足', d: '当前条件不允许执行', n: '例如车速不为 0 时刷写' },
          { c: '0x31 请求超出范围', d: '参数越界', n: '地址或 DID 不在支持列表里' },
          { c: '0x33 安全访问被拒', d: '没解锁或密钥错', n: '检查 0x27 流程与算法版本' },
          { c: '0x78 响应挂起', d: '请求已收到，结果稍后给', n: '不是错误，等后续正响应即可' }
        ]
      }
    ]
  },
  {
    id: 'git',
    name: 'Git',
    desc: '日常提交、撤销、查看历史',
    groups: [
      {
        g: '看状态与历史',
        rows: [
          { c: 'git status -sb', d: '简洁状态与分支', n: '比默认输出少一半噪音' },
          { c: 'git log --oneline --graph -20', d: '图形化提交历史', n: '看清分支什么时候分的叉' },
          { c: 'git log -p --follow app.c', d: '跟文件改名一路看改动', n: '只看某文件的历史就靠它' },
          { c: 'git diff --staged', d: '看已暂存的改动', n: '提交前必看，别把调试代码带进去' },
          { c: 'git show HEAD~1:path/app.c', d: '看某个版本的某文件', n: '对比「以前是不是好的」最直接' },
          { c: 'git blame -L 40,60 app.c', d: '看每行是谁改的', n: '追一个怪逻辑的来源' }
        ]
      },
      {
        g: '提交与整理',
        rows: [
          { c: 'git add -p', d: '逐块挑选暂存', n: '一个文件里有两件事，就分两次提交' },
          { c: 'git commit --amend --no-edit', d: '补进上一次提交', n: '只对还没推送的提交做' },
          { c: 'git rebase -i HEAD~5', d: '合并、重排、改消息', n: '已推送且别人拉过的分支别改' },
          { c: 'git stash -u', d: '连未跟踪文件一起暂存', n: '切分支前最省事的收尾' },
          { c: 'git cherry-pick <hash>', d: '把某个提交摘过来', n: '冲突多时不如重新实现' }
        ]
      },
      {
        g: '撤销',
        rows: [
          { c: 'git restore app.c', d: '丢弃工作区改动', n: '不可恢复，先 git diff 看一眼' },
          { c: 'git restore --staged app.c', d: '取消暂存，保留改动', n: 'add 错了用这个，不是 reset --hard' },
          { c: 'git reset --soft HEAD~1', d: '退掉提交，改动留在暂存区', n: '改提交信息最常用' },
          { c: 'git reset --hard HEAD~1', d: '连改动一起丢', n: '只在确认不要了才用' },
          { c: 'git revert <hash>', d: '新提交反向抵消某次改动', n: '已推送的历史只能这么撤' },
          { c: 'git reflog', d: '查看所有 HEAD 移动记录', n: '误 reset 后靠它在找回' }
        ]
      },
      {
        g: '分支与远端',
        rows: [
          { c: 'git switch -c feat/x', d: '新建并切到分支', n: '老写法 checkout -b 也还在' },
          { c: 'git fetch --prune', d: '拉取并清理失效远端分支', n: '分支列表越来越脏时用' },
          { c: 'git push -u origin feat/x', d: '首次推送并建立跟踪', n: '之后直接 git push 就行' },
          { c: 'git diff main...HEAD', d: '看本分支相对主干的全部改动', n: '开 PR 前自查一遍' }
        ]
      }
    ]
  },
  {
    id: 'shell',
    name: 'Shell 文本',
    desc: 'grep / sed / awk / find 常用组合',
    groups: [
      {
        g: '查找',
        rows: [
          { c: 'grep -rn "TODO" --include=*.c', d: '递归搜并带行号', n: '加 -I 跳过二进制文件' },
          { c: 'grep -c pattern file', d: '只数匹配行数', n: '判断「有没有」时比看输出快' },
          { c: 'grep -A3 -B3 pattern file', d: '带上下文', n: '看日志前后文最有用' },
          { c: 'find . -name "*.o" -mtime +7 -delete', d: '按时间清理旧文件', n: '先不加 -delete 跑一遍看清单' },
          { c: 'find . -type f -size +10M', d: '找大文件', n: '排查磁盘占用第一步' },
          { c: 'find . -name "*.c" | xargs grep -l foo', d: '先筛文件再搜内容', n: '文件名有空格时用 -print0 + xargs -0' }
        ]
      },
      {
        g: '替换与提取',
        rows: [
          { c: 'sed -i.bak "s/old/new/g" file', d: '原地替换并留备份', n: '不加 .bak 就没有后悔药' },
          { c: 'sed -n "10,20p" file', d: '打印指定行区间', n: '查日志某一段比 head/tail 好用' },
          { c: 'awk "{print $2}" file', d: '取第二列', n: '默认按空白分隔' },
          { c: 'awk -F: "$3>1000" /etc/passwd', d: '按字段条件过滤', n: '-F 指定分隔符' },
          { c: 'awk "{s+=$1} END{print s}"', d: '求和', n: '数字列累加最常用' },
          { c: 'cut -d, -f1,3 file.csv', d: '按分隔符取列', n: '分隔符只能是单字符' }
        ]
      },
      {
        g: '管道与执行',
        rows: [
          { c: 'cmd 2>&1 | tee run.log', d: '错误一起收并落盘', n: '顺序不能反，2>&1 要在 | 之前' },
          { c: 'sort -u | uniq -c | sort -rn', d: '统计出现次数并排序', n: '日志里谁的报错最多一眼看出' },
          { c: 'while read -r l; do echo "$l"; done < f', d: '逐行处理文件', n: '文件名含空格也不会断' },
          { c: 'set -euo pipefail', d: '脚本遇错即停', n: '写在脚本开头，能省掉一堆 if' },
          { c: 'trap "rm -f $tmp" EXIT', d: '退出时清理临时文件', n: '中断也能执行到' }
        ]
      }
    ]
  },
  {
    id: 'binutils',
    name: '编译与二进制',
    desc: 'gcc 选项、ELF 工具、符号与反汇编',
    groups: [
      {
        g: '常用编译选项',
        rows: [
          { c: '-Wall -Wextra -Werror', d: '开常用告警并当错误', n: '新项目一开始就开，后期开不动' },
          { c: '-O2 -g', d: '优化并保留调试信息', n: '调试优化后代码优先用 -Og' },
          { c: '-fsanitize=address,undefined', d: 'ASan + UBSan', n: '只在测试构建里开，别进发布' },
          { c: '-fno-omit-frame-pointer', d: '保留帧指针', n: 'perf 和栈回溯才准' },
          { c: '-Wl,--gc-sections -ffunction-sections -fdata-sections', d: '裁掉没用的函数与数据', n: '嵌入式省 Flash 的常规操作' },
          { c: '-static', d: '静态链接', n: '目标板缺库时先这么跑通' }
        ]
      },
      {
        g: 'ELF 查看',
        rows: [
          { c: 'file app', d: '架构、位数、动态/静态', n: '拿到陌生程序先看这个' },
          { c: 'readelf -h app', d: 'ELF 头：入口、机器类型', n: '确认交叉编译对不对' },
          { c: 'readelf -d app', d: '动态段：依赖库与 RPATH', n: '运行时找不到 .so 先查这里' },
          { c: 'readelf -S app', d: '所有节与地址', n: '看 .text/.data 落在哪' },
          { c: 'nm -C app | grep foo', d: '符号表，C++ 名字已还原', n: '-C 不加看到的是 mangle 后的名字' },
          { c: 'nm -u app', d: '只看未定义符号', n: '链接报错时确认缺的是哪个' },
          { c: 'objdump -d --source app', d: '反汇编并混排源码', n: '需要 -g，否则只有汇编' },
          { c: 'size app', d: 'text/data/bss 各占多少', n: '评估 Flash 与 RAM 占用' }
        ]
      },
      {
        g: '链接与库',
        rows: [
          { c: 'gcc main.c -L. -lfoo', d: '指定库路径并链接', n: '库要放在源文件后面，顺序敏感' },
          { c: 'ldd app', d: '查看运行时依赖', n: '交叉编译产物在宿主机上会报 not found' },
          { c: 'ar rcs libfoo.a *.o', d: '打静态库', n: 'ar 的 r 是替换，c 是新建' },
          { c: 'strip --strip-debug app', d: '剥掉调试信息', n: '发布前做，但 vmlinux 别剥' },
          { c: 'objcopy -O binary app.bin', d: '转成裸二进制', n: '嵌入式烧写常用' }
        ]
      }
    ]
  }
];