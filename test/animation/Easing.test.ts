import { describe, expect, it } from 'vitest';
import { EasingFunction, evaluateEasing } from '../../src/animation/easing';

describe('evaluateEasing', () => {
  it('线性缓动应返回原进度', () => {
    expect(evaluateEasing(EasingFunction.LINEAR, 0.25)).toBeCloseTo(0.25, 5);
  });

  it('三次缓动应正确计算', () => {
    expect(evaluateEasing(EasingFunction.EASE_IN_CUBIC, 0.5)).toBeCloseTo(0.125, 5);
    expect(evaluateEasing(EasingFunction.EASE_OUT_CUBIC, 0.5)).toBeCloseTo(0.875, 5);
    expect(evaluateEasing(EasingFunction.EASE_IN_OUT_CUBIC, 0.25)).toBeCloseTo(0.0625, 5);
    expect(evaluateEasing(EasingFunction.EASE_IN_OUT_CUBIC, 0.75)).toBeCloseTo(0.9375, 5);
  });

  it('弹性缓动应在端点返回 0 与 1', () => {
    expect(evaluateEasing(EasingFunction.ELASTIC, 0)).toBe(0);
    expect(evaluateEasing(EasingFunction.ELASTIC, 1)).toBe(1);
  });

  it('回退缓动应在端点返回 0 与 1', () => {
    const backEasings = [
      EasingFunction.BACK_IN,
      EasingFunction.BACK_OUT,
      EasingFunction.BACK_IN_OUT,
    ];

    for (const easing of backEasings) {
      expect(evaluateEasing(easing, 0)).toBeCloseTo(0, 5);
      expect(evaluateEasing(easing, 1)).toBeCloseTo(1, 5);
    }
  });

  it('弹跳缓动应在端点返回 0 与 1', () => {
    expect(evaluateEasing(EasingFunction.BOUNCE, 0)).toBe(0);
    expect(evaluateEasing(EasingFunction.BOUNCE, 1)).toBeCloseTo(1, 5);
  });

  it('应将进度限制在 0 到 1', () => {
    expect(evaluateEasing(EasingFunction.LINEAR, -1)).toBe(0);
    expect(evaluateEasing(EasingFunction.LINEAR, 2)).toBe(1);
  });
});
