import { Point } from '../../geometry/Point';
import { Rectangle } from '../../geometry/Rectangle';
import { ShapeGenerator as ShapeGeneratorInterface } from '../interfaces';
import { sampleClosedPolyline } from './polyline';

/**
 * 圆角矩形生成器
 * 支持自定义圆角半径与每个圆角的采样段数
 */
export class RoundedRectangleShapeGenerator implements ShapeGeneratorInterface {
  /**
   * 构造函数
   * @param topLeft 左上角
   * @param width 宽度
   * @param height 高度
   * @param radius 圆角半径
   * @param pointCount 采样点数（至少 4）
   * @param segmentsPerCorner 每个圆角的采样段数（至少 1）
   */
  constructor(
    private topLeft: Point,
    private width: number,
    private height: number,
    private radius: number = 0,
    private pointCount: number = 32,
    private segmentsPerCorner: number = 4,
  ) {}

  /**
   * 生成圆角矩形边界上的点
   * @returns 点集合
   */
  public generatePoints(): Point[] {
    const vertices = this.createVertices();
    const safePointCount = Math.max(
      4,
      Math.floor(Number.isFinite(this.pointCount) ? this.pointCount : 32),
    );
    return sampleClosedPolyline(vertices, safePointCount);
  }

  /**
   * 获取包围盒
   * @returns 包围盒
   */
  public getBoundingBox(): Rectangle {
    const rect = this.normalizeRect();
    return new Rectangle(rect.x, rect.y, rect.width, rect.height);
  }

  /**
   * 构建圆角矩形顶点
   * @returns 顶点集合
   */
  private createVertices(): Point[] {
    const rect = this.normalizeRect();
    const radius = Math.max(
      0,
      Math.min(
        Number.isFinite(this.radius) ? this.radius : 0,
        Math.min(rect.width, rect.height) / 2,
      ),
    );
    const segmentsPerCorner = Math.max(
      1,
      Math.floor(Number.isFinite(this.segmentsPerCorner) ? this.segmentsPerCorner : 4),
    );
    const vertices: Point[] = [];

    const add = (x: number, y: number): void => {
      vertices.push(new Point(x, y));
    };
    const addArc = (
      centerX: number,
      centerY: number,
      startAngle: number,
      endAngle: number,
    ): void => {
      for (let step = 1; step <= segmentsPerCorner; step++) {
        const angle = startAngle + (endAngle - startAngle) * (step / segmentsPerCorner);
        add(centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle));
      }
    };

    add(rect.x + radius, rect.y);
    add(rect.x + rect.width - radius, rect.y);
    addArc(rect.x + rect.width - radius, rect.y + radius, -Math.PI / 2, 0);
    add(rect.x + rect.width, rect.y + rect.height - radius);
    addArc(rect.x + rect.width - radius, rect.y + rect.height - radius, 0, Math.PI / 2);
    add(rect.x + radius, rect.y + rect.height);
    addArc(rect.x + radius, rect.y + rect.height - radius, Math.PI / 2, Math.PI);
    add(rect.x, rect.y + radius);
    addArc(rect.x + radius, rect.y + radius, Math.PI, (3 * Math.PI) / 2);

    return vertices;
  }

  /**
   * 规范化矩形参数
   * @returns 左上角与正尺寸
   */
  private normalizeRect(): { x: number; y: number; width: number; height: number } {
    const width = Number.isFinite(this.width) ? Math.abs(this.width) : 0;
    const height = Number.isFinite(this.height) ? Math.abs(this.height) : 0;
    const x = this.width >= 0 ? this.topLeft.x : this.topLeft.x - width;
    const y = this.height >= 0 ? this.topLeft.y : this.topLeft.y - height;

    return { x, y, width, height };
  }
}
