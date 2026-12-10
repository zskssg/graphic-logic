---
name: add-shape-generator
description: 为 graphic-logic 新增一个 ShapeGenerator 图形生成器（如椭圆、星形、扇形等点集图形），并补齐 barrel 导出、Vitest 测试与 docs 文档。当用户要求新增某种图形生成器或扩展动画图形类型时使用。
---

# 新增图形生成器

## 适用场景

用户要求为动画模块增加一种新的点集图形（圆、椭圆、多边形、星形、扇形等）。

## 前置阅读

- `.agent/rules/10-code-style.md`
- `.agent/rules/20-architecture.md`
- `.agent/rules/30-testing.md`
- `src/animation/interfaces.ts`
- 参考实现：`src/animation/generators/CircleShapeGenerator.ts`、`LineShapeGenerator.ts`

## 步骤

1. 确认图形名称、构造参数、默认值与点数含义；参数有歧义时先问。
2. 新建 `src/animation/generators/XxxShapeGenerator.ts`：

```typescript
import { Point } from '../../geometry/Point';
import { Rectangle } from '../../geometry/Rectangle';
import { ShapeGenerator as ShapeGeneratorInterface } from '../interfaces';

/** Xxx 图形生成器 */
export class XxxShapeGenerator implements ShapeGeneratorInterface {
  constructor(
    private center: Point,
    private radius: number,
    private pointCount: number = 32
  ) {}

  public generatePoints(): Point[] {
    // 点数下限保护，避免除零
    const count = Math.max(this.pointCount, 2);
    const points: Point[] = [];
    // ... 按公式生成点
    return points;
  }

  public getBoundingBox(): Rectangle {
    return new Rectangle(
      this.center.x - this.radius,
      this.center.y - this.radius,
      this.radius * 2,
      this.radius * 2
    );
  }
}
```

3. 在 `src/animation/generators/index.ts` 追加 `export * from './XxxShapeGenerator';`。
4. 新建 `test/animation/XxxShapeGenerator.test.ts`，覆盖：
   - 点数正确（含默认值与自定义值）
   - 点数下限被修正
   - 关键坐标满足几何关系（用 `toBeCloseTo`）
   - 包围盒正确
   - 退化输入（半径 0、点数 1）不抛异常
   - 可作为 `FrameByFrameAnimationGenerator` 输入
5. 更新 `docs/animation.md` 的生成器列表与最小示例。

## 完成标准

- [ ] 实现 `generatePoints` 与 `getBoundingBox`
- [ ] 加入 barrel 导出，可从包根导入
- [ ] 测试覆盖正常、边界、退化
- [ ] 文档已更新
- [ ] `pnpm typecheck && pnpm test` 通过
