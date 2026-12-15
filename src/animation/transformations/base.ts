import { Point } from '../../geometry/Point';
import { Transformation as TransformationInterface } from '../interfaces';
import { EasingFunction, evaluateEasing } from '../easing';

export { EasingFunction } from '../easing';

/** 带缓动的变换基类 */
export abstract class EasedTransformation implements TransformationInterface {
  constructor(private easing: EasingFunction = EasingFunction.LINEAR) {}

  protected getProgress(frame: number, totalFrames: number): number {
    if (totalFrames <= 0) {
      return 0;
    }

    return evaluateEasing(this.easing, frame / totalFrames);
  }

  public abstract apply(
    point: Point,
    frame: number,
    totalFrames: number,
    _pointIndex?: number,
    _totalPoints?: number,
  ): Point;
}
