import { describe, expect, it } from 'vitest';
import { Point } from '../../src/geometry/Point';
import { Polygon } from '../../src/geometry/Polygon';

/**
 * 创建正方形
 * @returns 正方形多边形
 */
function createSquare(): Polygon {
  return new Polygon([new Point(0, 0), new Point(10, 0), new Point(10, 10), new Point(0, 10)]);
}

describe('Polygon', () => {
  it('应计算面积、周长与质心', () => {
    const square = createSquare();

    expect(square.area()).toBeCloseTo(100, 5);
    expect(square.perimeter()).toBeCloseTo(40, 5);
    expect(square.centroid()).toEqual(new Point(5, 5));
  });

  it('应判断点是否在多边形内，边界视为包含', () => {
    const square = createSquare();

    expect(square.contains(new Point(5, 5))).toBe(true);
    expect(square.contains(new Point(0, 5))).toBe(true);
    expect(square.contains(new Point(10, 10))).toBe(true);
    expect(square.contains(new Point(15, 5))).toBe(false);
  });

  it('应判断凸多边形', () => {
    const square = createSquare();
    const concave = new Polygon([
      new Point(0, 0),
      new Point(10, 0),
      new Point(10, 10),
      new Point(5, 5),
      new Point(0, 10),
    ]);

    expect(square.isConvex()).toBe(true);
    expect(concave.isConvex()).toBe(false);
  });

  it('应计算包围盒', () => {
    const boundingBox = createSquare().boundingBox();

    expect(boundingBox.x).toBe(0);
    expect(boundingBox.y).toBe(0);
    expect(boundingBox.width).toBe(10);
    expect(boundingBox.height).toBe(10);
  });

  it('退化多边形应返回确定结果', () => {
    const polygon = new Polygon([new Point(1, 1), new Point(5, 5)]);

    expect(polygon.area()).toBe(0);
    expect(polygon.perimeter()).toBe(0);
    expect(polygon.contains(new Point(3, 3))).toBe(false);
    expect(polygon.isConvex()).toBe(false);
    expect(polygon.centroid()).toEqual(new Point(3, 3));
    expect(polygon.boundingBox().width).toBe(4);
  });

  it('顶点 getter 应返回副本', () => {
    const square = createSquare();
    const points = square.points;
    points[0]!.x = 99;

    expect(square.points[0]?.x).toBe(0);
  });

  it('应支持克隆与字符串表示', () => {
    const square = createSquare();
    const clone = square.clone();

    expect(clone).not.toBe(square);
    expect(clone.points).toEqual(square.points);
    expect(square.toString()).toBe('Polygon(4 vertices)');
  });
});
