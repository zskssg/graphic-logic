import { Point } from '../../geometry/Point';

/**
 * Canvas 上下文的最小结构
 * 仅约束绘制点集所需的方法与属性，兼容浏览器、Cocos 与微信小游戏。
 */
export interface CanvasContextLike {
  /** 开始新路径 */
  beginPath(): void;
  /** 移动到指定坐标 */
  moveTo(x: number, y: number): void;
  /** 连线到指定坐标 */
  lineTo(x: number, y: number): void;
  /** 闭合路径（可选） */
  closePath?(): void;
  /** 描边（可选） */
  stroke?(): void;
  /** 填充（可选） */
  fill?(): void;
  /** 描边样式 */
  strokeStyle?: unknown;
  /** 填充样式 */
  fillStyle?: unknown;
  /** 线宽 */
  lineWidth?: number;
}

/** Canvas 绘制配置 */
export interface CanvasRenderOptions {
  /** 描边颜色 */
  strokeStyle?: string;
  /** 填充颜色 */
  fillStyle?: string;
  /** 线宽 */
  lineWidth?: number;
  /** 是否闭合路径，默认 false */
  closed?: boolean;
}

/**
 * 将点集绘制到 Canvas 上下文
 * @param ctx Canvas 上下文
 * @param points 点集
 * @param options 绘制配置
 */
export function drawPoints(
  ctx: CanvasContextLike,
  points: Point[],
  options: CanvasRenderOptions = {},
): void {
  if (points.length === 0) {
    return;
  }

  if (options.strokeStyle !== undefined) {
    ctx.strokeStyle = options.strokeStyle;
  }
  if (options.fillStyle !== undefined) {
    ctx.fillStyle = options.fillStyle;
  }
  if (options.lineWidth !== undefined) {
    ctx.lineWidth = options.lineWidth;
  }

  ctx.beginPath();

  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    if (!point) {
      continue;
    }

    if (index === 0) {
      ctx.moveTo(point.x, point.y);
    } else {
      ctx.lineTo(point.x, point.y);
    }
  }

  if (options.closed) {
    ctx.closePath?.();
  }

  if (options.fillStyle !== undefined) {
    ctx.fill?.();
  }

  ctx.stroke?.();
}
