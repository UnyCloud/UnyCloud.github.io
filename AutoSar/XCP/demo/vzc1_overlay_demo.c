/* ============================================================================
 * VZC-1 虚构教学工程：Infineon AURIX TC3xx 硬件 Overlay (OVC) 驱动骨架
 * 说明：
 *   1. 纯教学伪代码骨架，展示 OTAR / OMASK / RABR / OSEL / SCU_OVCENABLE /
 *      SCU_OVCCON 与 D-Cache 失效的完整协作逻辑；实际工程请以芯片官方 iLLD
 *      与 TC3xx User Manual §5.3.9 为准。
 *   2. 权限核对（TC39xB UM v2.0 p.154）：
 *      - SCU_OVCENABLE (0x01E0): SV, SE, P0  -> 必须解锁 Safety Endinit！
 *      - SCU_OVCCON    (0x01E4): SV, P0      -> 仅需 Supervisor + P0！
 *   3. 硬件约束：
 *      - OVC 仅拦截 CPU 数据访问（不拦截指令取指与 DMA）；
 *      - EMEM (OMEM=9h) 仅存在于仿真/标定芯片（ED），量产芯片可用 LMU (8h)。
 * ============================================================================ */

#include <stdint.h>
#include <stddef.h>
#include <string.h>

#define VZC1_NUM_CORES       3u          /* CPU0, CPU1, CPU2 */
#define VZC1_OMEM_LMU        0x8u        /* 8h: 全局非缓存 LMU RAM */
#define VZC1_OMEM_EMEM       0x9u        /* 9h: EMEM（仅 ED 仿真芯片可用） */

#define VZC1_PAGE_REF_FLASH  0u          /* Page 0: Reference Page (PFlash) */
#define VZC1_PAGE_WRK_RAM    1u          /* Page 1: Working Page (RAM) */

/* 单块 Overlay 描述结构 */
typedef struct {
    uint32_t flash_base;    /* 目标 PFlash 起始地址（必须按 block_size 自然对齐） */
    uint32_t ram_base;      /* 重定向源 RAM 起始地址（使用 0xB... 非缓存镜像地址） */
    uint32_t block_size;    /* 必须为 2 的幂，范围 32 B ~ 128 KB */
    uint8_t  omem_sel;      /* RABR.OMEM[27:24]: 0..5=DSPR, 8=LMU, 9=EMEM */
} CalBlock_t;

/* VZC-1 虚构工程：用 2 个 64KB 块覆盖 128KB 标定区（亦可合并为 1 个 128KB 块） */
static const CalBlock_t g_Vzc1CalBlocks[] = {
    { 0x80080000u, 0xB9000000u, 65536u, VZC1_OMEM_EMEM }, /* Block 0: 64 KB */
    { 0x80090000u, 0xB9010000u, 65536u, VZC1_OMEM_EMEM }  /* Block 1: 64 KB */
};

#define VZC1_CAL_BLOCK_CNT   (sizeof(g_Vzc1CalBlocks) / sizeof(g_Vzc1CalBlocks[0]))

/* --- 硬件寄存器访问占位接口（由芯片官方头文件/MCAL 提供） --- */
extern void     Hal_UnlockSafetyEndinit(void);
extern void     Hal_LockSafetyEndinit(void);
extern void     Hal_WriteCpuOtar(uint8_t core, uint8_t blk, uint32_t val);
extern void     Hal_WriteCpuOmask(uint8_t core, uint8_t blk, uint32_t val);
extern void     Hal_WriteCpuRabr(uint8_t core, uint8_t blk, uint32_t val);
extern void     Hal_WriteCpuOsel(uint8_t core, uint32_t mask);
extern void     Hal_WriteScuOvcEnable(uint32_t mask);
extern void     Hal_WriteScuOvcCon(uint32_t val);
extern void     Hal_SyncInstructionAndData(void); /* __dsync(); __isync(); */

/* 校验块大小是否为合法的 2 的幂（32B ~ 128KB）且首地址自然对齐 */
static int Cal_ValidateBlock(const CalBlock_t *b)
{
    if (b->block_size < 32u || b->block_size > 131072u) return -1;
    if ((b->block_size & (b->block_size - 1u)) != 0u)   return -2;
    if ((b->flash_base & (b->block_size - 1u)) != 0u)   return -3;
    if ((b->ram_base   & (b->block_size - 1u)) != 0u)   return -4;
    return 0;
}

