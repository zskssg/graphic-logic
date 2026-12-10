import { Point } from '../../geometry/Point';
import { Rectangle } from '../../geometry/Rectangle';
import { ShapeGenerator as ShapeGeneratorInterface } from '../interfaces';

/**
 * 椭圆形图形生成器
 * 用于生成椭圆形排列的点集合
 * 支持不同的长轴和短轴
 */
export class EllipseShapeGenerator implements ShapeGeneratorInterface {
  /**
   * 构造函数
   * @param center 中心点坐标
   * @param radiusX X轴半径（长轴）
   * @param radiusY Y轴半径（短轴）
   * @param pointCount 点的数量
   * @param startAngle 起始角度（弧度）
   * @param endAngle 结束角度（弧度）
   * @param rotationAngle 旋转角度（弧度）
   */
  constructor(
    private center: Point,
    private radiusX: number,
    private radiusY: number,
    private pointCount: number = 64,
    private startAngle: number = 0,
    private endAngle: number = 2 * Math.PI,
    private rotationAngle: number = 0,
  ) {}

  /**
   * 生成椭圆形排列的点集合
   * @returns 椭圆形上均匀分布的点数组
   */
  public generatePoints(): Point[] {
    const points: Point[] = [];

    // 确保点数至少为2
    const safePointCount = Math.max(2, this.pointCount);

    // 计算角度间隔（整圆不使用 count - 1，避免首尾点重复）
    const span = this.endAngle - this.startAngle;
    const isFullCircle = Math.abs(span) >= 2 * Math.PI - 1e-9;
    const angleStep = span / (isFullCircle ? safePointCount : safePointCount - 1);

    // 计算旋转矩阵
    const cosRotation = Math.cos(this.rotationAngle);
    const sinRotation = Math.sin(this.rotationAngle);

    // 生成椭圆上的点
    for (let i = 0; i < safePointCount; i++) {
      const angle = this.startAngle + i * angleStep;

      // 生成椭圆上的点
      const x = this.center.x + this.radiusX * Math.cos(angle);
      const y = this.center.y + this.radiusY * Math.sin(angle);
      // 应用旋转
      const rotatedX =
        this.center.x + (x - this.center.x) * cosRotation - (y - this.center.y) * sinRotation;
      const rotatedY =
        this.center.y + (x - this.center.x) * sinRotation + (y - this.center.y) * cosRotation;

      points.push(new Point(rotatedX, rotatedY));
    }

    return points;
  }

  /**
   * 获取椭圆形的边界矩形
   * @returns 包围椭圆形的最小矩形
   */
  public getBoundingBox(): Rectangle {
    const points = this.generatePoints();
    if (points.length === 0) {
      return new Rectangle(this.center.x, this.center.y, 0, 0);
    }

    let minX = points[0]!.x;
    let maxX = points[0]!.x;
    let minY = points[0]!.y;
    let maxY = points[0]!.y;

    for (const point of points) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
    }

    return new Rectangle(minX, minY, maxX - minX, maxY - minY);
  }

  /**
   * 设置X轴半径
   * @param radiusX X轴半径
   */
  public setRadiusX(radiusX: number): void {
    this.radiusX = radiusX;
  }

  /**
   * 设置Y轴半径
   * @param radiusY Y轴半径
   */
  public setRadiusY(radiusY: number): void {
    this.radiusY = radiusY;
  }

  /**
   * 设置角度范围
   * @param startAngle 起始角度（弧度）
   * @param endAngle 结束角度（弧度）
   */
  public setAngleRange(startAngle: number, endAngle: number): void {
    this.startAngle = startAngle;
    this.endAngle = endAngle;
  }

  /**
   * 设置旋转角度
   * @param rotationAngle 旋转角度（弧度）
   */
  public setRotationAngle(rotationAngle: number): void {
    this.rotationAngle = rotationAngle;
  }

  /**
   * 设置点数
   * @param pointCount 点数
   */
  public setPointCount(pointCount: number): void {
    this.pointCount = Math.max(2, pointCount);
  }
}
