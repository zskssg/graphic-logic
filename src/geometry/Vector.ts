import { Point } from './Point';

/** 二维向量类 */
export class Vector {
  /** x 分量 */
  public x: number;

  /** y 分量 */
  public y: number;

  /**
   * 创建二维向量
   * @param x x 分量
   * @param y y 分量
   */
  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }

  /**
   * 从两点创建向量
   * @param start 起点
   * @param end 终点
   * @returns 从起点指向终点的向量
   */
  public static fromPoints(start: Point, end: Point): Vector {
    return new Vector(end.x - start.x, end.y - start.y);
  }

  /**
   * 向量加法
   * @param other 另一个向量
   * @returns 新向量
   */
  public add(other: Vector): Vector {
    return new Vector(this.x + other.x, this.y + other.y);
  }

  /**
   * 向量减法
   * @param other 另一个向量
   * @returns 新向量
   */
  public subtract(other: Vector): Vector {
    return new Vector(this.x - other.x, this.y - other.y);
  }

  /**
   * 向量缩放
   * @param factor 缩放系数
   * @returns 新向量
   */
  public scale(factor: number): Vector {
    return new Vector(this.x * factor, this.y * factor);
  }

  /**
   * 点积
   * @param other 另一个向量
   * @returns 点积结果
   */
  public dot(other: Vector): number {
    return this.x * other.x + this.y * other.y;
  }

  /**
   * 叉积（二维叉积的标量结果）
   * @param other 另一个向量
   * @returns 叉积结果
   */
  public cross(other: Vector): number {
    return this.x * other.y - this.y * other.x;
  }

  /**
   * 获取长度
   * @returns 向量长度
   */
  public length(): number {
    return Math.sqrt(this.lengthSquared());
  }

  /**
   * 获取长度的平方
   * @returns 长度平方
   */
  public lengthSquared(): number {
    return this.x * this.x + this.y * this.y;
  }

  /**
   * 归一化向量
   * @returns 单位向量，零向量返回零向量
   */
  public normalize(): Vector {
    const length = this.length();
    if (length === 0) {
      return new Vector(0, 0);
    }
    return new Vector(this.x / length, this.y / length);
  }

  /**
   * 旋转向量
   * @param radians 旋转弧度
   * @returns 新向量
   */
  public rotate(radians: number): Vector {
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return new Vector(this.x * cos - this.y * sin, this.x * sin + this.y * cos);
  }

  /**
   * 计算到另一个向量的有符号夹角
   * @param other 另一个向量
   * @returns 弧度，零向量返回 0
   */
  public angleTo(other: Vector): number {
    if (this.length() === 0 || other.length() === 0) {
      return 0;
    }
    return Math.atan2(this.cross(other), this.dot(other));
  }

  /**
   * 克隆向量
   * @returns 新向量
   */
  public clone(): Vector {
    return new Vector(this.x, this.y);
  }

  /**
   * 转换为点
   * @returns 新的 Point 实例
   */
  public toPoint(): Point {
    return new Point(this.x, this.y);
  }

  /**
   * 转换为字符串
   * @returns 字符串表示
   */
  public toString(): string {
    return `Vector(${this.x}, ${this.y})`;
  }
}
