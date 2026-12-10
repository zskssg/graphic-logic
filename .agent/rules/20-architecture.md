# 20 架构与模块边界

## 分层

```
src/index.ts          # 公共 API 汇总，不写实现
├── geometry/         # 基础几何对象，最底层
├── animation/        # 依赖 geometry，产出点集与帧
├── logic/            # 独立逻辑能力，不依赖 geometry / animation
├── utils/            # 纯函数，被任意模块复用
└── types.ts          # 公共类型
```

## 依赖规则

- 允许：`animation → geometry`、任意模块 → `utils`、任意模块 → `types`。
- 禁止：`geometry → animation`、`geometry → logic`、`logic → animation`、`utils → 业务模块`。
- 禁止通过上层 `index.ts` 互相引用；模块内部引用具体文件。
- 平台差异只在 `src/logic/process/platform-adapter.ts` 判断，业务代码不直接访问 `window.cc`、`wx` 等全局对象。

## 扩展点

### 新增图形生成器

- 位置：`src/animation/generators/XxxShapeGenerator.ts`
- 实现 `ShapeGenerator`：`generatePoints(): Point[]`、`getBoundingBox(): Rectangle`
- 点数参数做下限保护（参考 `LineShapeGenerator` 最少 2 点）
- 退化输入（零半径、零长度、重合点）不得抛异常，返回空数组或重复点等确定结果
- 在 `generators/index.ts` 导出

### 新增动画变换

- 位置：`src/animation/transformations/XxxTransformation.ts`
- 实现 `Transformation`，或继承 `base.ts` 的 `EasedTransformation` 复用缓动逻辑
- 签名：`apply(point, frame, totalFrames, pointIndex?, totalPoints?): Point`
- 必须返回新 `Point`，不修改入参；进度统一用 `getProgress` 计算
- 在 `transformations/index.ts` 导出

### 新增逻辑能力

- 状态机：继承 `state-machine/BaseStateMachine.ts`
- 行为树节点：实现 `behavior-tree/interfaces.ts` 中的节点接口
- 调度器：继承 `scheduler/BaseScheduler.ts`
- 流程节点：实现 `process/interfaces.ts` 中的节点接口
- 新增能力必须在对应子模块 `index.ts` 导出，并从 `logic/index.ts` 透出

## 稳定性

- 兼容别名（`TimeScheduler` 等）只增不删。
- 公共类型变更同步 `src/types.ts` 与 `docs/`。
- 接口扩展优先新增可选参数，不改变既有参数含义与顺序。
