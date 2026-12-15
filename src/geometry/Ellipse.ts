import { Point } from './Point';
import { Rectangle } from './Rectangle';

/** 椭圆类 */
export class Ellipse {
  /** 中心点 */
  public center: Point;

  /** X 轴半径 */
  public radiusX: number;

  /** Y 轴半径 */
  public radiusY: number;

  /**
   * 创建椭圆
   * @param center 中心点
   * @param radiusX X 轴半径
   * @param radiusY Y 轴半径
   */
  constructor(center: Point, radiusX: number, radiusY: number) {
    this.center = center.clone();
    this.radiusX = Math.abs(radiusX);
    this.radiusY = Math.abs(radiusY);
  }

  /**
   * 获取面积
   * @returns 椭圆面积
   */
  public get area(): number {
    return Math.PI * this.radiusX * this.radiusY;
  }

  /**
   * 获取周长（Ramanujan 近似）
   * @returns 椭圆周长
   */
  public get perimeter(): number {
    const radiusSum = this.radiusX + this.radiusY;
    if (radiusSum === 0) {
      return 0;
    }

    const h = Math.pow(this.radiusX - this.radiusY, 2) / Math.pow(radiusSum, 2);
    return Math.PI * radiusSum * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  }

  /**
   * 判断点是否在椭圆内（边界视为包含）
   * @param point 要判断的点
   * @returns 是否在椭圆内
   */
  public contains(point: Point): boolean {
    if (this.radiusX === 0 && this.radiusY === 0) {
      return point.equals(this.center);
    }
    if (this.radiusX === 0) {
      return (
        Math.abs(point.x - this.center.x) <= 1e-9 &&
        Math.abs(point.y - this.center.y) <= this.radiusY + 1e-9
      );
    }
    if (this.radiusY === 0) {
      return (
        Math.abs(point.y - this.center.y) <= 1e-9 &&
        Math.abs(point.x - this.center.x) <= this.radiusX + 1e-9
      );
    }

    const normalizedX = (point.x - this.center.x) / this.radiusX;
    const normalizedY = (point.y - this.center.y) / this.radiusY;
    return normalizedX * normalizedX + normalizedY * normalizedY <= 1 + 1e-9;
  }

  /**
   * 获取包围盒
   * @returns 包围椭圆的矩形
   */
  public boundingBox(): Rectangle {
    return new Rectangle(
      this.center.x - this.radiusX,
      this.center.y - this.radiusY,
      this.radiusX * 2,
      this.radiusY * 2,
    );
  }

  /**
   * 克隆椭圆
   * @returns 新的 Ellipse 实例
   */
  public clone(): Ellipse {
    return new Ellipse(this.center, this.radiusX, this.radiusY);
  }

  /**
   * 转换为字符串
   * @returns 字符串表示
   */
  public toString(): string {
    return `Ellipse(${this.center}, ${this.radiusX}, ${this.radiusY})`;
  }
}
