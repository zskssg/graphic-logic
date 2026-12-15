import { describe, expect, it } from 'vitest';
import { matchesCron, nextCronTime, parseCronExpression } from '../../../src/logic/process/cron';

describe('Cron', () => {
  describe('解析', () => {
    it('应解析通配符、范围与步长', () => {
      const fields = parseCronExpression('*/15 9-17 * * 1-5');

      expect(fields.minutes).toEqual([0, 15, 30, 45]);
      expect(fields.hours).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
      expect(fields.daysOfMonth).toHaveLength(31);
      expect(fields.months).toHaveLength(12);
      expect(fields.daysOfWeek).toEqual([1, 2, 3, 4, 5]);
    });

    it('应解析列表与区间步长', () => {
      const fields = parseCronExpression('10-20/2,30 * * * *');

      expect(fields.minutes).toEqual([10, 12, 14, 16, 18, 20, 30]);
    });

    it('应将 7 归一化为周日', () => {
      const fields = parseCronExpression('0 0 * * 7');

      expect(fields.daysOfWeek).toEqual([0]);
    });

    it('应将 ? 视为通配符', () => {
      const fields = parseCronExpression('0 0 ? * ?');

      expect(fields.daysOfMonth).toHaveLength(31);
      expect(fields.daysOfWeek).toEqual([0, 1, 2, 3, 4, 5, 6]);
    });

    it('非法表达式应抛错', () => {
      expect(() => parseCronExpression('* * * *')).toThrow(/5 fields/);
      expect(() => parseCronExpression('* * * * * *')).toThrow(/5 fields/);
      expect(() => parseCronExpression('60 * * * *')).toThrow(/out of range/);
      expect(() => parseCronExpression('*/0 * * * *')).toThrow(/step/);
      expect(() => parseCronExpression('* * * * 8')).toThrow(/out of range/);
      expect(() => parseCronExpression('1-2-3 * * * *')).toThrow(/range/);
    });
  });

  describe('匹配', () => {
    it('应匹配分钟、小时与星期', () => {
      const monday = new Date(2026, 11, 14, 9, 30);

      expect(matchesCron('30 9 * * 1', monday)).toBe(true);
      expect(matchesCron('30 9 * * 0', monday)).toBe(false);
      expect(matchesCron('30 9 14 12 *', monday)).toBe(true);
      expect(matchesCron('0 9 * * *', monday)).toBe(false);
    });

    it('日期与星期同时受限时应满足其一', () => {
      const mondayNotFirst = new Date(2026, 11, 14, 0, 0);
      const firstNotMonday = new Date(2026, 11, 1, 0, 0);

      expect(matchesCron('0 0 1 * 1', mondayNotFirst)).toBe(true);
      expect(matchesCron('0 0 1 * 1', firstNotMonday)).toBe(true);
    });

    it('应支持用 7 表示周日', () => {
      const sunday = new Date(2026, 11, 13, 0, 0);

      expect(matchesCron('0 0 * * 7', sunday)).toBe(true);
      expect(matchesCron('0 0 * * 0', sunday)).toBe(true);
    });
  });

  describe('下一次执行时间', () => {
    it('应计算下一次午夜', () => {
      const next = nextCronTime('0 0 * * *', new Date(2026, 0, 1, 12, 0));

      expect(next.getFullYear()).toBe(2026);
      expect(next.getMonth()).toBe(0);
      expect(next.getDate()).toBe(2);
      expect(next.getHours()).toBe(0);
      expect(next.getMinutes()).toBe(0);
    });

    it('应计算下一个刻钟', () => {
      const next = nextCronTime('*/15 * * * *', new Date(2026, 0, 1, 12, 7, 30));

      expect(next.getHours()).toBe(12);
      expect(next.getMinutes()).toBe(15);
      expect(next.getSeconds()).toBe(0);
    });

    it('应跳过当前分钟', () => {
      const next = nextCronTime('* * * * *', new Date(2026, 0, 1, 12, 7, 30));

      expect(next.getHours()).toBe(12);
      expect(next.getMinutes()).toBe(8);
    });

    it('应支持闰年 2 月 29 日', () => {
      const next = nextCronTime('0 0 29 2 *', new Date(2025, 0, 1, 0, 0));

      expect(next.getFullYear()).toBe(2028);
      expect(next.getMonth()).toBe(1);
      expect(next.getDate()).toBe(29);
    });

    it('无匹配时间时应抛错', () => {
      expect(() => nextCronTime('0 0 31 2 *', new Date(2026, 0, 1, 0, 0))).toThrow(
        /No matching cron time/,
      );
    });

    it('无效起始时间应抛错', () => {
      expect(() => nextCronTime('* * * * *', new Date(Number.NaN))).toThrow(/Invalid from date/);
    });
  });
});
