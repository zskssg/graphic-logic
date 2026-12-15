import { Point } from './Point';
import { Rectangle } from './Rectangle';

/** 多边形类 */
export class Polygon {
  /** 顶点集合 */
  private vertices: Point[];

  /**
   * 创建多边形
   * @param points 顶点集合
   */
  constructor(points: Point[]) {
    this.vertices = points.map((point) => point.clone());
  }

  /**
   * 获取顶点副本
   * @returns 顶点数组
   */
  public get points(): Point[] {
    return this.vertices.map((point) => point.clone());
  }

  /**
   * 获取顶点数量
   * @returns 顶点数量
   */
  public get vertexCount(): number {
    return this.vertices.length;
  }

  /**
   * 计算面积
   * @returns 面积，少于 3 个顶点时返回 0
   */
  public area(): number {
    if (this.vertices.length < 3) {
      return 0;
    }

    let sum = 0;
    for (let index = 0; index < this.vertices.length; index++) {
      const current = this.vertices[index];
      const next = this.vertices[(index + 1) % this.vertices.length];
      if (!current || !next) {
        continue;
      }
      sum += current.x * next.y - next.x * current.y;
    }

    return Math.abs(sum) / 2;
  }

  /**
   * 计算周长
   * @returns 周长，少于 3 个顶点时返回 0
   */
  public perimeter(): number {
    if (this.vertices.length < 3) {
      return 0;
    }

    let sum = 0;
    for (let index = 0; index < this.vertices.length; index++) {
      const current = this.vertices[index];
      const next = this.vertices[(index + 1) % this.vertices.length];
      if (!current || !next) {
        continue;
      }
      sum += current.distanceTo(next);
    }

    return sum;
  }

  /**
   * 计算质心
   * @returns 质心，退化时返回顶点平均值
   */
  public centroid(): Point {
    const average = getAveragePoint(this.vertices);
    if (this.vertices.length < 3) {
      return average;
    }

    let area = 0;
    let centerX = 0;
    let centerY = 0;

    for (let index = 0; index < this.vertices.length; index++) {
      const current = this.vertices[index];
      const next = this.vertices[(index + 1) % this.vertices.length];
      if (!current || !next) {
        continue;
      }

      const cross = current.x * next.y - next.x * current.y;
      area += cross;
      centerX += (current.x + next.x) * cross;
      centerY += (current.y + next.y) * cross;
    }

    area /= 2;
    if (Math.abs(area) < 1e-9) {
      return average;
    }

    return new Point(centerX / (6 * area), centerY / (6 * area));
  }

  /**
   * 判断点是否在多边形内（边界视为包含）
   * @param point 要判断的点
   * @returns 是否在多边形内
   */
  public contains(point: Point): boolean {
    if (this.vertices.length < 3) {
      return false;
    }

    let inside = false;
    for (let index = 0; index < this.vertices.length; index++) {
      const previousIndex = (index + this.vertices.length - 1) % this.vertices.length;
      const current = this.vertices[index];
      const previous = this.vertices[previousIndex];
      if (!current || !previous) {
        continue;
      }

      if (isPointOnSegment(point, previous, current)) {
        return true;
      }

      const intersects =
        current.y > point.y !== previous.y > point.y &&
        point.x <
          ((previous.x - current.x) * (point.y - current.y)) / (previous.y - current.y) + current.x;

      if (intersects) {
        inside = !inside;
      }
    }

    return inside;
  }

  /**
   * 判断是否为凸多边形
   * @returns 是否为凸多边形
   */
  public isConvex(): boolean {
    if (this.vertices.length < 3) {
      return false;
    }

    let sign = 0;
    for (let index = 0; index < this.vertices.length; index++) {
      const first = this.vertices[index];
      const second = this.vertices[(index + 1) % this.vertices.length];
      const third = this.vertices[(index + 2) % this.vertices.length];
      if (!first || !second || !third) {
        continue;
      }

      const cross =
        (second.x - first.x) * (third.y - second.y) - (second.y - first.y) * (third.x - second.x);

      if (Math.abs(cross) < 1e-9) {
        continue;
      }

      const currentSign = cross > 0 ? 1 : -1;
      if (sign === 0) {
        sign = currentSign;
      } else if (sign !== currentSign) {
        return false;
      }
    }

    return true;
  }

  /**
   * 获取包围盒
   * @returns 包围多边形的矩形
   */
  public boundingBox(): Rectangle {
    return getPointBoundingBox(this.vertices);
  }

  /**
   * 克隆多边形
   * @returns 新的 Polygon 实例
   */
  public clone(): Polygon {
    return new Polygon(this.vertices);
  }

  /**
   * 转换为字符串
   * @returns 字符串表示
   */
  public toString(): string {
    return `Polygon(${this.vertices.length} vertices)`;
  }
}

/**
 * 判断点是否在线段上
 * @param point 点
 * @param start 线段起点
 * @param end 线段终点
 * @returns 是否在线段上
 */
function isPointOnSegment(point: Point, start: Point, end: Point): boolean {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return point.equals(start);
  }

  const cross = (point.y - start.y) * dx - (point.x - start.x) * dy;
  if (Math.abs(cross) > 1e-9) {
    return false;
  }

  const dot = (point.x - start.x) * dx + (point.y - start.y) * dy;
  return dot >= -1e-9 && dot <= lengthSquared + 1e-9;
}

/**
 * 计算顶点平均值
 * @param points 顶点集合
 * @returns 平均点
 */
function getAveragePoint(points: Point[]): Point {
  if (points.length === 0) {
    return new Point(0, 0);
  }

  let x = 0;
  let y = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
  }

  return new Point(x / points.length, y / points.length);
}

/**
 * 计算点集包围盒
 * @param points 点集
 * @returns 包围盒
 */
function getPointBoundingBox(points: Point[]): Rectangle {
  if (points.length === 0) {
    return new Rectangle(0, 0, 0, 0);
  }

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
