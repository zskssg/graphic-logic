import { Point } from '../../geometry/Point';

/** SVG 渲染配置 */
export interface SvgRenderOptions {
  /** 画布宽度，默认 500 */
  width?: number;
  /** 画布高度，默认 500 */
  height?: number;
  /** 自定义 viewBox，优先于自动计算 */
  viewBox?: string;
  /** 自动 viewBox 的内边距，默认 0 */
  padding?: number;
  /** 描边颜色，默认 #000 */
  stroke?: string;
  /** 描边宽度，默认 1 */
  strokeWidth?: number;
  /** 填充颜色，默认 none */
  fill?: string;
  /** 是否闭合路径，默认 false */
  closed?: boolean;
  /** 坐标小数位数，默认 2 */
  precision?: number;
}

const DEFAULT_WIDTH = 500;
const DEFAULT_HEIGHT = 500;
const DEFAULT_STROKE = '#000';
const DEFAULT_FILL = 'none';
const DEFAULT_STROKE_WIDTH = 1;
const DEFAULT_PRECISION = 2;

/**
 * 规范化小数位数
 * @param precision 原始精度
 * @returns 0 到 20 之间的整数
 */
function normalizePrecision(precision: number | undefined): number {
  if (precision === undefined || !Number.isFinite(precision)) {
    return DEFAULT_PRECISION;
  }
  return Math.max(0, Math.min(20, Math.floor(precision)));
}

/**
 * 格式化数值，去掉无意义的尾随 0
 * @param value 数值
 * @param precision 小数位数
 * @returns 格式化后的字符串
 */
function formatNumber(value: number, precision: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }

  const fixed = value.toFixed(precision);
  if (!fixed.includes('.')) {
    return fixed === '-0' ? '0' : fixed;
  }

  const trimmed = fixed.replace(/0+$/, '').replace(/\.$/, '');
  return trimmed === '-0' || trimmed === '' ? '0' : trimmed;
}

/**
 * 解析数值配置，非法值回退到默认值
 * @param value 原始值
 * @param fallback 默认值
 * @returns 可用数值
 */
function resolveNumber(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback;
}

/**
 * 转义 XML 属性值
 * @param value 原始字符串
 * @returns 转义后的字符串
 */
function escapeXmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * 获取点集的边界
 * @param points 点集
 * @returns 边界信息，空点集返回 null
 */
function getBounds(
  points: Point[],
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  if (points.length === 0) {
    return null;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const point of points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      continue;
    }
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    return null;
  }

  return { minX, minY, maxX, maxY };
}

/**
 * 计算 viewBox
 * @param points 点集
 * @param options 渲染配置
 * @param width 画布宽度
 * @param height 画布高度
 * @returns viewBox 字符串
 */
function computeViewBox(
  points: Point[],
  options: SvgRenderOptions,
  width: number,
  height: number,
): string {
  if (options.viewBox) {
    return options.viewBox;
  }

  const precision = normalizePrecision(options.precision);
  const bounds = getBounds(points);
  if (!bounds) {
    return `0 0 ${formatNumber(width, precision)} ${formatNumber(height, precision)}`;
  }

  const padding = Math.max(0, resolveNumber(options.padding, 0));
  const boxWidth = Math.max(bounds.maxX - bounds.minX + padding * 2, 1);
  const boxHeight = Math.max(bounds.maxY - bounds.minY + padding * 2, 1);

  return [
    formatNumber(bounds.minX - padding, precision),
    formatNumber(bounds.minY - padding, precision),
    formatNumber(boxWidth, precision),
    formatNumber(boxHeight, precision),
  ].join(' ');
}

/**
 * 生成路径数据
 * @param points 点集
 * @param options 渲染配置
 * @returns SVG path 的 d 属性值
 */
function buildPathData(points: Point[], options: SvgRenderOptions): string {
  if (points.length === 0) {
    return '';
  }

  const precision = normalizePrecision(options.precision);
  const segments: string[] = [];

  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    if (!point) {
      continue;
    }

    const command = index === 0 ? 'M' : 'L';
    segments.push(
      `${command} ${formatNumber(point.x, precision)} ${formatNumber(point.y, precision)}`,
    );
  }

  if (segments.length === 0) {
    return '';
  }

  if (options.closed) {
    segments.push('Z');
  }

  return segments.join(' ');
}

/**
 * 将点集转换为 SVG path 的 d 属性值
 * @param points 点集
 * @param options 渲染配置
 * @returns path 数据
 */
export function pointsToSvgPath(points: Point[], options: SvgRenderOptions = {}): string {
  return buildPathData(points, options);
}

/**
 * 将单帧点集渲染为完整 SVG
 * @param points 点集
 * @param options 渲染配置
 * @returns SVG 字符串
 */
export function renderSvgFrame(points: Point[], options: SvgRenderOptions = {}): string {
  const width = Math.max(1, resolveNumber(options.width, DEFAULT_WIDTH));
  const height = Math.max(1, resolveNumber(options.height, DEFAULT_HEIGHT));
  const precision = normalizePrecision(options.precision);
  const viewBox = computeViewBox(points, options, width, height);
  const pathData = buildPathData(points, options);

  const stroke = escapeXmlAttribute(options.stroke ?? DEFAULT_STROKE);
  const fill = escapeXmlAttribute(options.fill ?? DEFAULT_FILL);
  const strokeWidth = Math.max(0, resolveNumber(options.strokeWidth, DEFAULT_STROKE_WIDTH));

  const path = pathData
    ? `<path d="${pathData}" fill="${fill}" stroke="${stroke}" ` +
      `stroke-width="${formatNumber(strokeWidth, precision)}" />`
    : '';

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${formatNumber(width, precision)}" ` +
    `height="${formatNumber(height, precision)}" viewBox="${escapeXmlAttribute(viewBox)}">` +
    `${path}</svg>`
  );
}

/**
 * 将多帧点集渲染为包含多个分组（g）的 SVG
 * @param frames 帧点集
 * @param options 渲染配置
 * @returns SVG 字符串
 */
export function renderSvgFrames(frames: Point[][], options: SvgRenderOptions = {}): string {
  const width = Math.max(1, resolveNumber(options.width, DEFAULT_WIDTH));
  const height = Math.max(1, resolveNumber(options.height, DEFAULT_HEIGHT));
  const precision = normalizePrecision(options.precision);
  const allPoints = frames.flat();
  const viewBox = computeViewBox(allPoints, options, width, height);

  const stroke = escapeXmlAttribute(options.stroke ?? DEFAULT_STROKE);
  const fill = escapeXmlAttribute(options.fill ?? DEFAULT_FILL);
  const strokeWidth = Math.max(0, resolveNumber(options.strokeWidth, DEFAULT_STROKE_WIDTH));

  const groups = frames
    .map((frame, index) => {
      const pathData = buildPathData(frame, options);
      const path = pathData
        ? `<path d="${pathData}" fill="${fill}" stroke="${stroke}" ` +
          `stroke-width="${formatNumber(strokeWidth, precision)}" />`
        : '';
      return `<g data-frame="${index}">${path}</g>`;
    })
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${formatNumber(width, precision)}" ` +
    `height="${formatNumber(height, precision)}" viewBox="${escapeXmlAttribute(viewBox)}">` +
    `${groups}</svg>`
  );
}
