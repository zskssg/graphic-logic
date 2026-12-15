import { Point } from '../../geometry/Point';
import { Rectangle } from '../../geometry/Rectangle';
import { Vector } from '../../geometry/Vector';
import { ShapeGenerator as ShapeGeneratorInterface } from '../interfaces';
import { getPolylineBoundingBox, sampleClosedPolyline } from './polyline';

/** 箭头生成器配置 */
export interface ArrowShapeOptions {
  /** 采样点数，默认 20（至少 7） */
  pointCount?: number;
  /** 箭头头部长度，默认总长度的 25% */
  headLength?: number;
  /** 箭头头部宽度，默认头部长度的 80% */
  headWidth?: number;
  /** 箭杆宽度，默认头部宽度的 40% */
  shaftWidth?: number;
}

/**
 * 箭头图形生成器
 * 生成从起点指向终点的箭头轮廓
 */
export class ArrowShapeGenerator implements ShapeGeneratorInterface {
  /**
   * 构造函数
   * @param start 起点
   * @param end 终点（箭头尖端）
   * @param options 箭头配置
   */
  constructor(
    private start: Point,
    private end: Point,
    private options: ArrowShapeOptions = {},
  ) {}

  /**
   * 生成箭头边界上的点
   * @returns 点集合
   */
  public generatePoints(): Point[] {
    const vertices = this.createVertices();
    const configuredPointCount = this.options.pointCount;
    const safePointCount = Math.max(
      7,
      Math.floor(
        configuredPointCount !== undefined && Number.isFinite(configuredPointCount)
          ? configuredPointCount
          : 20,
      ),
    );

    if (vertices.length === 0) {
      return [];
    }
    if (vertices.length === 1) {
      const point = vertices[0];
      return point ? Array.from({ length: safePointCount }, () => point.clone()) : [];
    }

    return sampleClosedPolyline(vertices, safePointCount);
  }

  /**
   * 获取包围盒
   * @returns 包围盒
   */
  public getBoundingBox(): Rectangle {
    return getPolylineBoundingBox(this.createVertices());
  }

  /**
   * 构建箭头轮廓顶点
   * @returns 顶点集合
   */
  private createVertices(): Point[] {
    const length = this.start.distanceTo(this.end);
    if (!Number.isFinite(length) || length === 0) {
      return [this.start.clone()];
    }

    const direction = new Vector(
      (this.end.x - this.start.x) / length,
      (this.end.y - this.start.y) / length,
    );
    const normal = new Vector(-direction.y, direction.x);
    const headLength = clamp(resolveNumber(this.options.headLength, length * 0.25), 0, length);
    const headWidth = Math.max(0, resolveNumber(this.options.headWidth, headLength * 0.8));
    const shaftWidth = Math.max(0, resolveNumber(this.options.shaftWidth, headWidth * 0.4));
    const halfShaft = shaftWidth / 2;
    const halfHead = headWidth / 2;
    const baseX = this.end.x - direction.x * headLength;
    const baseY = this.end.y - direction.y * headLength;

    return [
      new Point(this.start.x + normal.x * halfShaft, this.start.y + normal.y * halfShaft),
      new Point(baseX + normal.x * halfShaft, baseY + normal.y * halfShaft),
      new Point(baseX + normal.x * halfHead, baseY + normal.y * halfHead),
      this.end.clone(),
      new Point(baseX - normal.x * halfHead, baseY - normal.y * halfHead),
      new Point(baseX - normal.x * halfShaft, baseY - normal.y * halfShaft),
      new Point(this.start.x - normal.x * halfShaft, this.start.y - normal.y * halfShaft),
    ];
  }
}

/**
 * 解析数值配置
 * @param value 原始值
 * @param fallback 默认值
 * @returns 可用数值
 */
function resolveNumber(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback;
}

/**
 * 将数值限制在范围内
 * @param value 数值
 * @param min 最小值
 * @param max 最大值
 * @returns 限制后的数值
 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
