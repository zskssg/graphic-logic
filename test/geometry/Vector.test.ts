import { describe, expect, it } from 'vitest';
import { Point } from '../../src/geometry/Point';
import { Vector } from '../../src/geometry/Vector';

describe('Vector', () => {
  it('应支持从两点创建向量', () => {
    const vector = Vector.fromPoints(new Point(1, 2), new Point(4, 6));

    expect(vector.x).toBe(3);
    expect(vector.y).toBe(4);
  });

  it('应支持加法、减法与缩放', () => {
    const first = new Vector(1, 2);
    const second = new Vector(3, 5);

    expect(first.add(second)).toEqual(new Vector(4, 7));
    expect(first.subtract(second)).toEqual(new Vector(-2, -3));
    expect(first.scale(2)).toEqual(new Vector(2, 4));
  });

  it('应计算点积与叉积', () => {
    const first = new Vector(1, 2);
    const second = new Vector(3, 4);

    expect(first.dot(second)).toBe(11);
    expect(first.cross(second)).toBe(-2);
  });

  it('应计算长度与长度平方', () => {
    const vector = new Vector(3, 4);

    expect(vector.lengthSquared()).toBe(25);
    expect(vector.length()).toBeCloseTo(5, 5);
  });

  it('应归一化向量，零向量返回零向量', () => {
    expect(new Vector(3, 4).normalize()).toEqual(new Vector(0.6, 0.8));
    expect(new Vector(0, 0).normalize()).toEqual(new Vector(0, 0));
  });

  it('应支持旋转', () => {
    const rotated = new Vector(1, 0).rotate(Math.PI / 2);

    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.y).toBeCloseTo(1, 5);
  });

  it('应计算有符号夹角', () => {
    expect(new Vector(1, 0).angleTo(new Vector(0, 1))).toBeCloseTo(Math.PI / 2, 5);
    expect(new Vector(1, 0).angleTo(new Vector(0, -1))).toBeCloseTo(-Math.PI / 2, 5);
    expect(new Vector(0, 0).angleTo(new Vector(1, 0))).toBe(0);
  });

  it('应支持克隆与转换为点', () => {
    const vector = new Vector(2, 3);
    const clone = vector.clone();
    const point = vector.toPoint();

    expect(clone).toEqual(vector);
    expect(clone).not.toBe(vector);
    expect(point).toBeInstanceOf(Point);
    expect(point).toEqual(new Point(2, 3));
  });

  it('应输出字符串表示', () => {
    expect(new Vector(1, 2).toString()).toBe('Vector(1, 2)');
  });
});
