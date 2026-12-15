import { describe, expect, it } from 'vitest';
import { BezierCurve } from '../../src/geometry/BezierCurve';
import { Point } from '../../src/geometry/Point';

describe('BezierCurve', () => {
  it('线性贝塞尔应在参数中点返回中点', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(10, 0)]);

    expect(curve.pointAt(0.5)).toEqual(new Point(5, 0));
    expect(curve.pointAt(-1)).toEqual(new Point(0, 0));
    expect(curve.pointAt(2)).toEqual(new Point(10, 0));
  });

  it('二次贝塞尔应正确计算中点', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(5, 10), new Point(10, 0)]);

    expect(curve.pointAt(0.5)).toEqual(new Point(5, 5));
  });

  it('线性贝塞尔的切线应保持方向', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(10, 0)]);

    expect(curve.derivativeAt(0.5)).toEqual(new Point(10, 0));
  });

  it('应采样指定段数并包含首尾点', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(10, 0)]);
    const points = curve.toPoints(4);

    expect(points).toHaveLength(5);
    expect(points[0]).toEqual(new Point(0, 0));
    expect(points[4]).toEqual(new Point(10, 0));
  });

  it('应估算曲线长度', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(10, 0)]);

    expect(curve.length(32)).toBeCloseTo(10, 5);
  });

  it('应计算包围盒', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(5, 10), new Point(10, 0)]);
    const boundingBox = curve.boundingBox();

    expect(boundingBox.x).toBeCloseTo(0, 5);
    expect(boundingBox.y).toBeCloseTo(0, 5);
    expect(boundingBox.width).toBeCloseTo(10, 5);
    expect(boundingBox.height).toBeGreaterThan(0);
  });

  it('空曲线与单点曲线应返回确定结果', () => {
    const empty = new BezierCurve([]);
    const single = new BezierCurve([new Point(2, 3)]);

    expect(empty.pointAt(0.5)).toEqual(new Point(0, 0));
    expect(empty.toPoints(4)).toEqual([]);
    expect(empty.length()).toBe(0);
    expect(single.pointAt(0.5)).toEqual(new Point(2, 3));
    expect(single.toPoints(2)).toHaveLength(3);
    expect(single.length()).toBe(0);
  });

  it('控制点 getter 应返回副本', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(10, 0)]);
    const points = curve.points;
    points[0]!.x = 99;

    expect(curve.points[0]?.x).toBe(0);
  });

  it('应支持克隆与字符串表示', () => {
    const curve = new BezierCurve([new Point(0, 0), new Point(10, 0)]);
    const clone = curve.clone();

    expect(clone).not.toBe(curve);
    expect(clone.points).toEqual(curve.points);
    expect(curve.toString()).toBe('BezierCurve(2 control points)');
  });
});
