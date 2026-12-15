import { Point } from './Point';
import { Rectangle } from './Rectangle';

/** 贝塞尔曲线类 */
export class BezierCurve {
  /** 控制点集合 */
  private controlPoints: Point[];

  /**
   * 创建贝塞尔曲线
   * @param controlPoints 控制点集合
   */
  constructor(controlPoints: Point[]) {
    this.controlPoints = controlPoints.map((point) => point.clone());
  }

  /**
   * 获取控制点副本
   * @returns 控制点数组
   */
  public get points(): Point[] {
    return this.controlPoints.map((point) => point.clone());
  }

  /**
   * 计算指定位置的曲线点
   * @param t 参数，0 到 1
   * @returns 曲线点
   */
  public pointAt(t: number): Point {
    return evaluateBezierPoints(this.controlPoints, t);
  }

  /**
   * 计算指定位置的切线
   * @param t 参数，0 到 1
   * @returns 切线向量点
   */
  public derivativeAt(t: number): Point {
    if (this.controlPoints.length < 2) {
      return new Point(0, 0);
    }

    const degree = this.controlPoints.length - 1;
    const derivativePoints: Point[] = [];

    for (let index = 0; index < degree; index++) {
      const current = this.controlPoints[index];
      const next = this.controlPoints[index + 1];
      if (!current || !next) {
        continue;
      }
      derivativePoints.push(
        new Point((next.x - current.x) * degree, (next.y - current.y) * degree),
      );
    }

    return evaluateBezierPoints(derivativePoints, t);
  }

  /**
   * 将曲线采样为点集
   * @param segments 采样段数
   * @returns 点集，包含首尾点
   */
  public toPoints(segments: number): Point[] {
    if (this.controlPoints.length === 0) {
      return [];
    }

    const safeSegments = Math.max(1, Math.floor(segments));
    const points: Point[] = [];

    for (let index = 0; index <= safeSegments; index++) {
      points.push(this.pointAt(index / safeSegments));
    }

    return points;
  }

  /**
   * 估算曲线长度
   * @param segments 采样段数，默认 32
   * @returns 曲线长度
   */
  public length(segments: number = 32): number {
    const points = this.toPoints(segments);
    let total = 0;

    for (let index = 1; index < points.length; index++) {
      const previous = points[index - 1];
      const current = points[index];
      if (previous && current) {
        total += previous.distanceTo(current);
      }
    }

    return total;
  }

  /**
   * 获取包围盒（基于采样）
   * @returns 包围曲线的矩形
   */
  public boundingBox(): Rectangle {
    if (this.controlPoints.length === 0) {
      return new Rectangle(0, 0, 0, 0);
    }

    const points = this.toPoints(64);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const point of points) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    return new Rectangle(minX, minY, maxX - minX, maxY - minY);
  }

  /**
   * 克隆贝塞尔曲线
   * @returns 新的 BezierCurve 实例
   */
  public clone(): BezierCurve {
    return new BezierCurve(this.controlPoints);
  }

  /**
   * 转换为字符串
   * @returns 字符串表示
   */
  public toString(): string {
    return `BezierCurve(${this.controlPoints.length} control points)`;
  }
}

/**
 * 使用 de Casteljau 算法求贝塞尔曲线上的点
 * @param points 控制点
 * @param t 参数
 * @returns 曲线点
 */
function evaluateBezierPoints(points: Point[], t: number): Point {
  if (points.length === 0) {
    return new Point(0, 0);
  }

  const clamped = Math.min(1, Math.max(0, t));
  let current = points.map((point) => point.clone());

  while (current.length > 1) {
    const next: Point[] = [];

    for (let index = 0; index < current.length - 1; index++) {
      const start = current[index];
      const end = current[index + 1];
      if (!start || !end) {
        continue;
      }
      next.push(
        new Point(start.x + (end.x - start.x) * clamped, start.y + (end.y - start.y) * clamped),
      );
    }

    current = next;
  }

  return current[0]?.clone() ?? new Point(0, 0);
}
