import { Point } from '../geometry/Point';
import { Rectangle } from '../geometry/Rectangle';
import { EasingFunction } from './easing';

/** 点变换接口 */
export interface Transformation {
  apply(
    point: Point,
    frame: number,
    totalFrames: number,
    pointIndex?: number,
    totalPoints?: number,
  ): Point;
}

/** 图形生成器接口 */
export interface ShapeGenerator {
  generatePoints(): Point[];
  getBoundingBox(): Rectangle;
}

/** 动画生成器接口 */
export interface AnimationGenerator {
  generateFrames(totalFrames: number): Point[][];
}

/** 关键帧 */
export interface Keyframe {
  /** 关键帧序号 */
  frame: number;
  /** 该帧的点集 */
  points: Point[];
  /** 进入该关键帧使用的缓动函数 */
  easing?: EasingFunction;
}
