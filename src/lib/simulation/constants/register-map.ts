/**
 * 8051寄存器映射系统
 * 
 * 定义完整的8051寄存器地址映射和访问接口
 * 包括SFR、位寻址区域、工作寄存器等
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { MemoryAddress, Register8, BitAddress } from '../../../types/cpu-types';

// ============================================================================
// 特殊功能寄存器 (SFR) 映射
// ============================================================================

/** 8051特殊功能寄存器地址映射 */
export const SFR_ADDRESSES = {
  // 核心寄存器
  ACC: 0xE0,    // 累加器
  B: 0xF0,      // B寄存器
  SP: 0x81,     // 堆栈指针
  DPL: 0x82,    // 数据指针低位
  DPH: 0x83,    // 数据指针高位
  PSW: 0xD0,    // 程序状态字
  
  // 端口寄存器
  P0: 0x80,     // 端口0
  P1: 0x90,     // 端口1
  P2: 0xA0,     // 端口2
  P3: 0xB0,     // 端口3
  
  // 定时器/计数器相关
  TCON: 0x88,   // 定时器控制寄存器
  TMOD: 0x89,   // 定时器模式寄存器
  TL0: 0x8A,    // 定时器0低8位
  TL1: 0x8B,    // 定时器1低8位
  TH0: 0x8C,    // 定时器0高8位
  TH1: 0x8D,    // 定时器1高8位
  
  // 串行通信相关
  SCON: 0x98,   // 串口控制寄存器
  SBUF: 0x99,   // 串口缓冲寄存器
  
  // 中断相关
  IE: 0xA8,     // 中断允许寄存器
  IP: 0xB8,     // 中断优先级寄存器
  
  // 电源控制
  PCON: 0x87    // 电源控制寄存器
} as const;

/** SFR地址到名称的反向映射 */
export const SFR_ADDRESS_TO_NAME: ReadonlyMap<MemoryAddress, string> = new Map([
  [0xE0, 'ACC'], [0xF0, 'B'], [0x81, 'SP'], [0x82, 'DPL'], [0x83, 'DPH'], [0xD0, 'PSW'],
  [0x80, 'P0'], [0x90, 'P1'], [0xA0, 'P2'], [0xB0, 'P3'],
  [0x88, 'TCON'], [0x89, 'TMOD'], [0x8A, 'TL0'], [0x8B, 'TL1'], [0x8C, 'TH0'], [0x8D, 'TH1'],
  [0x98, 'SCON'], [0x99, 'SBUF'],
  [0xA8, 'IE'], [0xB8, 'IP'],
  [0x87, 'PCON']
]);

/** SFR名称到地址的映射 */
export const SFR_NAME_TO_ADDRESS: ReadonlyMap<string, MemoryAddress> = new Map([
  ['ACC', 0xE0], ['B', 0xF0], ['SP', 0x81], ['DPL', 0x82], ['DPH', 0x83], ['PSW', 0xD0],
  ['P0', 0x80], ['P1', 0x90], ['P2', 0xA0], ['P3', 0xB0],
  ['TCON', 0x88], ['TMOD', 0x89], ['TL0', 0x8A], ['TL1', 0x8B], ['TH0', 0x8C], ['TH1', 0x8D],
  ['SCON', 0x98], ['SBUF', 0x99],
  ['IE', 0xA8], ['IP', 0xB8],
  ['PCON', 0x87]
]);

// ============================================================================
// 工作寄存器组映射
// ============================================================================

/** 寄存器组基址映射 */
export const REGISTER_BANK_BASE = {
  BANK_0: 0x00,  // 第0组: 0x00-0x07
  BANK_1: 0x08,  // 第1组: 0x08-0x0F
  BANK_2: 0x10,  // 第2组: 0x10-0x17
  BANK_3: 0x18   // 第3组: 0x18-0x1F
} as const;

/** 获取指定寄存器组中寄存器的地址 */
export function getRegisterAddress(bank: 0 | 1 | 2 | 3, register: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7): MemoryAddress {
  const bases = [
    REGISTER_BANK_BASE.BANK_0,
    REGISTER_BANK_BASE.BANK_1, 
    REGISTER_BANK_BASE.BANK_2,
    REGISTER_BANK_BASE.BANK_3
  ];
  return bases[bank] + register;
}

