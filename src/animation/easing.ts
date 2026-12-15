/** 缓动函数枚举 */
export enum EasingFunction {
  LINEAR = 'linear',
  EASE_IN = 'easeIn',
  EASE_OUT = 'easeOut',
  EASE_IN_OUT = 'easeInOut',
  EASE_IN_CUBIC = 'easeInCubic',
  EASE_OUT_CUBIC = 'easeOutCubic',
  EASE_IN_OUT_CUBIC = 'easeInOutCubic',
  BOUNCE = 'bounce',
  ELASTIC = 'elastic',
  BACK_IN = 'backIn',
  BACK_OUT = 'backOut',
  BACK_IN_OUT = 'backInOut',
}

/**
 * 计算缓动进度
 * @param easing 缓动函数
 * @param progress 线性进度，0 到 1
 * @returns 缓动后的进度
 */
export function evaluateEasing(easing: EasingFunction, progress: number): number {
  const t = Math.min(1, Math.max(0, progress));

  switch (easing) {
    case EasingFunction.EASE_IN:
      return t * t;
    case EasingFunction.EASE_OUT:
      return t * (2 - t);
    case EasingFunction.EASE_IN_OUT:
      return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    case EasingFunction.EASE_IN_CUBIC:
      return t * t * t;
    case EasingFunction.EASE_OUT_CUBIC: {
      const inverted = 1 - t;
      return 1 - inverted * inverted * inverted;
    }
    case EasingFunction.EASE_IN_OUT_CUBIC:
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    case EasingFunction.BOUNCE: {
      const n1 = 7.5625;
      const d1 = 2.75;
      let bounceProgress = t;

      if (bounceProgress < 1 / d1) {
        return n1 * bounceProgress * bounceProgress;
      }
      if (bounceProgress < 2 / d1) {
        bounceProgress -= 1.5 / d1;
        return n1 * bounceProgress * bounceProgress + 0.75;
      }
      if (bounceProgress < 2.5 / d1) {
        bounceProgress -= 2.25 / d1;
        return n1 * bounceProgress * bounceProgress + 0.9375;
      }

      bounceProgress -= 2.625 / d1;
      return n1 * bounceProgress * bounceProgress + 0.984375;
    }
    case EasingFunction.ELASTIC: {
      if (t === 0 || t === 1) {
        return t;
      }
      const period = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * period) + 1;
    }
    case EasingFunction.BACK_IN: {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return c3 * t * t * t - c1 * t * t;
    }
    case EasingFunction.BACK_OUT: {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
    case EasingFunction.BACK_IN_OUT: {
      const c1 = 1.70158;
      const c2 = c1 * 1.525;
      return t < 0.5
        ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
        : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
    }
    default:
      return t;
  }
}
