import { describe, expect, it } from 'vitest';
import { ArrowShapeGenerator } from '../../src/animation/generators/ArrowShapeGenerator';
import { PathShapeGenerator } from '../../src/animation/generators/PathShapeGenerator';
import { RoundedRectangleShapeGenerator } from '../../src/animation/generators/RoundedRectangleShapeGenerator';
import { BezierCurve } from '../../src/geometry/BezierCurve';
import { Point } from '../../src/geometry/Point';

describe('新增图形生成器', () => {
  describe('PathShapeGenerator', () => {
    it('应将贝塞尔曲线采样为指定点数', () => {
      const generator = new PathShapeGenerator(
        new BezierCurve([new Point(0, 0), new Point(10, 0)]),
        5,
      );
      const points = generator.generatePoints();

      expect(points).toHaveLength(5);
      expect(points[0]).toEqual(new Point(0, 0));
      expect(points[4]).toEqual(new Point(10, 0));
    });

    it('点数下限应为 2', () => {
      const generator = new PathShapeGenerator(
        new BezierCurve([new Point(0, 0), new Point(10, 0)]),
        1,
      );

      expect(generator.generatePoints()).toHaveLength(2);
    });

    it('包围盒应来自曲线', () => {
      const generator = new PathShapeGenerator(
        new BezierCurve([new Point(0, 0), new Point(10, 0)]),
        5,
      );
      const boundingBox = generator.getBoundingBox();

      expect(boundingBox.width).toBeCloseTo(10, 5);
      expect(boundingBox.height).toBeCloseTo(0, 5);
    });
  });

  describe('RoundedRectangleShapeGenerator', () => {
    it('半径为 0 时应生成矩形边界点', () => {
      const generator = new RoundedRectangleShapeGenerator(new Point(0, 0), 10, 10, 0, 8);
      const points = generator.generatePoints();
      const boundingBox = generator.getBoundingBox();

      expect(points).toHaveLength(8);
      expect(boundingBox.x).toBe(0);
      expect(boundingBox.y).toBe(0);
      expect(boundingBox.width).toBe(10);
      expect(boundingBox.height).toBe(10);
      for (const point of points) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(10);
        expect(point.y).toBeGreaterThanOrEqual(0);
        expect(point.y).toBeLessThanOrEqual(10);
      }
    });

    it('应支持圆角与每个圆角的采样段数', () => {
      const generator = new RoundedRectangleShapeGenerator(new Point(0, 0), 10, 10, 2, 16, 2);
      const points = generator.generatePoints();

      expect(points).toHaveLength(16);
      expect(points[0]).toEqual(new Point(2, 0));
      expect(generator.getBoundingBox().width).toBe(10);
    });

    it('负宽高应归一化为正尺寸', () => {
      const generator = new RoundedRectangleShapeGenerator(new Point(10, 10), -10, -10, 0, 8);
      const boundingBox = generator.getBoundingBox();

      expect(boundingBox.x).toBe(0);
      expect(boundingBox.y).toBe(0);
      expect(boundingBox.width).toBe(10);
      expect(boundingBox.height).toBe(10);
    });

    it('零尺寸应返回重复点', () => {
      const generator = new RoundedRectangleShapeGenerator(new Point(3, 4), 0, 0, 0, 6);
      const points = generator.generatePoints();

      expect(points).toHaveLength(6);
      for (const point of points) {
        expect(point).toEqual(new Point(3, 4));
      }
    });
  });

  describe('ArrowShapeGenerator', () => {
    it('应生成箭头轮廓并计算包围盒', () => {
      const generator = new ArrowShapeGenerator(new Point(0, 0), new Point(100, 0), {
        pointCount: 14,
        headLength: 20,
        headWidth: 20,
        shaftWidth: 8,
      });
      const points = generator.generatePoints();
      const boundingBox = generator.getBoundingBox();

      expect(points).toHaveLength(14);
      expect(boundingBox.x).toBe(0);
      expect(boundingBox.y).toBe(-10);
      expect(boundingBox.width).toBe(100);
      expect(boundingBox.height).toBe(20);
    });

    it('零长度箭头应返回重复起点', () => {
      const start = new Point(5, 6);
      const generator = new ArrowShapeGenerator(start, start.clone(), { pointCount: 10 });
      const points = generator.generatePoints();
      const boundingBox = generator.getBoundingBox();

      expect(points).toHaveLength(10);
      for (const point of points) {
        expect(point).toEqual(start);
      }
      expect(boundingBox.width).toBe(0);
      expect(boundingBox.height).toBe(0);
    });

    it('默认点数应为 20', () => {
      const generator = new ArrowShapeGenerator(new Point(0, 0), new Point(100, 0));

      expect(generator.generatePoints()).toHaveLength(20);
    });
  });
});