// ============================================================================
// 位寻址映射
// ============================================================================

/** 位寻址区域定义 */
export const BIT_ADDRESSABLE_AREAS = {
  // 位寻址RAM区域: 0x20-0x2F (128位: 0x00-0x7F)
  RAM_START: 0x20,
  RAM_END: 0x2F,
  RAM_BIT_START: 0x00,
  RAM_BIT_END: 0x7F,
  
  // 位寻址SFR区域 (128位: 0x80-0xFF)
  SFR_BIT_START: 0x80,
  SFR_BIT_END: 0xFF
} as const;

/** 位寻址SFR寄存器映射 */
export const BIT_ADDRESSABLE_SFR_MAP: ReadonlyMap<MemoryAddress, {
  name: string;
  bitNames: ReadonlyArray<string>;
}> = new Map([
  [0x80, { // P0
    name: 'P0',
    bitNames: ['P0.0', 'P0.1', 'P0.2', 'P0.3', 'P0.4', 'P0.5', 'P0.6', 'P0.7']
  }],
  [0x88, { // TCON  
    name: 'TCON',
    bitNames: ['IT0', 'IE0', 'IT1', 'IE1', 'TR0', 'TF0', 'TR1', 'TF1']
  }],
  [0x90, { // P1
    name: 'P1', 
    bitNames: ['P1.0', 'P1.1', 'P1.2', 'P1.3', 'P1.4', 'P1.5', 'P1.6', 'P1.7']
  }],
  [0x98, { // SCON
    name: 'SCON',
    bitNames: ['RI', 'TI', 'RB8', 'TB8', 'REN', 'SM2', 'SM1', 'SM0']
  }],
  [0xA0, { // P2
    name: 'P2',
    bitNames: ['P2.0', 'P2.1', 'P2.2', 'P2.3', 'P2.4', 'P2.5', 'P2.6', 'P2.7']
  }],
  [0xA8, { // IE
    name: 'IE',
    bitNames: ['EX0', 'ET0', 'EX1', 'ET1', 'ES', 'ET2', '', 'EA']
  }],
  [0xB0, { // P3
    name: 'P3',
    bitNames: ['P3.0/RXD', 'P3.1/TXD', 'P3.2/INT0', 'P3.3/INT1', 'P3.4/T0', 'P3.5/T1', 'P3.6/WR', 'P3.7/RD']
  }],
  [0xB8, { // IP
    name: 'IP', 
    bitNames: ['PX0', 'PT0', 'PX1', 'PT1', 'PS', 'PT2', '', '']
  }],
  [0xD0, { // PSW
    name: 'PSW',
    bitNames: ['P', 'F1', 'OV', 'RS0', 'RS1', 'F0', 'AC', 'CY']
  }],
  [0xE0, { // ACC
    name: 'ACC',
    bitNames: ['ACC.0', 'ACC.1', 'ACC.2', 'ACC.3', 'ACC.4', 'ACC.5', 'ACC.6', 'ACC.7']
  }],
  [0xF0, { // B
    name: 'B',
    bitNames: ['B.0', 'B.1', 'B.2', 'B.3', 'B.4', 'B.5', 'B.6', 'B.7']
  }]
]);

/** 位地址到字节地址和位位置的映射 */
export function bitAddressToByteInfo(bitAddr: BitAddress): {
  byteAddress: MemoryAddress;
  bitPosition: number;
  isRAM: boolean;
  isSFR: boolean;
} {
  if (bitAddr >= 0x00 && bitAddr <= 0x7F) {
    // 位寻址RAM区域
    const byteOffset = Math.floor(bitAddr / 8);
    return {
      byteAddress: 0x20 + byteOffset,
      bitPosition: bitAddr % 8,
      isRAM: true,
      isSFR: false
    };
  } else if (bitAddr >= 0x80 && bitAddr <= 0xFF) {
    // 位寻址SFR区域 - 8051中SFR位地址直接对应字节地址
    const byteAddress = bitAddr & 0xF8; // 清除低3位得到字节地址
    const bitPosition = bitAddr & 0x07; // 低3位为位偏移
    return {
      byteAddress,
      bitPosition,
      isRAM: false,
      isSFR: true
    };
  }
  
  throw new Error(`无效的位地址: 0x${bitAddr.toString(16).toUpperCase()}`);
}

