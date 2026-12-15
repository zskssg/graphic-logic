import { describe, expect, it } from 'vitest';
import { Ellipse } from '../../src/geometry/Ellipse';
import { Point } from '../../src/geometry/Point';

describe('Ellipse', () => {
  it('应计算面积与包围盒', () => {
    const ellipse = new Ellipse(new Point(0, 0), 4, 3);
    const boundingBox = ellipse.boundingBox();

    expect(ellipse.area).toBeCloseTo(12 * Math.PI, 5);
    expect(boundingBox.x).toBe(-4);
    expect(boundingBox.y).toBe(-3);
    expect(boundingBox.width).toBe(8);
    expect(boundingBox.height).toBe(6);
  });

  it('圆形的周长应接近 2πr', () => {
    const ellipse = new Ellipse(new Point(0, 0), 5, 5);

    expect(ellipse.perimeter).toBeCloseTo(10 * Math.PI, 3);
  });

  it('应判断点是否在椭圆内', () => {
    const ellipse = new Ellipse(new Point(0, 0), 4, 3);

    expect(ellipse.contains(new Point(0, 0))).toBe(true);
    expect(ellipse.contains(new Point(4, 0))).toBe(true);
    expect(ellipse.contains(new Point(0, 3))).toBe(true);
    expect(ellipse.contains(new Point(4, 3))).toBe(false);
  });

  it('负半径应归一化为正值', () => {
    const ellipse = new Ellipse(new Point(0, 0), -4, -3);

    expect(ellipse.radiusX).toBe(4);
    expect(ellipse.radiusY).toBe(3);
  });

  it('退化椭圆应返回确定结果', () => {
    const pointEllipse = new Ellipse(new Point(2, 3), 0, 0);
    const lineEllipse = new Ellipse(new Point(0, 0), 0, 3);

    expect(pointEllipse.area).toBe(0);
    expect(pointEllipse.perimeter).toBe(0);
    expect(pointEllipse.contains(new Point(2, 3))).toBe(true);
    expect(pointEllipse.contains(new Point(2, 4))).toBe(false);
    expect(lineEllipse.contains(new Point(0, 2))).toBe(true);
    expect(lineEllipse.contains(new Point(1, 2))).toBe(false);
  });

  it('应支持克隆与字符串表示', () => {
    const ellipse = new Ellipse(new Point(1, 2), 3, 4);
    const clone = ellipse.clone();

    expect(clone).not.toBe(ellipse);
    expect(clone.center).toEqual(ellipse.center);
    expect(ellipse.toString()).toBe('Ellipse(Point(1, 2), 3, 4)');
  });
});
