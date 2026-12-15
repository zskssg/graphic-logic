import { Point } from '../../geometry/Point';
import { Rectangle } from '../../geometry/Rectangle';

/** 折线段 */
interface PolylineSegment {
  start: Point;
  end: Point;
  length: number;
}

/**
 * 对闭合折线进行均匀采样
 * @param vertices 折线顶点
 * @param pointCount 采样点数
 * @returns 采样点
 */
export function sampleClosedPolyline(vertices: Point[], pointCount: number): Point[] {
  if (vertices.length === 0) {
    return [];
  }

  const safePointCount = Math.max(1, Math.floor(Number.isFinite(pointCount) ? pointCount : 1));
  const first = vertices[0];
  if (!first) {
    return [];
  }
  if (vertices.length === 1) {
    return Array.from({ length: safePointCount }, () => first.clone());
  }

  const segments: PolylineSegment[] = [];
  let totalLength = 0;

  for (let index = 0; index < vertices.length; index++) {
    const start = vertices[index];
    const end = vertices[(index + 1) % vertices.length];
    if (!start || !end) {
      continue;
    }

    const length = start.distanceTo(end);
    segments.push({ start, end, length });
    totalLength += length;
  }

  if (totalLength === 0) {
    return Array.from({ length: safePointCount }, () => first.clone());
  }

  const points: Point[] = [];
  for (let index = 0; index < safePointCount; index++) {
    let distance = (index / safePointCount) * totalLength;

    for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex++) {
      const segment = segments[segmentIndex];
      if (!segment) {
        continue;
      }

      const isLastSegment = segmentIndex === segments.length - 1;
      if (distance <= segment.length || isLastSegment) {
        const t = segment.length === 0 ? 0 : distance / segment.length;
        points.push(
          new Point(
            segment.start.x + (segment.end.x - segment.start.x) * t,
            segment.start.y + (segment.end.y - segment.start.y) * t,
          ),
        );
        break;
      }

      distance -= segment.length;
    }
  }

  return points;
}

/**
 * 计算点集包围盒
 * @param points 点集
 * @returns 包围盒
 */
export function getPolylineBoundingBox(points: Point[]): Rectangle {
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