/** 字节地址和位位置到位地址的映射 */
export function byteInfoToBitAddress(byteAddress: MemoryAddress, bitPosition: number): BitAddress {
  if (bitPosition < 0 || bitPosition > 7) {
    throw new Error(`位位置超出范围: ${bitPosition}`);
  }
  
  if (byteAddress >= 0x20 && byteAddress <= 0x2F) {
    // 位寻址RAM区域
    return (byteAddress - 0x20) * 8 + bitPosition;
  } else if (BIT_ADDRESSABLE_SFR_MAP.has(byteAddress)) {
    // 位寻址SFR区域 - 8051的SFR位地址直接对应字节地址+位偏移
    return byteAddress + bitPosition;
  }
  
  throw new Error(`地址0x${byteAddress.toString(16).toUpperCase()}不支持位寻址`);
}

// ============================================================================
// 寄存器访问工具函数
// ============================================================================

/** 检查地址是否为SFR */
export function isSFRAddress(address: MemoryAddress): boolean {
  return address >= 0x80 && address <= 0xFF;
}

/** 检查地址是否支持位寻址 */
export function isBitAddressable(address: MemoryAddress): boolean {
  return (address >= 0x20 && address <= 0x2F) || BIT_ADDRESSABLE_SFR_MAP.has(address);
}

/** 获取SFR寄存器名称 */
export function getSFRName(address: MemoryAddress): string | null {
  return SFR_ADDRESS_TO_NAME.get(address) ?? null;
}

/** 获取SFR寄存器地址 */
export function getSFRAddress(name: string): MemoryAddress | null {
  return SFR_NAME_TO_ADDRESS.get(name) ?? null;
}

/** 获取位寻址寄存器的位名称 */
export function getBitName(bitAddress: BitAddress): string | null {
  try {
    const { byteAddress, bitPosition, isSFR } = bitAddressToByteInfo(bitAddress);
    
    if (isSFR) {
      const sfrInfo = BIT_ADDRESSABLE_SFR_MAP.get(byteAddress);
      if (sfrInfo && sfrInfo.bitNames[bitPosition]) {
        return sfrInfo.bitNames[bitPosition];
      }
    }
    
    // 对于RAM区域或没有特殊名称的位，返回通用格式
    return `${getSFRName(byteAddress) || `0x${byteAddress.toString(16).toUpperCase()}`}.${bitPosition}`;
  } catch {
    return null;
  }
}

/** 解析位地址字符串 (例如: "P1.5", "ACC.3", "20H.2") */
export function parseBitAddress(bitAddressStr: string): BitAddress | null {
  // 匹配格式: "寄存器名.位号" 或 "地址.位号"
  const match = bitAddressStr.match(/^([A-Za-z0-9]+H?)\.([0-7])$/);
  if (!match) return null;
  
  const [, registerPart, bitStr] = match;
  const bitPosition = parseInt(bitStr, 10);
  
  // 尝试作为寄存器名解析
  const sfrAddress = getSFRAddress(registerPart.toUpperCase());
  if (sfrAddress !== null) {
    try {
      return byteInfoToBitAddress(sfrAddress, bitPosition);
    } catch {
      return null;
    }
  }
  
  // 尝试作为16进制地址解析
  const hexMatch = registerPart.match(/^([0-9A-Fa-f]+)H?$/);
  if (hexMatch) {
    const address = parseInt(hexMatch[1], 16);
    try {
      return byteInfoToBitAddress(address, bitPosition);
    } catch {
      return null;
    }
  }
  
  return null;
}

// ============================================================================
// 寄存器初始化值
// ============================================================================

