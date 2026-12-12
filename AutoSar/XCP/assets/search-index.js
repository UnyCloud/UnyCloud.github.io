window.XCP_CMD_INDEX = [
  {
    "title": "0xFF CONNECT — 与从站建立逻辑点对点会话，获取资源能力位图、字节序、MAX_CTO/MA",
    "url": "x14.html#cmd-CONNECT",
    "badge": "STD 0xFF",
    "tags": "0xFF CONNECT STD 与从站建立逻辑点对点会话，获取资源能力位图、字节序、MAX_CTO/MAX_DTO 与协议/传输层版本号。 ERR_OUT_OF_RANGE ERR_RESOURCE_TEMPORARY_NOT_ACCESSIBLE"
  },
  {
    "title": "0xFE DISCONNECT — 断开当前 XCP 会话，使从站回到 DISCONNECTED 状态并停止",
    "url": "x14.html#cmd-DISCONNECT",
    "badge": "STD 0xFE",
    "tags": "0xFE DISCONNECT STD 断开当前 XCP 会话，使从站回到 DISCONNECTED 状态并停止非 RESUME 模式的 DAQ 发送。 ERR_CMD_BUSY ERR_PGM_ACTIVE"
  },
  {
    "title": "0xFD GET_STATUS — 查询从站当前会话状态（是否 RESUME、DAQ 是否运行、NVM 存储",
    "url": "x14.html#cmd-GET_STATUS",
    "badge": "STD 0xFD",
    "tags": "0xFD GET_STATUS STD 查询从站当前会话状态（是否 RESUME、DAQ 是否运行、NVM 存储挂起标志）及各资源保护锁状态。 ERR_RESOURCE_TEMPORARY_NOT_ACCESSIBLE"
  },
  {
    "title": "0xFC SYNCH — 命令超时或状态错乱后同步命令处理器，清理挂起帧。唯一固定返回 0xFE ",
    "url": "x14.html#cmd-SYNCH",
    "badge": "STD 0xFC",
    "tags": "0xFC SYNCH STD 命令超时或状态错乱后同步命令处理器，清理挂起帧。唯一固定返回 0xFE 0x00 (ERR_CMD_SYNCH) 的命令。 ERR_CMD_SYNCH ERR_CMD_UNKNOWN ERR_RESOURCE_TEMPORARY_NOT_ACCESSIBLE"
  },
  {
    "title": "0xFB GET_COMM_MODE_INFO — 获取主站 Block 传输与交织模式参数（MAX_BS、MIN_ST、Q",
    "url": "x14.html#cmd-GET_COMM_MODE_INFO",
    "badge": "STD 0xFB",
    "tags": "0xFB GET_COMM_MODE_INFO STD 获取主站 Block 传输与交织模式参数（MAX_BS、MIN_ST、QUEUE_SIZE 及驱动版本号）。 ERR_CMD_UNKNOWN ERR_CMD_BUSY"
  },
  {
    "title": "0xFA GET_ID — 读取从站标识字符串或 A2L 文件路径/URL，甚至直接上传内置压缩 A",
    "url": "x14.html#cmd-GET_ID",
    "badge": "STD 0xFA",
    "tags": "0xFA GET_ID STD 读取从站标识字符串或 A2L 文件路径/URL，甚至直接上传内置压缩 A2L 文件，实现插线自动识别。 ERR_CMD_UNKNOWN ERR_CMD_SYNTAX ERR_CMD_BUSY"
  },
  {
    "title": "0xF9 SET_REQUEST — 请求从站将当前 RAM 标定数据或已选中的 DAQ 配置保存到非易失存储",
    "url": "x14.html#cmd-SET_REQUEST",
    "badge": "STD 0xF9",
    "tags": "0xF9 SET_REQUEST STD 请求从站将当前 RAM 标定数据或已选中的 DAQ 配置保存到非易失存储器（NVM），或清除已存 DAQ。 ERR_CMD_UNKNOWN ERR_OUT_OF_RANGE ERR_CMD_BUSY ERR_PGM_ACTIVE"
  },
  {
    "title": "0xF8 GET_SEED — 向从站请求指定受保护资源（CAL/PAG、DAQ、STIM、PGM）的随",
    "url": "x14.html#cmd-GET_SEED",
    "badge": "STD 0xF8",
    "tags": "0xF8 GET_SEED STD 向从站请求指定受保护资源（CAL/PAG、DAQ、STIM、PGM）的随机挑战种子（Seed），支持多包分段读取长种子。 ERR_SEQUENCE ERR_OUT_OF_RANGE ERR_PGM_ACTIVE ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xF7 UNLOCK — 提交主站 Seed&Key DLL 算出的密钥（Key）以解锁刚才 GE",
    "url": "x14.html#cmd-UNLOCK",
    "badge": "STD 0xF7",
    "tags": "0xF7 UNLOCK STD 提交主站 Seed&Key DLL 算出的密钥（Key）以解锁刚才 GET_SEED 请求的资源，支持多包分段发送长密钥。 ERR_ACCESS_LOCKED ERR_SEQUENCE ERR_PGM_ACTIVE ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xF6 SET_MTA — 设置从站内部的 40-bit 内存传输指针（32-bit 地址 + 8-",
    "url": "x14.html#cmd-SET_MTA",
    "badge": "STD 0xF6",
    "tags": "0xF6 SET_MTA STD 设置从站内部的 40-bit 内存传输指针（32-bit 地址 + 8-bit 地址扩展），供后续 UPLOAD/DOWNLOAD/CHECKSUM/PROGRAM 使用。 ERR_OUT_OF_RANGE ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xF5 UPLOAD — 从当前 MTA 指针处连续读取 n 个 AG 单元的数据回传给主站，并在",
    "url": "x14.html#cmd-UPLOAD",
    "badge": "STD 0xF5",
    "tags": "0xF5 UPLOAD STD 从当前 MTA 指针处连续读取 n 个 AG 单元的数据回传给主站，并在完成后自动将 MTA 后移 n。 ERR_OUT_OF_RANGE ERR_ACCESS_DENIED ERR_ACCESS_LOCKED ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xF4 SHORT_UPLOAD — 一步完成‘指定地址 + 读取数据’（无需先发 SET_MTA），CAN ",
    "url": "x14.html#cmd-SHORT_UPLOAD",
    "badge": "STD 0xF4",
    "tags": "0xF4 SHORT_UPLOAD STD 一步完成‘指定地址 + 读取数据’（无需先发 SET_MTA），CAN 上 1 帧请求即可读回 ≤7 字节，极大幅减少轮询开销。 ERR_OUT_OF_RANGE ERR_ACCESS_DENIED ERR_ACCESS_LOCKED ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xF3 BUILD_CHECKSUM — 对当前 MTA 起始、长度为 Block Size 的内存区间计算校验和",
    "url": "x14.html#cmd-BUILD_CHECKSUM",
    "badge": "STD 0xF3",
    "tags": "0xF3 BUILD_CHECKSUM STD 对当前 MTA 起始、长度为 Block Size 的内存区间计算校验和（CRC/累加和），用于校验 A2L/标定页一致性或刷写完整性。 ERR_OUT_OF_RANGE ERR_ACCESS_DENIED ERR_CMD_BUSY ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xF2 TRANSPORT_LAYER_CMD — 传输层专用扩展命令入口（Byte1 为子命令码），用于 CAN 动态发现",
    "url": "x14.html#cmd-TRANSPORT_LAYER_CMD",
    "badge": "STD 0xF2",
    "tags": "0xF2 TRANSPORT_LAYER_CMD STD 传输层专用扩展命令入口（Byte1 为子命令码），用于 CAN 动态发现/分配 DAQ CAN ID、以太网 IP 发现与组播时钟锁存。 ERR_CMD_UNKNOWN ERR_SUBCMD_UNKNOWN ERR_OUT_OF_RANGE"
  },
  {
    "title": "0xF1 USER_CMD — 用户/OEM 自定义命令保留入口，允许在不破坏 ASAM 标准命令空间的",
    "url": "x14.html#cmd-USER_CMD",
    "badge": "STD 0xF1",
    "tags": "0xF1 USER_CMD STD 用户/OEM 自定义命令保留入口，允许在不破坏 ASAM 标准命令空间的前提下实现专属扩展操作。 ERR_CMD_UNKNOWN ERR_SUBCMD_UNKNOWN ERR_CMD_SYNTAX"
  },
  {
    "title": "0xF0 DOWNLOAD — 从主站向从站当前 MTA 地址写入指定数量的数据元素，支持单帧模式与 M",
    "url": "x14.html#cmd-DOWNLOAD",
    "badge": "CAL 0xF0",
    "tags": "0xF0 DOWNLOAD CAL 从主站向从站当前 MTA 地址写入指定数量的数据元素，支持单帧模式与 Master Block Mode 连续多帧写入。 ERR_OUT_OF_RANGE ERR_MEMORY_OVERFLOW ERR_WRITE_PROTECTED ERR_ACCESS_LOCKED ERR_ACCESS_DENIED"
  },
  {
    "title": "0xEF DOWNLOAD_NEXT — Master Block Mode 下的后续数据包，接续 DOWNLOA",
    "url": "x14.html#cmd-DOWNLOAD_NEXT",
    "badge": "CAL 0xEF",
    "tags": "0xEF DOWNLOAD_NEXT CAL Master Block Mode 下的后续数据包，接续 DOWNLOAD 发送剩余数据元素。 ERR_SEQUENCE ERR_WRITE_PROTECTED ERR_OUT_OF_RANGE"
  },
  {
    "title": "0xEE DOWNLOAD_MAX — 固定满帧写入（不带长度字段），把整帧除 PID 和对齐字节外的全部数据写",
    "url": "x14.html#cmd-DOWNLOAD_MAX",
    "badge": "CAL 0xEE",
    "tags": "0xEE DOWNLOAD_MAX CAL 固定满帧写入（不带长度字段），把整帧除 PID 和对齐字节外的全部数据写入 MTA 并自动递增。 ERR_MEMORY_OVERFLOW ERR_WRITE_PROTECTED ERR_ACCESS_LOCKED ERR_SEQUENCE"
  },
  {
    "title": "0xED SHORT_DOWNLOAD — 单帧合并“设地址 + 写入数据”，无需先发 SET_MTA，专用于 MA",
    "url": "x14.html#cmd-SHORT_DOWNLOAD",
    "badge": "CAL 0xED",
    "tags": "0xED SHORT_DOWNLOAD CAL 单帧合并“设地址 + 写入数据”，无需先发 SET_MTA，专用于 MAX_CTO > 8 的 CAN-FD 或以太网高速单点标定。 ERR_OUT_OF_RANGE ERR_MEMORY_OVERFLOW ERR_WRITE_PROTECTED ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xEC MODIFY_BITS — 对当前 MTA 指向的 32 位地址执行原子“先清零后异或（位掩码置位/",
    "url": "x14.html#cmd-MODIFY_BITS",
    "badge": "CAL 0xEC",
    "tags": "0xEC MODIFY_BITS CAL 对当前 MTA 指向的 32 位地址执行原子“先清零后异或（位掩码置位/清零/翻转）”操作，不影响其它 bit 与 MTA。 ERR_WRITE_PROTECTED ERR_ACCESS_DENIED ERR_ACCESS_LOCKED ERR_OUT_OF_RANGE"
  },
  {
    "title": "0xEB SET_CAL_PAGE — 切换指定标定段（Segment）由 ECU 应用访问和/或 XCP 主站",
    "url": "x14.html#cmd-SET_CAL_PAGE",
    "badge": "PAG 0xEB",
    "tags": "0xEB SET_CAL_PAGE PAG 切换指定标定段（Segment）由 ECU 应用访问和/或 XCP 主站访问的活动页（通常 Page 0=Flash 参考页，Page 1=RAM 工作页）。 ERR_MODE_NOT_VALID ERR_PAGE_NOT_VALID ERR_SEGMENT_NOT_VALID ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xEA GET_CAL_PAGE — 查询指定标定段当前对 ECU 或 XCP 激活的逻辑页号（实现了 SET",
    "url": "x14.html#cmd-GET_CAL_PAGE",
    "badge": "PAG 0xEA",
    "tags": "0xEA GET_CAL_PAGE PAG 查询指定标定段当前对 ECU 或 XCP 激活的逻辑页号（实现了 SET_CAL_PAGE 则必选实现本命令）。 ERR_MODE_NOT_VALID ERR_SEGMENT_NOT_VALID ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xE9 GET_PAG_PROCESSOR_INFO — 获取从站分页处理器（PAG）的总段数 MAX_SEGMENT 及是否支持",
    "url": "x14.html#cmd-GET_PAG_PROCESSOR_INFO",
    "badge": "PAG 0xE9",
    "tags": "0xE9 GET_PAG_PROCESSOR_INFO PAG 获取从站分页处理器（PAG）的总段数 MAX_SEGMENT 及是否支持 FREEZE 冻结属性。 ERR_ACCESS_LOCKED ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xE8 GET_SEGMENT_INFO — 按 Mode 查询指定标定段的基址/长度（Mode 0）、页数与地址映射",
    "url": "x14.html#cmd-GET_SEGMENT_INFO",
    "badge": "PAG 0xE8",
    "tags": "0xE8 GET_SEGMENT_INFO PAG 按 Mode 查询指定标定段的基址/长度（Mode 0）、页数与地址映射数（Mode 1）或源/目的地址重映射关系（Mode 2）。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xE7 GET_PAGE_INFO — 查询指定段与页的读写并发权限位图（ECU/XCP 能否同时读写）及初始化",
    "url": "x14.html#cmd-GET_PAGE_INFO",
    "badge": "PAG 0xE7",
    "tags": "0xE7 GET_PAGE_INFO PAG 查询指定段与页的读写并发权限位图（ECU/XCP 能否同时读写）及初始化源段号。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xE6 SET_SEGMENT_MODE — 设置指定标定段的模式标志（当前标准仅定义 bit0 FREEZE，用于标",
    "url": "x14.html#cmd-SET_SEGMENT_MODE",
    "badge": "PAG 0xE6",
    "tags": "0xE6 SET_SEGMENT_MODE PAG 设置指定标定段的模式标志（当前标准仅定义 bit0 FREEZE，用于标记该段在 STORE_CAL_REQ 时写入 NVM）。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED ERR_MODE_NOT_VALID"
  },
  {
    "title": "0xE5 GET_SEGMENT_MODE — 读取指定标定段当前的模式标志（FREEZE 状态）。",
    "url": "x14.html#cmd-GET_SEGMENT_MODE",
    "badge": "PAG 0xE5",
    "tags": "0xE5 GET_SEGMENT_MODE PAG 读取指定标定段当前的模式标志（FREEZE 状态）。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xE4 COPY_CAL_PAGE — 在 ECU 内部直接把源段/源页的整块标定数据拷贝到目标段/目标页（最常",
    "url": "x14.html#cmd-COPY_CAL_PAGE",
    "badge": "PAG 0xE4",
    "tags": "0xE4 COPY_CAL_PAGE PAG 在 ECU 内部直接把源段/源页的整块标定数据拷贝到目标段/目标页（最常用：Page 0 Flash → Page 1 RAM 一键恢复默认）。 ERR_PAGE_NOT_VALID ERR_SEGMENT_NOT_VALID ERR_WRITE_PROTECTED ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xE3 CLEAR_DAQ_LIST — 清空指定 DAQ 列表的配置（停止发送、重置状态，并将可配置列表的 OD",
    "url": "x14.html#cmd-CLEAR_DAQ_LIST",
    "badge": "DAQ 0xE3",
    "tags": "0xE3 CLEAR_DAQ_LIST DAQ 清空指定 DAQ 列表的配置（停止发送、重置状态，并将可配置列表的 ODT 条目清零），属于静态 DAQ 必选命令。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xE2 SET_DAQ_PTR — 把从站内部 DAQ 配置指针定位到指定 (DAQ_LIST, ODT, ",
    "url": "x14.html#cmd-SET_DAQ_PTR",
    "badge": "DAQ 0xE2",
    "tags": "0xE2 SET_DAQ_PTR DAQ 把从站内部 DAQ 配置指针定位到指定 (DAQ_LIST, ODT, ODT_ENTRY)，供后续 WRITE_DAQ / READ_DAQ 使用。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED ERR_DAQ_CONFIG"
  },
  {
    "title": "0xE1 WRITE_DAQ — 向当前 DAQ 指针指向的 ODT Entry 写入一个观测/激励变量的",
    "url": "x14.html#cmd-WRITE_DAQ",
    "badge": "DAQ 0xE1",
    "tags": "0xE1 WRITE_DAQ DAQ 向当前 DAQ 指针指向的 ODT Entry 写入一个观测/激励变量的地址、长度与位偏移，并将指针自动递增到下一 Entry。 ERR_WRITE_PROTECTED ERR_OUT_OF_RANGE ERR_DAQ_CONFIG ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xE0 SET_DAQ_LIST_MODE — 配置指定 DAQ 列表的工作模式（DAQ/STIM 方向、时间戳、DTO",
    "url": "x14.html#cmd-SET_DAQ_LIST_MODE",
    "badge": "DAQ 0xE0",
    "tags": "0xE0 SET_DAQ_LIST_MODE DAQ 配置指定 DAQ 列表的工作模式（DAQ/STIM 方向、时间戳、DTO 计数器、PID_OFF）、绑定的 Event Channel、降频分频比与优先级。 ERR_OUT_OF_RANGE ERR_CMD_SYNTAX ERR_MODE_NOT_VALID ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xDF GET_DAQ_LIST_MODE — 读取指定 DAQ 列表当前的模式位图（含 SELECTED/RUNNIN",
    "url": "x14.html#cmd-GET_DAQ_LIST_MODE",
    "badge": "DAQ 0xDF",
    "tags": "0xDF GET_DAQ_LIST_MODE DAQ 读取指定 DAQ 列表当前的模式位图（含 SELECTED/RUNNING/RESUME 状态位）、绑定事件通道、分频与优先级。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xDE START_STOP_DAQ_LIST — 单独启动、停止或预选中（select）指定的 DAQ 列表，并返回该列表",
    "url": "x14.html#cmd-START_STOP_DAQ_LIST",
    "badge": "DAQ 0xDE",
    "tags": "0xDE START_STOP_DAQ_LIST DAQ 单独启动、停止或预选中（select）指定的 DAQ 列表，并返回该列表首条 ODT 对应的绝对 PID（FIRST_PID）。 ERR_OUT_OF_RANGE ERR_DAQ_CONFIG ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xDD START_STOP_SYNCH — 对所有已 select 的 DAQ 列表执行原子同步启动/停止，或一键停",
    "url": "x14.html#cmd-START_STOP_SYNCH",
    "badge": "DAQ 0xDD",
    "tags": "0xDD START_STOP_SYNCH DAQ 对所有已 select 的 DAQ 列表执行原子同步启动/停止，或一键停止全部运行中的 DAQ 列表。 ERR_MODE_NOT_VALID ERR_DAQ_CONFIG ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xDC GET_DAQ_CLOCK — 读取从站当前自由运行 DAQ 时钟时间戳，供主站对齐上位机时间轴与 EC",
    "url": "x14.html#cmd-GET_DAQ_CLOCK",
    "badge": "DAQ 0xDC",
    "tags": "0xDC GET_DAQ_CLOCK DAQ 读取从站当前自由运行 DAQ 时钟时间戳，供主站对齐上位机时间轴与 ECU 硬件时钟漂移。 ERR_RESOURCE_TEMPORARY_NOT_ACCESSIBLE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xDB READ_DAQ — 读取当前 DAQ 指针位置的 ODT Entry 配置（位偏移、长度、地",
    "url": "x14.html#cmd-READ_DAQ",
    "badge": "DAQ 0xDB",
    "tags": "0xDB READ_DAQ DAQ 读取当前 DAQ 指针位置的 ODT Entry 配置（位偏移、长度、地址与扩展），并自动递增指针，适合调试或回读预定义 DAQ。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xDA GET_DAQ_PROCESSOR_INFO — 查询从站 DAQ 引擎核心参数：静态还是动态分配、MAX_DAQ、MAX",
    "url": "x14.html#cmd-GET_DAQ_PROCESSOR_INFO",
    "badge": "DAQ 0xDA",
    "tags": "0xDA GET_DAQ_PROCESSOR_INFO DAQ 查询从站 DAQ 引擎核心参数：静态还是动态分配、MAX_DAQ、MAX_EVENT_CHANNEL、MIN_DAQ（预定义数）与 PID 标识类型。 ERR_ACCESS_LOCKED ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xD9 GET_DAQ_RESOLUTION_INFO — 查询 ODT 条目粒度与最大单条目长度（DAQ/STIM 方向），以及时",
    "url": "x14.html#cmd-GET_DAQ_RESOLUTION_INFO",
    "badge": "DAQ 0xD9",
    "tags": "0xD9 GET_DAQ_RESOLUTION_INFO DAQ 查询 ODT 条目粒度与最大单条目长度（DAQ/STIM 方向），以及时间戳位宽、单位与 Ticks。 ERR_ACCESS_LOCKED ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xD8 GET_DAQ_LIST_INFO — 查询特定 DAQ 列表是否为预定义（PREDEFINED）、事件通道是否",
    "url": "x14.html#cmd-GET_DAQ_LIST_INFO",
    "badge": "DAQ 0xD8",
    "tags": "0xD8 GET_DAQ_LIST_INFO DAQ 查询特定 DAQ 列表是否为预定义（PREDEFINED）、事件通道是否固定、支持方向及静态 ODT/Entry 上限。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xD7 GET_DAQ_EVENT_INFO — 查询指定事件通道的周期、时间单位、最大列表数、一致性级别与通道名长度（并",
    "url": "x14.html#cmd-GET_DAQ_EVENT_INFO",
    "badge": "DAQ 0xD7",
    "tags": "0xD7 GET_DAQ_EVENT_INFO DAQ 查询指定事件通道的周期、时间单位、最大列表数、一致性级别与通道名长度（并自动设置 MTA 指向名称字符串）。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xD6 FREE_DAQ — 释放全部动态分配的 DAQ 列表、ODT 与 ODT Entry 内存池",
    "url": "x14.html#cmd-FREE_DAQ",
    "badge": "DAQ 0xD6",
    "tags": "0xD6 FREE_DAQ DAQ 释放全部动态分配的 DAQ 列表、ODT 与 ODT Entry 内存池，作为每次动态 DAQ 重配序列的强制第一步。 ERR_ACCESS_LOCKED ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xD5 ALLOC_DAQ — 在动态 DAQ 内存池中申请指定数量的 DAQ 列表控制块，必须紧跟在 ",
    "url": "x14.html#cmd-ALLOC_DAQ",
    "badge": "DAQ 0xD5",
    "tags": "0xD5 ALLOC_DAQ DAQ 在动态 DAQ 内存池中申请指定数量的 DAQ 列表控制块，必须紧跟在 FREE_DAQ 之后调用。 ERR_MEMORY_OVERFLOW ERR_SEQUENCE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xD4 ALLOC_ODT — 为指定的动态 DAQ 列表分配若干条 ODT（对象描述符表）槽位，必须在",
    "url": "x14.html#cmd-ALLOC_ODT",
    "badge": "DAQ 0xD4",
    "tags": "0xD4 ALLOC_ODT DAQ 为指定的动态 DAQ 列表分配若干条 ODT（对象描述符表）槽位，必须在 ALLOC_DAQ 之后调用。 ERR_OUT_OF_RANGE ERR_MEMORY_OVERFLOW ERR_SEQUENCE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xD3 ALLOC_ODT_ENTRY — 为指定 DAQ 列表的某条 ODT 分配具体数量的数据条目（ODT En",
    "url": "x14.html#cmd-ALLOC_ODT_ENTRY",
    "badge": "DAQ 0xD3",
    "tags": "0xD3 ALLOC_ODT_ENTRY DAQ 为指定 DAQ 列表的某条 ODT 分配具体数量的数据条目（ODT Entry），完成动态 DAQ 骨架构建。 ERR_OUT_OF_RANGE ERR_MEMORY_OVERFLOW ERR_SEQUENCE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xC7 WRITE_DAQ_MULTIPLE — 在单帧 CTO 内一次性向同一 ODT 连续写入多条（NoDAQ 条）信",
    "url": "x14.html#cmd-WRITE_DAQ_MULTIPLE",
    "badge": "DAQ 0xC7",
    "tags": "0xC7 WRITE_DAQ_MULTIPLE DAQ 在单帧 CTO 内一次性向同一 ODT 连续写入多条（NoDAQ 条）信号地址映射，大幅减少 CAN-FD/以太网下海量信号的 DAQ 建表时间。 ERR_OUT_OF_RANGE ERR_WRITE_PROTECTED ERR_CMD_SYNTAX ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xC5 DTO_CTR_PROPERTIES — 查询或配置指定事件通道的 DTO 序列计数器（CTR）与闭环 STIM/",
    "url": "x14.html#cmd-DTO_CTR_PROPERTIES",
    "badge": "DAQ 0xC5",
    "tags": "0xC5 DTO_CTR_PROPERTIES DAQ 查询或配置指定事件通道的 DTO 序列计数器（CTR）与闭环 STIM/DAQ 计数器回环校验属性（用于丢包检测与旁路同步）。 ERR_OUT_OF_RANGE ERR_MODE_NOT_VALID ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xD2 PROGRAM_START — 宣告进入非易失存储器（Flash）刷写会话，返回刷写专用的通信参数（MA",
    "url": "x14.html#cmd-PROGRAM_START",
    "badge": "PGM 0xD2",
    "tags": "0xD2 PROGRAM_START PGM 宣告进入非易失存储器（Flash）刷写会话，返回刷写专用的通信参数（MAX_CTO_PGM / MAX_BS_PGM / MIN_ST_PGM / QUEUE_SIZE_PGM）。 ERR_GENERIC ERR_ACCESS_LOCKED ERR_DAQ_ACTIVE"
  },
  {
    "title": "0xD1 PROGRAM_CLEAR — 在 Flash 编程前擦除指定地址区间（绝对模式）或指定功能区（功能模式",
    "url": "x14.html#cmd-PROGRAM_CLEAR",
    "badge": "PGM 0xD1",
    "tags": "0xD1 PROGRAM_CLEAR PGM 在 Flash 编程前擦除指定地址区间（绝对模式）或指定功能区（功能模式，如全部标定区/代码区）。 ERR_PGM_ACTIVE ERR_OUT_OF_RANGE ERR_ACCESS_DENIED ERR_GENERIC"
  },
  {
    "title": "0xD0 PROGRAM — 向已擦除的非易失存储器（Flash）写入数据块（支持单帧或与 PROGR",
    "url": "x14.html#cmd-PROGRAM",
    "badge": "PGM 0xD0",
    "tags": "0xD0 PROGRAM PGM 向已擦除的非易失存储器（Flash）写入数据块（支持单帧或与 PROGRAM_NEXT 配合的 Block Mode）；n=0 表示当前内存段编程结束。 ERR_OUT_OF_RANGE ERR_SEQUENCE ERR_WRITE_PROTECTED ERR_GENERIC"
  },
  {
    "title": "0xCF PROGRAM_RESET — 宣告整个非易失刷写流程结束，使从站断开 XCP 连接并通常触发 ECU ",
    "url": "x14.html#cmd-PROGRAM_RESET",
    "badge": "PGM 0xCF",
    "tags": "0xCF PROGRAM_RESET PGM 宣告整个非易失刷写流程结束，使从站断开 XCP 连接并通常触发 ECU 硬件复位以运行新固件/新标定数据。 ERR_PGM_ACTIVE ERR_GENERIC"
  },
  {
    "title": "0xCE GET_PGM_PROCESSOR_INFO — 获取从站 Flash 编程处理器（PGM）的全局属性（绝对/功能模式、压",
    "url": "x14.html#cmd-GET_PGM_PROCESSOR_INFO",
    "badge": "PGM 0xCE",
    "tags": "0xCE GET_PGM_PROCESSOR_INFO PGM 获取从站 Flash 编程处理器（PGM）的全局属性（绝对/功能模式、压缩、加密、非顺序编程支持）与总扇区数 MAX_SECTOR。 ERR_ACCESS_LOCKED ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xCD GET_SECTOR_INFO — 按 Mode 查询指定 Flash 扇区的起始地址（Mode 0）、字节",
    "url": "x14.html#cmd-GET_SECTOR_INFO",
    "badge": "PGM 0xCD",
    "tags": "0xCD GET_SECTOR_INFO PGM 按 Mode 查询指定 Flash 扇区的起始地址（Mode 0）、字节长度（Mode 1）、擦写顺序号或扇区名长度（Mode 2）。 ERR_OUT_OF_RANGE ERR_ACCESS_LOCKED"
  },
  {
    "title": "0xCC PROGRAM_PREPARE — 通知从站即将向当前 MTA 指向的 RAM 区域下载 Flash 驱动代",
    "url": "x14.html#cmd-PROGRAM_PREPARE",
    "badge": "PGM 0xCC",
    "tags": "0xCC PROGRAM_PREPARE PGM 通知从站即将向当前 MTA 指向的 RAM 区域下载 Flash 驱动代码（Flash Driver/Kernel），参数为待下载代码长度。 ERR_GENERIC ERR_ACCESS_LOCKED ERR_OUT_OF_RANGE"
  },
  {
    "title": "0xCB PROGRAM_FORMAT — 在连续编程序列开始时声明后续数据的压缩算法、加密算法、编程顺序与寻址模式",
    "url": "x14.html#cmd-PROGRAM_FORMAT",
    "badge": "PGM 0xCB",
    "tags": "0xCB PROGRAM_FORMAT PGM 在连续编程序列开始时声明后续数据的压缩算法、加密算法、编程顺序与寻址模式（绝对物理地址 vs 功能流模式）。 ERR_SEQUENCE ERR_MODE_NOT_VALID ERR_PGM_ACTIVE"
  },
  {
    "title": "0xCA PROGRAM_NEXT — 刷写 Block Mode 下的后续数据包，接续 PROGRAM 发送剩",
    "url": "x14.html#cmd-PROGRAM_NEXT",
    "badge": "PGM 0xCA",
    "tags": "0xCA PROGRAM_NEXT PGM 刷写 Block Mode 下的后续数据包，接续 PROGRAM 发送剩余待烧写数据，并通过剩余元素数校验丢包。 ERR_SEQUENCE ERR_WRITE_PROTECTED ERR_GENERIC"
  },
  {
    "title": "0xC9 PROGRAM_MAX — 固定满帧 Flash 烧写（省去长度字节），把整帧有效字节全部烧写到 M",
    "url": "x14.html#cmd-PROGRAM_MAX",
    "badge": "PGM 0xC9",
    "tags": "0xC9 PROGRAM_MAX PGM 固定满帧 Flash 烧写（省去长度字节），把整帧有效字节全部烧写到 MTA 并后移。 ERR_SEQUENCE ERR_WRITE_PROTECTED ERR_GENERIC"
  },
  {
    "title": "0xC8 PROGRAM_VERIFY — 在 Flash 烧写结束后触发从站内部完整性校验（Mode 0），或下发",
    "url": "x14.html#cmd-PROGRAM_VERIFY",
    "badge": "PGM 0xC8",
    "tags": "0xC8 PROGRAM_VERIFY PGM 在 Flash 烧写结束后触发从站内部完整性校验（Mode 0），或下发主站侧计算好的 CRC/签名值由从站比对（Mode 1）。 ERR_VERIFY ERR_OUT_OF_RANGE ERR_GENERIC"
  },
  {
    "title": "0xC6 TIME_CORRELATION_PROPERTIES — 配置或查询高级多时钟时间关联特性（扩展响应格式、Time Sync Br",
    "url": "x14.html#cmd-TIME_CORRELATION_PROPERTIES",
    "badge": "TIME 0xC6",
    "tags": "0xC6 TIME_CORRELATION_PROPERTIES TIME 配置或查询高级多时钟时间关联特性（扩展响应格式、Time Sync Bridge 跨总线桥接、逻辑时钟簇 Cluster ID 与时钟拓扑信息）。 ERR_OUT_OF_RANGE ERR_TIMECORR_STATE_CHANGE ERR_CMD_UNKNOWN"
  },
  {
    "title": "0xC0 0x00 GET_VERSION — 获取精确到主/次版本号（Major + Minor）的协议层与当前传输层",
    "url": "x14.html#cmd-GET_VERSION",
    "badge": "L1 0xC0 0x00",
    "tags": "0xC0 0x00 GET_VERSION L1 获取精确到主/次版本号（Major + Minor）的协议层与当前传输层版本，弥补 CONNECT 仅返回主版本号的不足。 ERR_CMD_UNKNOWN ERR_SUBCMD_UNKNOWN"
  },
  {
    "title": "0xC0 0x01 SET_DAQ_PACKED_MODE — 为指定 DAQ 列表配置打包模式（Packed DAQ）：将多个高频连续",
    "url": "x14.html#cmd-SET_DAQ_PACKED_MODE",
    "badge": "L1 0xC0 0x01",
    "tags": "0xC0 0x01 SET_DAQ_PACKED_MODE L1 为指定 DAQ 列表配置打包模式（Packed DAQ）：将多个高频连续采样样本聚合到一个 DTO 中并共用单个时间戳，极大降低 10kHz~100kHz 采样的协议开销。 ERR_CMD_UNKNOWN ERR_SUBCMD_UNKNOWN ERR_OUT_OF_RANGE ERR_MODE_NOT_VALID ERR_DAQ_CONFIG"
  },
  {
    "title": "0xC0 0x02 GET_DAQ_PACKED_MODE — 查询指定 DAQ 列表当前是否启用了 Packed DAQ 打包模式及其",
    "url": "x14.html#cmd-GET_DAQ_PACKED_MODE",
    "badge": "L1 0xC0 0x02",
    "tags": "0xC0 0x02 GET_DAQ_PACKED_MODE L1 查询指定 DAQ 列表当前是否启用了 Packed DAQ 打包模式及其时间戳编码与打包样本数。 ERR_CMD_UNKNOWN ERR_SUBCMD_UNKNOWN ERR_OUT_OF_RANGE"
  },
  {
    "title": "0xF2 0xFF GET_SLAVE_ID (CAN / CAN-FD)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFF GET_SLAVE_ID CAN / CAN-FD 通过广播 CAN ID 探测总线上的 XCP 从站，从站回传其 CMD/RES CAN ID 与模式"
  },
  {
    "title": "0xF2 0xFE GET_DAQ_ID (CAN / CAN-FD)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFE GET_DAQ_ID CAN / CAN-FD 查询指定 DAQ 列表是否使用独立 CAN ID 及其固定/可配置属性"
  },
  {
    "title": "0xF2 0xFD SET_DAQ_ID (CAN / CAN-FD)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFD SET_DAQ_ID CAN / CAN-FD 为指定 DAQ 列表动态分配 11-bit 或 29-bit 专用 CAN ID"
  },
  {
    "title": "0xF2 0xFA GET_DAQ_CLOCK_MULTICAST (CAN / CAN-FD)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFA GET_DAQ_CLOCK_MULTICAST CAN / CAN-FD 通过广播帧触发多个 CAN 从站同时锁存时间戳并回传 EV_TIME_SYNC"
  },
  {
    "title": "0xF2 0xFF GET_SLAVE_ID (Ethernet (UDP/TCP))",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFF GET_SLAVE_ID Ethernet (UDP/TCP) UDP 组播发现从站，返回从站 IP、端口、协议类型与状态"
  },
  {
    "title": "0xF2 0xFD GET_SLAVE_ID_EXTENDED (Ethernet (UDP/TCP))",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFD GET_SLAVE_ID_EXTENDED Ethernet (UDP/TCP) UDP 组播获取从站扩展信息（含 MAC/UUID/能力描述）"
  },
  {
    "title": "0xF2 0xFC SET_SLAVE_IP_ADDRESS (Ethernet (UDP/TCP))",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFC SET_SLAVE_IP_ADDRESS Ethernet (UDP/TCP) 按 MAC 地址临时或持久化配置从站 IPv4 地址"
  },
  {
    "title": "0xF2 0xFA GET_DAQ_CLOCK_MULTICAST (Ethernet (UDP/TCP))",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFA GET_DAQ_CLOCK_MULTICAST Ethernet (UDP/TCP) UDP 组播同时锁存全网 ECU 时间戳用于多节点时间对齐"
  },
  {
    "title": "0xF2 0xFF GET_DAQ_FLX_BUF (FlexRay)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFF GET_DAQ_FLX_BUF FlexRay 查询与 DAQ/STIM 列表绑定的 FlexRay 缓冲区配置"
  },
  {
    "title": "0xF2 0xFE SET_DAQ_FLX_BUF (FlexRay)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFE SET_DAQ_FLX_BUF FlexRay 为 DAQ/STIM 列表配置 FlexRay 时隙/周期/LPDU 缓冲区"
  },
  {
    "title": "0xF2 0xFD GET_SLAVE_ID (FLX) (FlexRay)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFD GET_SLAVE_ID (FLX) FlexRay FlexRay 发现从站及初始 CTO 通信缓冲区"
  },
  {
    "title": "0xF2 0xFC GET_FLX_SYNC_BUF (FlexRay)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFC GET_FLX_SYNC_BUF FlexRay 获取 FlexRay 同步通道缓冲区信息"
  },
  {
    "title": "0xF2 0xFA GET_DAQ_CLOCK_MULTICAST (FLX) (FlexRay)",
    "url": "x14.html#sec-transport",
    "badge": "TL_CMD",
    "tags": "0xF2 0xFA GET_DAQ_CLOCK_MULTICAST (FLX) FlexRay FlexRay 组播触发时间戳锁存"
  },
  {
    "title": "0x00 ERR_CMD_SYNCH — 命令处理器同步响应（仅 SYNCH 命令固定返回，用于超时恢复后",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x00 ERR_CMD_SYNCH 命令处理器同步响应（仅 SYNCH 命令固定返回，用于超时恢复后对齐请求/响应流水线）"
  },
  {
    "title": "0x10 ERR_CMD_BUSY — 从站正忙（例如正在执行 NVM 保存或前序异步任务），命令未执行",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x10 ERR_CMD_BUSY 从站正忙（例如正在执行 NVM 保存或前序异步任务），命令未执行，主站可等待 t7 后重试"
  },
  {
    "title": "0x11 ERR_DAQ_ACTIVE — DAQ 正在运行中，当前修改 DAQ 配置/刷写等命令被拒绝，需",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x11 ERR_DAQ_ACTIVE DAQ 正在运行中，当前修改 DAQ 配置/刷写等命令被拒绝，需先停止 DAQ"
  },
  {
    "title": "0x12 ERR_PGM_ACTIVE — 刷写模式（PGM）激活中，非刷写命令被拒绝",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x12 ERR_PGM_ACTIVE 刷写模式（PGM）激活中，非刷写命令被拒绝"
  },
  {
    "title": "0x20 ERR_CMD_UNKNOWN — 未知命令码，或该可选命令未在当前从站实现",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x20 ERR_CMD_UNKNOWN 未知命令码，或该可选命令未在当前从站实现"
  },
  {
    "title": "0x21 ERR_CMD_SYNTAX — 命令帧语法/长度/对齐格式错误",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x21 ERR_CMD_SYNTAX 命令帧语法/长度/对齐格式错误"
  },
  {
    "title": "0x22 ERR_OUT_OF_RANGE — 命令语法正确但参数越界（如地址超范围、字节数超 MAX_CTO-",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x22 ERR_OUT_OF_RANGE 命令语法正确但参数越界（如地址超范围、字节数超 MAX_CTO-1、或未选资源）"
  },
  {
    "title": "0x23 ERR_WRITE_PROTECTED — 目标内存区域受写保护（例如试图直接向 Flash 或只读参考页写",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x23 ERR_WRITE_PROTECTED 目标内存区域受写保护（例如试图直接向 Flash 或只读参考页写入）"
  },
  {
    "title": "0x24 ERR_ACCESS_DENIED — 目标内存地址不可访问（非法地址、未映射或受 MPU/硬件保护拦截",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x24 ERR_ACCESS_DENIED 目标内存地址不可访问（非法地址、未映射或受 MPU/硬件保护拦截）"
  },
  {
    "title": "0x25 ERR_ACCESS_LOCKED — 对应资源受 Seed & Key 保护，需先通过 GET_SEE",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x25 ERR_ACCESS_LOCKED 对应资源受 Seed & Key 保护，需先通过 GET_SEED + UNLOCK 解锁（密钥错误也会返回并断开）"
  },
  {
    "title": "0x26 ERR_PAGE_NOT_VALID — 请求的校准页号无效",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x26 ERR_PAGE_NOT_VALID 请求的校准页号无效"
  },
  {
    "title": "0x27 ERR_MODE_NOT_VALID — 请求的模式位掩码不支持或组合非法",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x27 ERR_MODE_NOT_VALID 请求的模式位掩码不支持或组合非法"
  },
  {
    "title": "0x28 ERR_SEGMENT_NOT_VALID — 请求的段号（Segment）无效",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x28 ERR_SEGMENT_NOT_VALID 请求的段号（Segment）无效"
  },
  {
    "title": "0x29 ERR_SEQUENCE — 命令调用顺序错误（如未先 GET_SEED 就 UNLOCK、或",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x29 ERR_SEQUENCE 命令调用顺序错误（如未先 GET_SEED 就 UNLOCK、或 Block 序列中序号错乱）"
  },
  {
    "title": "0x2A ERR_DAQ_CONFIG — DAQ 配置无效（如 ODT 未分配或条目未配置就试图启动）",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x2A ERR_DAQ_CONFIG DAQ 配置无效（如 ODT 未分配或条目未配置就试图启动）"
  },
  {
    "title": "0x30 ERR_MEMORY_OVERFLOW — 从站 DAQ 动态内存池耗尽（ALLOC_DAQ / ALLOC",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x30 ERR_MEMORY_OVERFLOW 从站 DAQ 动态内存池耗尽（ALLOC_DAQ / ALLOC_ODT / ALLOC_ODT_ENTRY 常见）"
  },
  {
    "title": "0x31 ERR_GENERIC — 通用未分类错误",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x31 ERR_GENERIC 通用未分类错误"
  },
  {
    "title": "0x32 ERR_VERIFY — 从站内部 PROGRAM_VERIFY 校验例程失败",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x32 ERR_VERIFY 从站内部 PROGRAM_VERIFY 校验例程失败"
  },
  {
    "title": "0x33 ERR_RESOURCE_TEMPORARY_NOT_ACCESSIBLE — 请求的资源暂时不可访问（如总线初始化未完成或校准页正被锁存）",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x33 ERR_RESOURCE_TEMPORARY_NOT_ACCESSIBLE 请求的资源暂时不可访问（如总线初始化未完成或校准页正被锁存）"
  },
  {
    "title": "0x34 ERR_SUBCMD_UNKNOWN — 未知或未实现的子命令（用于 TRANSPORT_LAYER_CM",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x34 ERR_SUBCMD_UNKNOWN 未知或未实现的子命令（用于 TRANSPORT_LAYER_CMD 或 0xC0 扩展命令）"
  },
  {
    "title": "0x35 ERR_TIMECORR_STATE_CHANGE — 时间同步状态发生变更（XCP 1.4/1.5 时钟关联扩展）",
    "url": "x14.html#sec-errors",
    "badge": "ERR",
    "tags": "0x35 ERR_TIMECORR_STATE_CHANGE 时间同步状态发生变更（XCP 1.4/1.5 时钟关联扩展）"
  }
];
