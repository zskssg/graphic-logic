import { describe, it, expect } from 'vitest';
import { Point } from '../../../src/geometry/Point';
import { CanvasContextLike, drawPoints } from '../../../src/animation/rendering/CanvasRenderer';

class MockCanvasContext implements CanvasContextLike {
  public calls: string[] = [];
  public strokeStyle: unknown = '#000';
  public fillStyle: unknown = '#fff';
  public lineWidth: number = 1;

  public beginPath(): void {
    this.calls.push('beginPath');
  }

  public moveTo(x: number, y: number): void {
    this.calls.push(`moveTo:${x},${y}`);
  }

  public lineTo(x: number, y: number): void {
    this.calls.push(`lineTo:${x},${y}`);
  }

  public closePath(): void {
    this.calls.push('closePath');
  }

  public fill(): void {
    this.calls.push('fill');
  }

  public stroke(): void {
    this.calls.push('stroke');
  }
}

describe('CanvasRenderer', () => {
  it('空点集不应触发任何绘制调用', () => {
    const ctx = new MockCanvasContext();

    drawPoints(ctx, []);

    expect(ctx.calls).toEqual([]);
  });

  it('应绘制开放路径并描边', () => {
    const ctx = new MockCanvasContext();
    const points = [new Point(0, 0), new Point(10, 0), new Point(10, 10)];

    drawPoints(ctx, points);

    expect(ctx.calls).toEqual(['beginPath', 'moveTo:0,0', 'lineTo:10,0', 'lineTo:10,10', 'stroke']);
  });

  it('闭合路径应先闭合再填充和描边', () => {
    const ctx = new MockCanvasContext();
    const points = [new Point(0, 0), new Point(10, 0), new Point(10, 10)];

    drawPoints(ctx, points, { closed: true, fillStyle: '#0f0' });

    expect(ctx.calls).toEqual([
      'beginPath',
      'moveTo:0,0',
      'lineTo:10,0',
      'lineTo:10,10',
      'closePath',
      'fill',
      'stroke',
    ]);
    expect(ctx.fillStyle).toBe('#0f0');
  });

  it('应应用描边颜色与线宽', () => {
    const ctx = new MockCanvasContext();

    drawPoints(ctx, [new Point(1, 2)], {
      strokeStyle: '#f00',
      lineWidth: 3,
    });

    expect(ctx.strokeStyle).toBe('#f00');
    expect(ctx.lineWidth).toBe(3);
    expect(ctx.calls).toEqual(['beginPath', 'moveTo:1,2', 'stroke']);
  });

  it('单点也应生成有效路径', () => {
    const ctx = new MockCanvasContext();

    drawPoints(ctx, [new Point(5, 6)]);

    expect(ctx.calls).toEqual(['beginPath', 'moveTo:5,6', 'stroke']);
  });
});
