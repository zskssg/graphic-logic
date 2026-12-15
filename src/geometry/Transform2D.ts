import { Point } from './Point';
import { Vector } from './Vector';

/** 二维仿射变换矩阵 */
export class Transform2D {
  /**
   * 创建二维变换矩阵
   * @param a 矩阵 a
   * @param b 矩阵 b
   * @param c 矩阵 c
   * @param d 矩阵 d
   * @param e 平移 x
   * @param f 平移 y
   */
  constructor(
    public a: number,
    public b: number,
    public c: number,
    public d: number,
    public e: number,
    public f: number,
  ) {}

  /**
   * 创建单位矩阵
   * @returns 单位变换
   */
  public static identity(): Transform2D {
    return new Transform2D(1, 0, 0, 1, 0, 0);
  }

  /**
   * 创建平移变换
   * @param tx x 方向平移
   * @param ty y 方向平移
   * @returns 平移变换
   */
  public static translation(tx: number, ty: number): Transform2D {
    return new Transform2D(1, 0, 0, 1, tx, ty);
  }

  /**
   * 创建旋转变换
   * @param radians 旋转弧度
   * @returns 旋转变换
   */
  public static rotation(radians: number): Transform2D {
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return new Transform2D(cos, sin, -sin, cos, 0, 0);
  }

  /**
   * 创建缩放变换
   * @param sx x 方向缩放
   * @param sy y 方向缩放，默认与 sx 相同
   * @returns 缩放变换
   */
  public static scale(sx: number, sy: number = sx): Transform2D {
    return new Transform2D(sx, 0, 0, sy, 0, 0);
  }

  /**
   * 矩阵乘法（先应用 other，再应用当前变换）
   * @param other 另一个变换
   * @returns 新变换
   */
  public multiply(other: Transform2D): Transform2D {
    return new Transform2D(
      this.a * other.a + this.c * other.b,
      this.b * other.a + this.d * other.b,
      this.a * other.c + this.c * other.d,
      this.b * other.c + this.d * other.d,
      this.a * other.e + this.c * other.f + this.e,
      this.b * other.e + this.d * other.f + this.f,
    );
  }

  /**
   * 求逆变换
   * @returns 逆变换
   * @throws 当矩阵不可逆时抛出错误
   */
  public invert(): Transform2D {
    const determinant = this.a * this.d - this.b * this.c;
    if (Math.abs(determinant) < 1e-12) {
      throw new Error('Transform2D is not invertible');
    }

    const inverseDeterminant = 1 / determinant;
    return new Transform2D(
      this.d * inverseDeterminant,
      -this.b * inverseDeterminant,
      -this.c * inverseDeterminant,
      this.a * inverseDeterminant,
      (this.c * this.f - this.d * this.e) * inverseDeterminant,
      (this.b * this.e - this.a * this.f) * inverseDeterminant,
    );
  }

  /**
   * 应用变换到点
   * @param point 点
   * @returns 变换后的点
   */
  public apply(point: Point): Point {
    return new Point(
      this.a * point.x + this.c * point.y + this.e,
      this.b * point.x + this.d * point.y + this.f,
    );
  }

  /**
   * 应用变换到向量（忽略平移）
   * @param vector 向量
   * @returns 变换后的向量
   */
  public applyVector(vector: Vector): Vector {
    return new Vector(this.a * vector.x + this.c * vector.y, this.b * vector.x + this.d * vector.y);
  }

  /**
   * 转换为数组
   * @returns 矩阵数组
   */
  public toArray(): [number, number, number, number, number, number] {
    return [this.a, this.b, this.c, this.d, this.e, this.f];
  }

  /**
   * 克隆变换
   * @returns 新的 Transform2D 实例
   */
  public clone(): Transform2D {
    return new Transform2D(this.a, this.b, this.c, this.d, this.e, this.f);
  }

  /**
   * 转换为字符串
   * @returns 字符串表示
   */
  public toString(): string {
    return `Transform2D(${this.a}, ${this.b}, ${this.c}, ${this.d}, ${this.e}, ${this.f})`;
  }
}
