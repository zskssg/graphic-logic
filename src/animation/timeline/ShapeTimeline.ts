import { Point } from '../../geometry/Point';
import { EasingFunction, evaluateEasing } from '../easing';
import { Keyframe } from '../interfaces';

/**
 * 形状时间线
 * 通过关键帧插值生成点集动画
 */
export class ShapeTimeline {
  /** 关键帧集合，按 frame 升序 */
  private keyframes: Keyframe[] = [];

  /**
   * 创建形状时间线
   * @param keyframes 初始关键帧
   */
  constructor(keyframes: Keyframe[] = []) {
    for (const keyframe of keyframes) {
      this.addKeyframe(keyframe.frame, keyframe.points, keyframe.easing);
    }
  }

  /**
   * 添加关键帧
   * @param frame 关键帧序号
   * @param points 点集
   * @param easing 进入该关键帧使用的缓动函数
   * @returns 当前时间线，便于链式调用
   */
  public addKeyframe(frame: number, points: Point[], easing?: EasingFunction): this {
    const normalizedFrame = Math.max(0, Math.floor(Number.isFinite(frame) ? frame : 0));

    if (this.keyframes.some((keyframe) => keyframe.frame === normalizedFrame)) {
      throw new Error(`Duplicate keyframe at frame ${normalizedFrame}`);
    }

    const expectedPointCount = this.keyframes[0]?.points.length;
    if (expectedPointCount !== undefined && points.length !== expectedPointCount) {
      throw new Error(
        `All keyframes must have the same point count, expected ${expectedPointCount}, got ${points.length}`,
      );
    }

    const keyframe: Keyframe = {
      frame: normalizedFrame,
      points: points.map((point) => point.clone()),
    };
    if (easing !== undefined) {
      keyframe.easing = easing;
    }

    this.keyframes.push(keyframe);
    this.keyframes.sort((left, right) => left.frame - right.frame);
    return this;
  }

  /**
   * 获取关键帧副本
   * @returns 关键帧数组
   */
  public getKeyframes(): Keyframe[] {
    return this.keyframes.map((keyframe) => {
      const copy: Keyframe = {
        frame: keyframe.frame,
        points: keyframe.points.map((point) => point.clone()),
      };
      if (keyframe.easing !== undefined) {
        copy.easing = keyframe.easing;
      }
      return copy;
    });
  }

  /**
   * 获取指定帧的点集
   * @param frame 帧序号
   * @returns 插值后的点集
   */
  public getFrame(frame: number): Point[] {
    if (this.keyframes.length === 0) {
      return [];
    }

    const first = this.keyframes[0];
    const last = this.keyframes[this.keyframes.length - 1];
    if (!first || !last) {
      return [];
    }

    if (frame <= first.frame) {
      return first.points.map((point) => point.clone());
    }
    if (frame >= last.frame) {
      return last.points.map((point) => point.clone());
    }

    for (let index = 0; index < this.keyframes.length - 1; index++) {
      const start = this.keyframes[index];
      const end = this.keyframes[index + 1];
      if (!start || !end) {
        continue;
      }

      if (frame >= start.frame && frame <= end.frame) {
        const span = end.frame - start.frame;
        const progress = span <= 0 ? 1 : (frame - start.frame) / span;
        const eased = evaluateEasing(end.easing ?? EasingFunction.LINEAR, progress);

        return start.points.map((point, pointIndex) => {
          const target = end.points[pointIndex];
          if (!target) {
            return point.clone();
          }
          return new Point(
            point.x + (target.x - point.x) * eased,
            point.y + (target.y - point.y) * eased,
          );
        });
      }
    }

    return last.points.map((point) => point.clone());
  }

  /**
   * 生成指定数量的帧
   * @param totalFrames 总帧数
   * @returns 帧点集数组
   */
  public generateFrames(totalFrames: number): Point[][] {
    const safeTotalFrames = Math.max(0, Math.floor(Number.isFinite(totalFrames) ? totalFrames : 0));

    return Array.from({ length: safeTotalFrames }, (_unused, index) => this.getFrame(index));
  }
}
