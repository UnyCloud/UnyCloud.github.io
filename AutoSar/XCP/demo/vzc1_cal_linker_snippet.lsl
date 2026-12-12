/* ============================================================================
 * VZC-1 虚构链接脚本片段（展示 64KB 自然对齐与 CAL_ROM / CAL_RAM 配对）
 * 说明：语法参考常见 TriCore / GNU ld 风格，仅用于教学理解对齐规则。
 * ============================================================================ */

MEMORY
{
    PFLASH_APP  (rx)  : ORIGIN = 0x80000000, LENGTH = 512K
    /* 标定参考页 Flash：起始地址低 16 位全 0（64KB 自然对齐，匹配 OMASK=0x800） */
    PFLASH_CAL  (r)   : ORIGIN = 0x80080000, LENGTH = 128K
    /* 标定工作页 Overlay RAM（非缓存镜像 0xB900_0000，仅 ED 芯片具 EMEM） */
    EMEM_CAL    (rw)  : ORIGIN = 0xB9000000, LENGTH = 128K
    SHARED_RAM  (rw)  : ORIGIN = 0x70014000, LENGTH = 32K
}

SECTIONS
{
    /* 所有标定常量通过 #pragma / __attribute__((section(".cal_const"))) 归拢到此段 */
    .cal_rom 0x80080000 : ALIGN(65536)
    {
        __CAL_ROM_START = .;
        KEEP(*(.cal_epk))         /* EPK 指纹固定放在段首 0x80080000，供 CANape 核对 */
        . = ALIGN(32);
        KEEP(*(.cal_const))
        KEEP(*(.cal_const.*))
        . = ALIGN(65536);
        __CAL_ROM_END = .;
    } > PFLASH_CAL

    /* 在 Overlay RAM 预留完全等长、同样 64KB 对齐的工作页区 */
    .cal_ram_overlay (NOLOAD) : ALIGN(65536)
    {
        __CAL_RAM_START = .;
        . += (__CAL_ROM_END - __CAL_ROM_START);
        __CAL_RAM_END = .;
    } > EMEM_CAL

    /* 编译期断言：防止标定数据增长超过 128KB 导致部分变量落出 Overlay 窗口！ */
    ASSERT((__CAL_ROM_END - __CAL_ROM_START) <= 131072,
           "ERROR: .cal_rom exceeds 128KB OVC overlay window!")
}