/** 8051复位后的寄存器初始值 */
export const RESET_VALUES: ReadonlyMap<MemoryAddress, Register8> = new Map([
  // 核心寄存器复位值
  [SFR_ADDRESSES.SP, 0x07],     // 堆栈指针指向0x07
  [SFR_ADDRESSES.PSW, 0x00],    // 程序状态字清零
  [SFR_ADDRESSES.ACC, 0x00],    // 累加器清零
  [SFR_ADDRESSES.B, 0x00],      // B寄存器清零
  [SFR_ADDRESSES.DPL, 0x00],    // 数据指针清零
  [SFR_ADDRESSES.DPH, 0x00],
  
  // 端口寄存器复位值 (默认为高阻态，读取为0xFF)
  [SFR_ADDRESSES.P0, 0xFF],
  [SFR_ADDRESSES.P1, 0xFF], 
  [SFR_ADDRESSES.P2, 0xFF],
  [SFR_ADDRESSES.P3, 0xFF],
  
  // 定时器相关寄存器
  [SFR_ADDRESSES.TCON, 0x00],
  [SFR_ADDRESSES.TMOD, 0x00],
  [SFR_ADDRESSES.TL0, 0x00],
  [SFR_ADDRESSES.TL1, 0x00],
  [SFR_ADDRESSES.TH0, 0x00],
  [SFR_ADDRESSES.TH1, 0x00],
  
  // 串口相关寄存器
  [SFR_ADDRESSES.SCON, 0x00],
  [SFR_ADDRESSES.SBUF, 0x00],
  
  // 中断相关寄存器
  [SFR_ADDRESSES.IE, 0x00],     // 所有中断禁用
  [SFR_ADDRESSES.IP, 0x00],     // 所有中断低优先级
  
  // 电源控制寄存器
  [SFR_ADDRESSES.PCON, 0x00]
]);

/** 获取寄存器复位值 */
export function getResetValue(address: MemoryAddress): Register8 {
  return RESET_VALUES.get(address) ?? 0x00;
}

/** 获取所有SFR的复位状态 */
export function getAllSFRResetValues(): Map<MemoryAddress, Register8> {
  const resetState = new Map<MemoryAddress, Register8>();
  
  // 设置已定义的复位值
  for (const [address, value] of RESET_VALUES) {
    resetState.set(address, value);
  }
  
  // 对于其他SFR地址，设置默认值0x00
  for (const address of SFR_ADDRESS_TO_NAME.keys()) {
    if (!resetState.has(address)) {
      resetState.set(address, 0x00);
    }
  }
  
  return resetState;
}

// ============================================================================
// 寄存器验证工具
// ============================================================================

/** 验证寄存器映射的完整性和一致性 */
export function validateRegisterMapping(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // 验证SFR双向映射一致性
  for (const [address, name] of SFR_ADDRESS_TO_NAME) {
    const reverseAddress = SFR_NAME_TO_ADDRESS.get(name);
    if (reverseAddress !== address) {
      errors.push(`SFR映射不一致: ${name} -> 0x${address.toString(16)} vs 0x${reverseAddress?.toString(16) || 'undefined'}`);
    }
  }
  
  // 验证位寻址映射
  for (const [address, info] of BIT_ADDRESSABLE_SFR_MAP) {
    if (!isSFRAddress(address)) {
      errors.push(`非SFR地址0x${address.toString(16)}被标记为位寻址`);
    }
    
    if (info.bitNames.length !== 8) {
      errors.push(`位寻址寄存器${info.name}的位名称数量不正确: ${info.bitNames.length}`);
    }
  }
  
  // 验证寄存器组地址不重叠
  const usedAddresses = new Set<number>();
  for (let bank = 0; bank < 4; bank++) {
    for (let reg = 0; reg < 8; reg++) {
      const address = getRegisterAddress(bank as 0|1|2|3, reg as 0|1|2|3|4|5|6|7);
      if (usedAddresses.has(address)) {
        errors.push(`寄存器地址冲突: 0x${address.toString(16)}`);
      }
      usedAddresses.add(address);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/** 获取寄存器映射统计信息 */
export function getRegisterMappingStats() {
  return {
    totalSFRs: SFR_ADDRESS_TO_NAME.size,
    bitAddressableSFRs: BIT_ADDRESSABLE_SFR_MAP.size,
    registerBanks: 4,
    workingRegistersPerBank: 8,
    totalWorkingRegisters: 32,
    bitAddressableRAMBytes: BIT_ADDRESSABLE_AREAS.RAM_END - BIT_ADDRESSABLE_AREAS.RAM_START + 1,
    bitAddressableRAMBits: BIT_ADDRESSABLE_AREAS.RAM_BIT_END - BIT_ADDRESSABLE_AREAS.RAM_BIT_START + 1,
    bitAddressableSFRBits: BIT_ADDRESSABLE_AREAS.SFR_BIT_END - BIT_ADDRESSABLE_AREAS.SFR_BIT_START + 1
  };
}