import { BezierCurve } from '../../geometry/BezierCurve';
import { Point } from '../../geometry/Point';
import { Rectangle } from '../../geometry/Rectangle';
import { ShapeGenerator as ShapeGeneratorInterface } from '../interfaces';

/**
 * 路径图形生成器
 * 将贝塞尔曲线采样为点集
 */
export class PathShapeGenerator implements ShapeGeneratorInterface {
  /**
   * 构造函数
   * @param curve 贝塞尔曲线
   * @param pointCount 采样点数（至少 2）
   */
  constructor(
    private curve: BezierCurve,
    private pointCount: number = 32,
  ) {}

  /**
   * 生成曲线上的点集合
   * @returns 点集合
   */
  public generatePoints(): Point[] {
    const safePointCount = Math.max(
      2,
      Math.floor(Number.isFinite(this.pointCount) ? this.pointCount : 32),
    );
    return this.curve.toPoints(safePointCount - 1);
  }

  /**
   * 获取曲线包围盒
   * @returns 包围盒
   */
  public getBoundingBox(): Rectangle {
    return this.curve.boundingBox();
  }
}
