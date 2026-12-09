---
name: add-transformation
description: 为 graphic-logic 新增一个动画 Transformation 变换（平移、旋转、缩放、波动、自定义效果等），复用 EasedTransformation 缓动能力，并补齐 barrel 导出、Vitest 测试与 docs 文档。当用户要求新增动画变换效果时使用。
---

# 新增动画变换

## 适用场景

用户要求增加一种新的逐帧点变换效果。

## 前置阅读

- `.agent/rules/10-code-style.md`
- `.agent/rules/20-architecture.md`
- `src/animation/interfaces.ts`
- `src/animation/transformations/base.ts`（`EasedTransformation`、`EasingFunction`）
- 参考实现：`src/animation/transformations/RotateTransformation.ts`

## 步骤

1. 明确变换的参数、单位（弧度/像素/比例）与默认缓动。
2. 新建 `src/animation/transformations/XxxTransformation.ts`：

```typescript
import { Point } from '../../geometry/Point';
import { EasingFunction, EasedTransformation } from './base';

/** Xxx 变换 */
export class XxxTransformation extends EasedTransformation {
  constructor(
    private amplitude: number,
    easing: EasingFunction = EasingFunction.LINEAR
  ) {
    super(easing);
  }

  public apply(point: Point, frame: number, totalFrames: number): Point {
    const progress = this.getProgress(frame, totalFrames);
    return new Point(point.x, point.y + this.amplitude * progress);
  }
}
```

3. 不修改入参 `Point`，始终返回新实例。
4. 若需要按点在图形中的顺序做差异效果，使用可选参数 `pointIndex`、`totalPoints`，并保持与接口签名一致。
5. 在 `src/animation/transformations/index.ts` 追加导出。
6. 新建 `test/animation/XxxTransformation.test.ts`，覆盖：
   - 首帧（progress = 0）与末帧（progress = 1）结果
   - 中间帧单调性或公式正确性（`toBeCloseTo`）
   - 各缓动函数下的差异
   - 与 `CompositeTransformation` 组合不报错
   - 不修改原始点
7. 更新 `docs/animation.md` 的变换列表与示例。

## 完成标准

- [ ] 复用 `EasedTransformation`，不重复实现缓动
- [ ] `apply` 返回新 `Point`，无副作用
- [ ] 加入 barrel 导出
- [ ] 测试覆盖边界帧与缓动
- [ ] 文档已更新
- [ ] `pnpm typecheck && pnpm test` 通过