/* 计算 OMASK[16:5]：32B -> 0xFFF, 64KB -> 0x800, 128KB -> 0x000 */
static uint32_t Cal_CalcOmaskReg(uint32_t block_size)
{
    uint32_t omask12 = (4096u - (block_size >> 5u)) & 0xFFFu;
    return (omask12 << 5u);
}

/* 拷贝参考页（Flash）到工作页（非缓存 RAM），供上电初始化与 COPY_CAL_PAGE 调用 */
void Cal_CopyRefToWorkPage(void)
{
    for (size_t i = 0; i < VZC1_CAL_BLOCK_CNT; i++) {
        /* 使用 0xA... 非缓存 Flash 镜像读源，写往 0xB... 非缓存 RAM 镜像 */
        const void *src = (const void *)(g_Vzc1CalBlocks[i].flash_base | 0x20000000u);
        void       *dst = (void *)(g_Vzc1CalBlocks[i].ram_base);
        memcpy(dst, src, g_Vzc1CalBlocks[i].block_size);
    }
    Hal_SyncInstructionAndData();
}

/* 上电初始化：校验对齐 -> 拷 Flash 到 RAM -> 写全部核 OTAR/OMASK/RABR -> 开 OVCENABLE */
int Cal_OverlayInit(void)
{
    uint32_t osel_mask = 0u;

    for (size_t i = 0; i < VZC1_CAL_BLOCK_CNT; i++) {
        if (Cal_ValidateBlock(&g_Vzc1CalBlocks[i]) != 0) {
            return -1; /* 拒绝配置未对齐块，防止覆盖邻近代码/常量 */
        }
        osel_mask |= (1u << i);
    }

    /* 1. 切页前必须先用 Flash 默认值初始化 RAM 工作页（前提：EMEM 时钟与 ECC 已初始化） */
    Cal_CopyRefToWorkPage();

    /* 2. 为每一个会访问标定数据的核写入相同的块配置 */
    for (uint8_t core = 0; core < VZC1_NUM_CORES; core++) {
        for (uint8_t k = 0; k < (uint8_t)VZC1_CAL_BLOCK_CNT; k++) {
            const CalBlock_t *b = &g_Vzc1CalBlocks[k];
            uint32_t otar_val  = (b->flash_base & 0x0FFFFFE0u);               /* TBASE[27:5] */
            uint32_t omask_val = Cal_CalcOmaskReg(b->block_size);             /* OMASK[16:5] */
            uint32_t rabr_val  = (b->ram_base & 0x003FFFE0u)                  /* OBASE[21:5] */
                               | (((uint32_t)(b->omem_sel & 0xFu)) << 24u);   /* OMEM[27:24] */
            /* 注意：此处 OVEN[31] 暂置 0，交由后续 SCU_OVCCON.OVSTRT 统一同步激活 */

            Hal_WriteCpuOtar(core, k, otar_val);
            Hal_WriteCpuOmask(core, k, omask_val);
            Hal_WriteCpuRabr(core, k, rabr_val);
        }
        Hal_WriteCpuOsel(core, osel_mask);
    }

    /* 3. 开启全局 SCU_OVCENABLE（写保护 SV,SE,P0 -> 必须解 Safety Endinit！） */
    Hal_UnlockSafetyEndinit();
    Hal_WriteScuOvcEnable(0x07u); /* 使能 CPU0 | CPU1 | CPU2 */
    Hal_LockSafetyEndinit();

    return 0;
}

/* 供 XCP SET_CAL_PAGE (0xEB) 回调调用：多核原子切页并使 D-Cache 失效 */
void Cal_SetEcuPage(uint8_t page)
{
    /* SCU_OVCCON 位域：CSEL[5:0], OVSTRT[16], OVSTP[17], DCINVAL[18] */
    const uint32_t csel_all  = 0x00000007u; /* CPU0 + CPU1 + CPU2 */
    const uint32_t dcinval   = (1u << 18u); /* 清空旧缓存，彻底避免读到老数据！ */
    const uint32_t ovstrt    = (1u << 16u);
    const uint32_t ovstp     = (1u << 17u);

    /* SCU_OVCCON 写保护为 SV,P0，运行态无需频繁解锁 Safety Endinit */
    if (page == VZC1_PAGE_WRK_RAM) {
        Hal_WriteScuOvcCon(csel_all | ovstrt | dcinval);
    } else {
        Hal_WriteScuOvcCon(csel_all | ovstp | dcinval);
    }
    Hal_SyncInstructionAndData();
}
