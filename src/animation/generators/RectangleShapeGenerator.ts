import { Point } from '../../geometry/Point';
import { Rectangle } from '../../geometry/Rectangle';
import { ShapeGenerator as ShapeGeneratorInterface } from '../interfaces';

/** 矩形图形生成器 */
export class RectangleShapeGenerator implements ShapeGeneratorInterface {
  constructor(
    private topLeft: Point,
    private width: number,
    private height: number,
    private pointCount: number,
  ) {}

  public generatePoints(): Point[] {
    const points: Point[] = [];
    const pointCount = Math.max(4, this.pointCount);

    const topRight = new Point(this.topLeft.x + this.width, this.topLeft.y);
    const bottomRight = new Point(topRight.x, this.topLeft.y + this.height);
    const bottomLeft = new Point(this.topLeft.x, bottomRight.y);

    const edges = [
      { start: this.topLeft, end: topRight },
      { start: topRight, end: bottomRight },
      { start: bottomRight, end: bottomLeft },
      { start: bottomLeft, end: this.topLeft },
    ].map((edge) => ({
      start: edge.start,
      end: edge.end,
      length: edge.start.distanceTo(edge.end),
    }));

    const perimeter = edges.reduce((sum, edge) => sum + edge.length, 0);

    if (perimeter === 0) {
      return Array.from({ length: pointCount }, () => new Point(this.topLeft.x, this.topLeft.y));
    }

    // 沿矩形周长均匀采样
    for (let i = 0; i < pointCount; i++) {
      let distance = (i / pointCount) * perimeter;

      for (let edgeIndex = 0; edgeIndex < edges.length; edgeIndex++) {
        const edge = edges[edgeIndex]!;
        const isLastEdge = edgeIndex === edges.length - 1;

        if (distance <= edge.length || isLastEdge) {
          const t = edge.length === 0 ? 0 : distance / edge.length;
          points.push(
            new Point(
              edge.start.x + (edge.end.x - edge.start.x) * t,
              edge.start.y + (edge.end.y - edge.start.y) * t,
            ),
          );
          break;
        }

        distance -= edge.length;
      }
    }

    return points;
  }

  public getBoundingBox(): Rectangle {
    return new Rectangle(this.topLeft.x, this.topLeft.y, this.width, this.height);
  }
}
