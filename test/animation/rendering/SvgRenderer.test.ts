import { describe, it, expect } from 'vitest';
import { Point } from '../../../src/geometry/Point';
import {
  pointsToSvgPath,
  renderSvgFrame,
  renderSvgFrames,
} from '../../../src/animation/rendering/SvgRenderer';

describe('SvgRenderer', () => {
  describe('pointsToSvgPath', () => {
    it('空点集应返回空字符串', () => {
      expect(pointsToSvgPath([])).toBe('');
    });

    it('应按顺序生成 M/L 路径', () => {
      const points = [new Point(0, 0), new Point(10, 20), new Point(20, 0)];

      expect(pointsToSvgPath(points)).toBe('M 0 0 L 10 20 L 20 0');
    });

    it('闭合路径应在末尾追加 Z', () => {
      const points = [new Point(0, 0), new Point(10, 0), new Point(10, 10)];

      expect(pointsToSvgPath(points, { closed: true })).toBe('M 0 0 L 10 0 L 10 10 Z');
    });

    it('应按 precision 格式化坐标', () => {
      const points = [new Point(1.234, 5.678), new Point(9.876, 0.001)];

      expect(pointsToSvgPath(points, { precision: 1 })).toBe('M 1.2 5.7 L 9.9 0');
      expect(pointsToSvgPath(points, { precision: 0 })).toBe('M 1 6 L 10 0');
    });

    it('非有限坐标应格式化为 0', () => {
      const points = [new Point(Number.NaN, 1), new Point(2, Number.POSITIVE_INFINITY)];

      expect(pointsToSvgPath(points)).toBe('M 0 1 L 2 0');
    });
  });

  describe('renderSvgFrame', () => {
    it('应自动计算 viewBox 并输出 path', () => {
      const points = [new Point(0, 0), new Point(10, 10)];

      const svg = renderSvgFrame(points, { padding: 2 });

      expect(svg).toContain('<svg');
      expect(svg).toContain('width="500"');
      expect(svg).toContain('height="500"');
      expect(svg).toContain('viewBox="-2 -2 14 14"');
      expect(svg).toContain('<path d="M 0 0 L 10 10"');
      expect(svg).toContain('fill="none"');
      expect(svg).toContain('stroke="#000"');
    });

    it('应使用自定义 viewBox 与样式', () => {
      const svg = renderSvgFrame([new Point(1, 2)], {
        viewBox: '0 0 100 100',
        stroke: '#f00',
        fill: '#0f0',
        strokeWidth: 2,
        width: 200,
        height: 100,
      });

      expect(svg).toContain('width="200"');
      expect(svg).toContain('height="100"');
      expect(svg).toContain('viewBox="0 0 100 100"');
      expect(svg).toContain('stroke="#f00"');
      expect(svg).toContain('fill="#0f0"');
      expect(svg).toContain('stroke-width="2"');
    });

    it('空点集应输出空画布', () => {
      const svg = renderSvgFrame([]);

      expect(svg).toContain('viewBox="0 0 500 500"');
      expect(svg).not.toContain('<path');
    });

    it('应转义样式属性中的特殊字符', () => {
      const svg = renderSvgFrame([new Point(0, 0)], { stroke: '#000" onload="alert(1)' });

      expect(svg).toContain('&quot;');
      expect(svg).not.toContain('onload="alert(1)"');
    });
  });

  describe('renderSvgFrames', () => {
    it('应为每一帧输出一个分组，并使用合并后的 viewBox', () => {
      const frames = [
        [new Point(0, 0), new Point(10, 0)],
        [new Point(0, 10), new Point(10, 10)],
      ];

      const svg = renderSvgFrames(frames);

      expect(svg).toContain('data-frame="0"');
      expect(svg).toContain('data-frame="1"');
      expect(svg).toContain('viewBox="0 0 10 10"');
      expect(svg.match(/<g /g)).toHaveLength(2);
    });

    it('空帧数组应输出空画布', () => {
      const svg = renderSvgFrames([]);

      expect(svg).toContain('viewBox="0 0 500 500"');
      expect(svg).not.toContain('<g ');
    });
  });
});
