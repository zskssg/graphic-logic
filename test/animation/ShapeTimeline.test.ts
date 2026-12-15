import { describe, expect, it } from 'vitest';
import { EasingFunction } from '../../src/animation/easing';
import { Point } from '../../src/geometry/Point';
import { ShapeTimeline } from '../../src/animation/timeline/ShapeTimeline';

describe('ShapeTimeline', () => {
  it('应在关键帧之间线性插值', () => {
    const timeline = new ShapeTimeline()
      .addKeyframe(0, [new Point(0, 0), new Point(0, 10)])
      .addKeyframe(10, [new Point(10, 0), new Point(10, 10)]);

    expect(timeline.getFrame(5)).toEqual([new Point(5, 0), new Point(5, 10)]);
  });

  it('应在关键帧外保持首尾姿态', () => {
    const timeline = new ShapeTimeline()
      .addKeyframe(2, [new Point(0, 0)])
      .addKeyframe(8, [new Point(10, 0)]);

    expect(timeline.getFrame(0)).toEqual([new Point(0, 0)]);
    expect(timeline.getFrame(20)).toEqual([new Point(10, 0)]);
  });

  it('应支持进入关键帧的缓动函数', () => {
    const timeline = new ShapeTimeline([
      { frame: 0, points: [new Point(0, 0)] },
      {
        frame: 10,
        points: [new Point(10, 0)],
        easing: EasingFunction.EASE_IN_CUBIC,
      },
    ]);

    const point = timeline.getFrame(5)[0];

    expect(point?.x).toBeCloseTo(1.25, 5);
  });

  it('应生成指定数量的帧', () => {
    const timeline = new ShapeTimeline()
      .addKeyframe(0, [new Point(0, 0)])
      .addKeyframe(10, [new Point(10, 0)]);
    const frames = timeline.generateFrames(11);

    expect(frames).toHaveLength(11);
    expect(frames[0]).toEqual([new Point(0, 0)]);
    expect(frames[10]).toEqual([new Point(10, 0)]);
  });

  it('关键帧点数不一致时应抛错', () => {
    const timeline = new ShapeTimeline().addKeyframe(0, [new Point(0, 0)]);

    expect(() => timeline.addKeyframe(10, [new Point(1, 1), new Point(2, 2)])).toThrow(
      /same point count/,
    );
  });

  it('重复帧应抛错', () => {
    const timeline = new ShapeTimeline().addKeyframe(0, [new Point(0, 0)]);

    expect(() => timeline.addKeyframe(0, [new Point(1, 1)])).toThrow(/Duplicate keyframe/);
  });

  it('负帧号应归一化为 0', () => {
    const timeline = new ShapeTimeline().addKeyframe(-5, [new Point(0, 0)]);

    expect(timeline.getKeyframes()[0]?.frame).toBe(0);
  });

  it('空时间线应返回空结果', () => {
    const timeline = new ShapeTimeline();

    expect(timeline.getFrame(0)).toEqual([]);
    expect(timeline.generateFrames(5)).toEqual([[], [], [], [], []]);
  });

  it('关键帧 getter 应返回副本', () => {
    const timeline = new ShapeTimeline().addKeyframe(0, [new Point(0, 0)]);
    const keyframes = timeline.getKeyframes();
    keyframes[0]!.points[0]!.x = 99;

    expect(timeline.getKeyframes()[0]?.points[0]?.x).toBe(0);
  });
});
