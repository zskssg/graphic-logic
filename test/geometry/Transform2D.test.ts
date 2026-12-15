import { describe, expect, it } from 'vitest';
import { Point } from '../../src/geometry/Point';
import { Transform2D } from '../../src/geometry/Transform2D';
import { Vector } from '../../src/geometry/Vector';

describe('Transform2D', () => {
  it('单位变换不应改变点', () => {
    expect(Transform2D.identity().apply(new Point(3, 4))).toEqual(new Point(3, 4));
  });

  it('应支持平移、旋转与缩放', () => {
    expect(Transform2D.translation(10, 20).apply(new Point(1, 2))).toEqual(new Point(11, 22));

    const rotated = Transform2D.rotation(Math.PI / 2).apply(new Point(1, 0));
    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.y).toBeCloseTo(1, 5);

    expect(Transform2D.scale(2, 3).apply(new Point(1, 1))).toEqual(new Point(2, 3));
  });

  it('矩阵乘法应先应用右侧变换', () => {
    const transform = Transform2D.translation(10, 0).multiply(Transform2D.scale(2, 2));

    expect(transform.apply(new Point(1, 1))).toEqual(new Point(12, 2));
  });

  it('逆变换应还原原始点', () => {
    const transform = Transform2D.translation(10, -5)
      .multiply(Transform2D.rotation(Math.PI / 3))
      .multiply(Transform2D.scale(2, 3));
    const point = new Point(4, 7);
    const restored = transform.invert().apply(transform.apply(point));

    expect(restored.x).toBeCloseTo(point.x, 5);
    expect(restored.y).toBeCloseTo(point.y, 5);
  });

  it('不可逆矩阵应抛错', () => {
    expect(() => Transform2D.scale(0, 0).invert()).toThrow(/not invertible/);
  });

  it('向量变换应忽略平移', () => {
    const transformed = Transform2D.translation(10, 20).applyVector(new Vector(1, 2));

    expect(transformed).toEqual(new Vector(1, 2));
  });

  it('应输出数组、克隆与字符串表示', () => {
    const transform = new Transform2D(1, 2, 3, 4, 5, 6);

    expect(transform.toArray()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(transform.clone()).toEqual(transform);
    expect(transform.clone()).not.toBe(transform);
    expect(transform.toString()).toBe('Transform2D(1, 2, 3, 4, 5, 6)');
  });
});
