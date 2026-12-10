import { describe, it, expect } from 'vitest';
import { Point } from '../../src/geometry/Point';
import { CircleShapeGenerator } from '../../src/animation/generators/CircleShapeGenerator';
import { EllipseShapeGenerator } from '../../src/animation/generators/EllipseShapeGenerator';
import { RectangleShapeGenerator } from '../../src/animation/generators/RectangleShapeGenerator';
import { RingShapeGenerator } from '../../src/animation/generators/RingShapeGenerator';
import { StarShapeGenerator } from '../../src/animation/generators/StarShapeGenerator';
import { SectorShapeGenerator } from '../../src/animation/generators/SectorShapeGenerator';
import { SemiCircleShapeGenerator } from '../../src/animation/generators/SemiCircleShapeGenerator';
import { TruncatedConeShapeGenerator } from '../../src/animation/generators/TruncatedConeShapeGenerator';
import { WaveShapeGenerator } from '../../src/animation/generators/WaveShapeGenerator';

describe('Shape generators edge cases', () => {
  it('should not produce NaN points for a sector with minimum point count', () => {
    const generator = new SectorShapeGenerator(new Point(0, 0), 10, 0, Math.PI / 2, 3);
    const points = generator.generatePoints();

    expect(points.length).toBeGreaterThan(0);
    for (const point of points) {
      expect(Number.isNaN(point.x)).toBe(false);
      expect(Number.isNaN(point.y)).toBe(false);
    }
  });

  it('should compute a sector bounding box that covers all points', () => {
    const generator = new SectorShapeGenerator(
      new Point(0, 0),
      10,
      Math.PI / 4,
      (3 * Math.PI) / 4,
      8,
    );
    const points = generator.generatePoints();
    const box = generator.getBoundingBox();

    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(box.left);
      expect(point.x).toBeLessThanOrEqual(box.right);
      expect(point.y).toBeGreaterThanOrEqual(box.top);
      expect(point.y).toBeLessThanOrEqual(box.bottom);
    }
  });

  it('should not produce NaN points for a semi-circle with minimum point count', () => {
    const generator = new SemiCircleShapeGenerator(new Point(0, 0), 10, 1);
    const points = generator.generatePoints();

    expect(points.length).toBeGreaterThan(0);
    for (const point of points) {
      expect(Number.isNaN(point.x)).toBe(false);
      expect(Number.isNaN(point.y)).toBe(false);
    }
  });

  it('should compute a semi-circle bounding box from actual points', () => {
    const generator = new SemiCircleShapeGenerator(new Point(0, 0), 10, 16);
    const points = generator.generatePoints();
    const box = generator.getBoundingBox();

    expect(box.width).toBeCloseTo(20, 6);
    expect(box.height).toBeLessThan(11);

    for (const point of points) {
      expect(point.y).toBeGreaterThanOrEqual(box.top - 1e-9);
      expect(point.y).toBeLessThanOrEqual(box.bottom + 1e-9);
    }
  });

  it('should not duplicate the first point for a full ellipse', () => {
    const generator = new EllipseShapeGenerator(new Point(0, 0), 10, 5, 8);
    const points = generator.generatePoints();

    const first = points[0]!;
    const last = points[points.length - 1]!;
    expect(first.distanceTo(last)).toBeGreaterThan(1e-6);
  });

  it('should clamp degenerate circle and star point counts', () => {
    const circle = new CircleShapeGenerator(new Point(0, 0), 10, 0);
    expect(circle.generatePoints().length).toBeGreaterThanOrEqual(3);

    const star = new StarShapeGenerator(new Point(0, 0), 10, 5, 0);
    expect(star.generatePoints().length).toBeGreaterThan(0);
  });

  it('should compute a tight rotated ellipse bounding box', () => {
    const generator = new EllipseShapeGenerator(
      new Point(0, 0),
      60,
      30,
      64,
      0,
      2 * Math.PI,
      Math.PI / 4,
    );
    const points = generator.generatePoints();
    const box = generator.getBoundingBox();

    expect(box.width).toBeLessThan(100);
    expect(box.height).toBeLessThan(100);

    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(box.left - 1e-9);
      expect(point.x).toBeLessThanOrEqual(box.right + 1e-9);
      expect(point.y).toBeGreaterThanOrEqual(box.top - 1e-9);
      expect(point.y).toBeLessThanOrEqual(box.bottom + 1e-9);
    }
  });

  it('should generate the requested number of rectangle points', () => {
    const width = 100;
    const height = 50;

    for (const pointCount of [4, 8, 12]) {
      const generator = new RectangleShapeGenerator(new Point(0, 0), width, height, pointCount);
      const points = generator.generatePoints();

      expect(points).toHaveLength(pointCount);

      for (const point of points) {
        const onVerticalEdge =
          (Math.abs(point.x) < 1e-9 || Math.abs(point.x - width) < 1e-9) &&
          point.y >= -1e-9 &&
          point.y <= height + 1e-9;
        const onHorizontalEdge =
          (Math.abs(point.y) < 1e-9 || Math.abs(point.y - height) < 1e-9) &&
          point.x >= -1e-9 &&
          point.x <= width + 1e-9;

        expect(onVerticalEdge || onHorizontalEdge).toBe(true);
      }
    }
  });

  it('should generate the requested number of truncated cone points without NaN', () => {
    const generator = new TruncatedConeShapeGenerator(new Point(0, 0), 5, 10, 20, 32);
    const points = generator.generatePoints();

    expect(points).toHaveLength(32);
    for (const point of points) {
      expect(Number.isNaN(point.x)).toBe(false);
      expect(Number.isNaN(point.y)).toBe(false);
    }
  });

  it('should compute a partial ring bounding box from actual points', () => {
    const generator = new RingShapeGenerator(new Point(0, 0), 5, 10, 32, 0, Math.PI);
    const points = generator.generatePoints();
    const box = generator.getBoundingBox();

    expect(box.height).toBeLessThan(15);

    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(box.left - 1e-9);
      expect(point.x).toBeLessThanOrEqual(box.right + 1e-9);
      expect(point.y).toBeGreaterThanOrEqual(box.top - 1e-9);
      expect(point.y).toBeLessThanOrEqual(box.bottom + 1e-9);
    }
  });

  it('should generate the requested number of ring points without NaN', () => {
    const generator = new RingShapeGenerator(new Point(0, 0), 5, 10, 32);
    const points = generator.generatePoints();

    expect(points).toHaveLength(32);
    for (const point of points) {
      expect(Number.isNaN(point.x)).toBe(false);
      expect(Number.isNaN(point.y)).toBe(false);
    }
  });

  it('should avoid NaN for wave generators with degenerate parameters', () => {
    const generator = new WaveShapeGenerator(new Point(0, 0), 100, 20, 0, 1);
    const points = generator.generatePoints();

    expect(points.length).toBeGreaterThan(0);
    for (const point of points) {
      expect(Number.isNaN(point.x)).toBe(false);
      expect(Number.isNaN(point.y)).toBe(false);
    }
  });
});
