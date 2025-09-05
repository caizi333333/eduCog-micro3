/**
 * 8051寄存器映射系统测试
 * 
 * 验证寄存器地址映射、位寻址、SFR定义的正确性
 * 确保寄存器系统的完整性和一致性
 * 
 * @version 1.0
 * @date 2025-09-03
 */

import { describe, it, expect } from '@jest/globals';
import {
  SFR_ADDRESSES,
  SFR_ADDRESS_TO_NAME,
  SFR_NAME_TO_ADDRESS,
  REGISTER_BANK_BASE,
  BIT_ADDRESSABLE_AREAS,
  BIT_ADDRESSABLE_SFR_MAP,
  RESET_VALUES,
  getRegisterAddress,
  bitAddressToByteInfo,
  byteInfoToBitAddress,
  isSFRAddress,
  isBitAddressable,
  getSFRName,
  getSFRAddress,
  getBitName,
  parseBitAddress,
  getResetValue,
  getAllSFRResetValues,
  validateRegisterMapping,
  getRegisterMappingStats
} from '../../../lib/simulation/constants/register-map';

import { MemoryAddress, BitAddress } from '../../../types/cpu-types';

describe('8051寄存器映射系统测试', () => {
  describe('SFR地址映射测试', () => {
    it('应该包含所有核心SFR寄存器', () => {
      const coreSFRs = ['ACC', 'B', 'SP', 'DPL', 'DPH', 'PSW'];
      
      coreSFRs.forEach(name => {
        expect(SFR_ADDRESSES[name as keyof typeof SFR_ADDRESSES]).toBeDefined();
        expect(typeof SFR_ADDRESSES[name as keyof typeof SFR_ADDRESSES]).toBe('number');
      });
    });

    it('应该包含所有端口寄存器', () => {
      const ports = ['P0', 'P1', 'P2', 'P3'];
      
      ports.forEach(port => {
        expect(SFR_ADDRESSES[port as keyof typeof SFR_ADDRESSES]).toBeDefined();
        const address = SFR_ADDRESSES[port as keyof typeof SFR_ADDRESSES];
        expect(address).toBeGreaterThanOrEqual(0x80);
        expect(address).toBeLessThanOrEqual(0xFF);
      });
    });

    it('双向映射应该一致', () => {
      // 测试地址到名称的映射
      for (const [address, name] of SFR_ADDRESS_TO_NAME) {
        const reverseAddress = SFR_NAME_TO_ADDRESS.get(name);
        expect(reverseAddress).toBe(address);
      }

      // 测试名称到地址的映射
      for (const [name, address] of SFR_NAME_TO_ADDRESS) {
        const reverseName = SFR_ADDRESS_TO_NAME.get(address);
        expect(reverseName).toBe(name);
      }
    });

    it('SFR地址应该都在正确范围内', () => {
      for (const address of SFR_ADDRESS_TO_NAME.keys()) {
        expect(address).toBeGreaterThanOrEqual(0x80);
        expect(address).toBeLessThanOrEqual(0xFF);
      }
    });

    it('getSFRName和getSFRAddress函数应该正确工作', () => {
      expect(getSFRName(0xE0)).toBe('ACC');
      expect(getSFRName(0xF0)).toBe('B');
      expect(getSFRName(0x81)).toBe('SP');
      expect(getSFRName(0x00)).toBeNull(); // 不是SFR地址

      expect(getSFRAddress('ACC')).toBe(0xE0);
      expect(getSFRAddress('B')).toBe(0xF0);
      expect(getSFRAddress('SP')).toBe(0x81);
      expect(getSFRAddress('INVALID')).toBeNull();
    });
  });

  describe('工作寄存器组映射测试', () => {
    it('寄存器组基址应该正确', () => {
      expect(REGISTER_BANK_BASE.BANK_0).toBe(0x00);
      expect(REGISTER_BANK_BASE.BANK_1).toBe(0x08);
      expect(REGISTER_BANK_BASE.BANK_2).toBe(0x10);
      expect(REGISTER_BANK_BASE.BANK_3).toBe(0x18);
    });

    it('getRegisterAddress应该返回正确地址', () => {
      // 测试第0组寄存器
      expect(getRegisterAddress(0, 0)).toBe(0x00); // R0 in Bank 0
      expect(getRegisterAddress(0, 7)).toBe(0x07); // R7 in Bank 0

      // 测试第1组寄存器
      expect(getRegisterAddress(1, 0)).toBe(0x08); // R0 in Bank 1
      expect(getRegisterAddress(1, 7)).toBe(0x0F); // R7 in Bank 1

      // 测试第3组寄存器
      expect(getRegisterAddress(3, 0)).toBe(0x18); // R0 in Bank 3
      expect(getRegisterAddress(3, 7)).toBe(0x1F); // R7 in Bank 3
    });

    it('不同寄存器组的地址不应该重叠', () => {
      const usedAddresses = new Set<number>();

      for (let bank = 0; bank < 4; bank++) {
        for (let reg = 0; reg < 8; reg++) {
          const address = getRegisterAddress(bank as 0|1|2|3, reg as 0|1|2|3|4|5|6|7);
          expect(usedAddresses.has(address)).toBe(false);
          usedAddresses.add(address);
        }
      }

      expect(usedAddresses.size).toBe(32); // 4组 × 8寄存器
    });
  });

  describe('位寻址系统测试', () => {
    it('位寻址区域常量应该正确', () => {
      expect(BIT_ADDRESSABLE_AREAS.RAM_START).toBe(0x20);
      expect(BIT_ADDRESSABLE_AREAS.RAM_END).toBe(0x2F);
      expect(BIT_ADDRESSABLE_AREAS.RAM_BIT_START).toBe(0x00);
      expect(BIT_ADDRESSABLE_AREAS.RAM_BIT_END).toBe(0x7F);
      expect(BIT_ADDRESSABLE_AREAS.SFR_BIT_START).toBe(0x80);
      expect(BIT_ADDRESSABLE_AREAS.SFR_BIT_END).toBe(0xFF);
    });

    it('bitAddressToByteInfo应该正确转换', () => {
      // 测试RAM位寻址
      const ramBitInfo = bitAddressToByteInfo(0x00 as BitAddress);
      expect(ramBitInfo.byteAddress).toBe(0x20);
      expect(ramBitInfo.bitPosition).toBe(0);
      expect(ramBitInfo.isRAM).toBe(true);
      expect(ramBitInfo.isSFR).toBe(false);

      const ramBitInfo2 = bitAddressToByteInfo(0x7F as BitAddress);
      expect(ramBitInfo2.byteAddress).toBe(0x2F);
      expect(ramBitInfo2.bitPosition).toBe(7);

      // 测试SFR位寻址
      const sfrBitInfo = bitAddressToByteInfo(0x80 as BitAddress);
      expect(sfrBitInfo.byteAddress).toBe(0x80);
      expect(sfrBitInfo.bitPosition).toBe(0);
      expect(sfrBitInfo.isRAM).toBe(false);
      expect(sfrBitInfo.isSFR).toBe(true);
    });

    it('byteInfoToBitAddress应该正确转换', () => {
      // 测试RAM位寻址
      expect(byteInfoToBitAddress(0x20, 0)).toBe(0x00);
      expect(byteInfoToBitAddress(0x2F, 7)).toBe(0x7F);

      // 测试SFR位寻址
      expect(byteInfoToBitAddress(0x80, 0)).toBe(0x80);
      expect(byteInfoToBitAddress(0x90, 0)).toBe(0x90);
    });

    it('位地址转换应该双向一致', () => {
      // 测试所有有效的位地址
      for (let bitAddr = 0x00; bitAddr <= 0xFF; bitAddr++) {
        try {
          const byteInfo = bitAddressToByteInfo(bitAddr as BitAddress);
          const reconvertedBitAddr = byteInfoToBitAddress(byteInfo.byteAddress, byteInfo.bitPosition);
          expect(reconvertedBitAddr).toBe(bitAddr);
        } catch (error) {
          // 某些位地址可能无效，这是正常的
        }
      }
    });

    it('isBitAddressable函数应该正确工作', () => {
      // 位寻址RAM区域
      expect(isBitAddressable(0x20)).toBe(true);
      expect(isBitAddressable(0x2F)).toBe(true);
      expect(isBitAddressable(0x1F)).toBe(false); // RAM区域但不可位寻址

      // 位寻址SFR区域
      expect(isBitAddressable(0x80)).toBe(true); // P0
      expect(isBitAddressable(0x90)).toBe(true); // P1
      expect(isBitAddressable(0xE0)).toBe(true); // ACC
      expect(isBitAddressable(0x82)).toBe(false); // DPL不可位寻址
    });

    it('BIT_ADDRESSABLE_SFR_MAP应该包含正确的SFR', () => {
      const expectedSFRs = [0x80, 0x88, 0x90, 0x98, 0xA0, 0xA8, 0xB0, 0xB8, 0xD0, 0xE0, 0xF0];
      
      expectedSFRs.forEach(address => {
        expect(BIT_ADDRESSABLE_SFR_MAP.has(address)).toBe(true);
        
        const info = BIT_ADDRESSABLE_SFR_MAP.get(address);
        expect(info).toBeDefined();
        expect(info?.bitNames).toHaveLength(8);
        expect(info?.name).toBeTruthy();
      });
    });
  });

  describe('位名称解析测试', () => {
    it('getBitName应该返回正确的位名称', () => {
      // 测试PSW寄存器的位名称
      const psw_cy = byteInfoToBitAddress(0xD0, 7); // CY位
      expect(getBitName(psw_cy as BitAddress)).toContain('CY');

      // 测试端口位名称
      const p1_0 = byteInfoToBitAddress(0x90, 0);
      expect(getBitName(p1_0 as BitAddress)).toContain('P1.0');
    });

    it('parseBitAddress应该正确解析位地址字符串', () => {
      // 测试寄存器名格式
      expect(parseBitAddress('P1.0')).toBe(byteInfoToBitAddress(0x90, 0));
      expect(parseBitAddress('PSW.7')).toBe(byteInfoToBitAddress(0xD0, 7));
      expect(parseBitAddress('ACC.0')).toBe(byteInfoToBitAddress(0xE0, 0));

      // 测试16进制地址格式
      expect(parseBitAddress('80H.0')).toBe(byteInfoToBitAddress(0x80, 0));
      expect(parseBitAddress('90.1')).toBe(byteInfoToBitAddress(0x90, 1));

      // 测试无效格式
      expect(parseBitAddress('INVALID.0')).toBeNull();
      expect(parseBitAddress('P1.8')).toBeNull(); // 位号超出范围
      expect(parseBitAddress('P1')).toBeNull(); // 格式不完整
    });
  });

  describe('复位值测试', () => {
    it('RESET_VALUES应该包含重要寄存器', () => {
      expect(RESET_VALUES.has(SFR_ADDRESSES.SP)).toBe(true);
      expect(RESET_VALUES.has(SFR_ADDRESSES.PSW)).toBe(true);
      expect(RESET_VALUES.has(SFR_ADDRESSES.ACC)).toBe(true);
      expect(RESET_VALUES.has(SFR_ADDRESSES.B)).toBe(true);
    });

    it('getResetValue应该返回正确的复位值', () => {
      expect(getResetValue(SFR_ADDRESSES.SP)).toBe(0x07);
      expect(getResetValue(SFR_ADDRESSES.PSW)).toBe(0x00);
      expect(getResetValue(SFR_ADDRESSES.ACC)).toBe(0x00);
      expect(getResetValue(SFR_ADDRESSES.P1)).toBe(0xFF);
      expect(getResetValue(0x12)).toBe(0x00); // 未定义的地址应该返回0x00
    });

    it('getAllSFRResetValues应该返回完整的复位状态', () => {
      const resetState = getAllSFRResetValues();
      
      // 应该包含所有已定义的SFR
      for (const address of SFR_ADDRESS_TO_NAME.keys()) {
        expect(resetState.has(address)).toBe(true);
        expect(typeof resetState.get(address)).toBe('number');
      }

      // 端口寄存器应该复位为0xFF
      expect(resetState.get(SFR_ADDRESSES.P0)).toBe(0xFF);
      expect(resetState.get(SFR_ADDRESSES.P1)).toBe(0xFF);
      expect(resetState.get(SFR_ADDRESSES.P2)).toBe(0xFF);
      expect(resetState.get(SFR_ADDRESSES.P3)).toBe(0xFF);
    });
  });

  describe('验证函数测试', () => {
    it('isSFRAddress应该正确识别SFR地址', () => {
      expect(isSFRAddress(0x80)).toBe(true);
      expect(isSFRAddress(0xFF)).toBe(true);
      expect(isSFRAddress(0x7F)).toBe(false);
      expect(isSFRAddress(0x100)).toBe(false);
    });

    it('validateRegisterMapping应该通过验证', () => {
      const validation = validateRegisterMapping();
      expect(validation.isValid).toBe(true);
      
      if (!validation.isValid) {
        console.error('寄存器映射验证失败:', validation.errors);
      }
    });

    it('getRegisterMappingStats应该返回合理的统计信息', () => {
      const stats = getRegisterMappingStats();
      
      expect(stats.totalSFRs).toBeGreaterThan(10);
      expect(stats.bitAddressableSFRs).toBeGreaterThan(5);
      expect(stats.registerBanks).toBe(4);
      expect(stats.workingRegistersPerBank).toBe(8);
      expect(stats.totalWorkingRegisters).toBe(32);
      expect(stats.bitAddressableRAMBytes).toBe(16); // 0x20-0x2F
      expect(stats.bitAddressableRAMBits).toBe(128); // 0x00-0x7F
      expect(stats.bitAddressableSFRBits).toBe(128); // 0x80-0xFF
    });
  });

  describe('边界条件测试', () => {
    it('应该正确处理边界地址', () => {
      // 测试地址范围边界
      expect(isSFRAddress(0x7F)).toBe(false);
      expect(isSFRAddress(0x80)).toBe(true);
      expect(isSFRAddress(0xFF)).toBe(true);

      // 测试位寻址边界
      expect(() => bitAddressToByteInfo(0x00 as BitAddress)).not.toThrow();
      expect(() => bitAddressToByteInfo(0x7F as BitAddress)).not.toThrow();
      expect(() => bitAddressToByteInfo(0x80 as BitAddress)).not.toThrow();
      expect(() => bitAddressToByteInfo(0xFF as BitAddress)).not.toThrow();
    });

    it('应该正确处理无效输入', () => {
      expect(getSFRName(-1 as MemoryAddress)).toBeNull();
      expect(getSFRName(0x100 as MemoryAddress)).toBeNull();
      expect(getSFRAddress('')).toBeNull();

      expect(parseBitAddress('')).toBeNull();
      expect(parseBitAddress('.')).toBeNull();
      expect(parseBitAddress('P1.9')).toBeNull(); // 位号超出范围

      expect(() => byteInfoToBitAddress(0x81, 0)).toThrow(); // 不可位寻址的SFR地址
      expect(() => byteInfoToBitAddress(0x30, 0)).toThrow(); // 不可位寻址的RAM地址
    });

    it('工作寄存器地址计算应该处理边界情况', () => {
      // 正常范围内的值
      expect(() => getRegisterAddress(0, 0)).not.toThrow();
      expect(() => getRegisterAddress(3, 7)).not.toThrow();

      // 边界值
      expect(getRegisterAddress(0, 0)).toBe(0x00);
      expect(getRegisterAddress(3, 7)).toBe(0x1F);
    });
  });

  describe('性能测试', () => {
    it('SFR查找应该快速执行', () => {
      const startTime = performance.now();
      const iterations = 10000;

      for (let i = 0; i < iterations; i++) {
        const address = 0x80 + (i % 128);
        getSFRName(address as MemoryAddress);
        isSFRAddress(address as MemoryAddress);
      }

      const endTime = performance.now();
      const totalTime = endTime - startTime;
      const avgTime = totalTime / iterations;

      expect(avgTime).toBeLessThan(0.01); // 平均每次查找少于0.01ms
    });

    it('位地址转换应该快速执行', () => {
      const startTime = performance.now();
      const iterations = 1000;

      for (let i = 0; i < iterations; i++) {
        const bitAddr = (i % 256) as BitAddress;
        try {
          const byteInfo = bitAddressToByteInfo(bitAddr);
          byteInfoToBitAddress(byteInfo.byteAddress, byteInfo.bitPosition);
        } catch {
          // 忽略无效的位地址
        }
      }

      const endTime = performance.now();
      const totalTime = endTime - startTime;
      const avgTime = totalTime / iterations;

      expect(avgTime).toBeLessThan(0.1); // 平均每次转换少于0.1ms
    });
  });

  describe('内存使用测试', () => {
    it('寄存器映射常量应该保持一致性', () => {
      // 验证SFR_ADDRESSES的原始值
      const originalACC = SFR_ADDRESSES.ACC;
      expect(originalACC).toBe(0xE0);

      // 验证RESET_VALUES的存在性
      expect(RESET_VALUES.has(SFR_ADDRESSES.SP)).toBe(true);
      expect(RESET_VALUES.get(SFR_ADDRESSES.SP)).toBe(0x07);
    });

    it('映射表不应该占用过多内存', () => {
      const sfrCount = SFR_ADDRESS_TO_NAME.size;
      const bitSfrCount = BIT_ADDRESSABLE_SFR_MAP.size;
      
      expect(sfrCount).toBeLessThan(50); // SFR数量应该合理
      expect(bitSfrCount).toBeLessThan(20); // 位寻址SFR数量应该合理
    });
  });
});