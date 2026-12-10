# 项目事实

## 基本信息

| 项 | 值 |
| --- | --- |
| 包名 | `graphic-logic` |
| 版本 | 见 `package.json` |
| 许可证 | LGPL-3.0-only |
| 包管理器 | pnpm@10.30.3 |
| 构建工具 | tsup（CJS + ESM + d.ts，target ES2020，开启 minify / treeshake / sourcemap） |
| 测试框架 | Vitest 4 |
| 类型系统 | TypeScript 6，strict 全开 |
| 代码检查 | oxlint 1.97（`.oxlintrc.json`） |
| 代码格式 | oxfmt 0.82（`.oxfmtrc.json`） |

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm install` | 安装依赖 |
| `pnpm dev` | tsup watch 构建 |
| `pnpm build` | 生产构建，输出到 `dist/` |
| `pnpm test` | Vitest 单次运行 |
| `pnpm test:run` | Vitest 强制单次运行（`check` 使用） |
| `pnpm test:watch` | Vitest watch |
| `pnpm typecheck` | 按 `tsconfig.json` 检查 `src/` |
| `pnpm typecheck:test` | 按 `tsconfig.test.json` 检查 `test/` |
| `pnpm lint` | oxlint 规则检查 |
| `pnpm lint:fix` | oxlint 自动修复 |
| `pnpm format` | oxfmt 格式化 `src`、`test`、`tsup.config.ts` |
| `pnpm format:check` | 格式校验，CI 使用 |
| `pnpm check` | lint + format + typecheck + test |

## 模块职责

| 目录 | 职责 | 对外入口 |
| --- | --- | --- |
| `src/geometry/` | `Point`、`Line`、`Rectangle`、`Circle` 等基础几何对象 | `geometry/index.ts` |
| `src/logic/LogicGate.ts` | 布尔逻辑门与门间连接 | `logic/index.ts` |
| `src/logic/scheduler/` | 时间/优先级/队列/分组调度器，含 `CocosScheduler` | `scheduler/index.ts` |
| `src/logic/state-machine/` | 基础、层级、下推状态机 | `state-machine/index.ts` |
| `src/logic/process/` | 流程编排引擎、节点、模板、平台适配 | `process/index.ts` |
| `src/logic/behavior-tree/` | 行为树组合/装饰/叶子节点与优化 | `behavior-tree/index.ts` |
| `src/animation/` | 动画接口、图形生成器、变换、帧生成器 | `animation/index.ts` |
| `src/utils/math.ts` | 无副作用数学工具 | `src/index.ts` |
| `src/types.ts` | 跨模块公共类型 | `src/index.ts` |

## 公共 API 边界

- 根入口 `src/index.ts` 仅做 `export *` 汇总，不写实现。
- 子模块 `index.ts` 负责本模块导出；新增文件必须加入对应 barrel。
- 兼容别名只增不删，例如 `logic/index.ts` 中的 `TimeScheduler`、`CocosTimeScheduler`、`SchedulerManager`。
- 破坏性变更（删除/重命名导出、改签名、改返回值语义）必须升 major。

## 运行环境

- 目标环境：Node、浏览器、Cocos Creator、微信小游戏等。
- 环境检测与引擎差异集中在 `src/logic/process/platform-adapter.ts`，通过 `getEnvironment()` 返回 `EnvironmentInfo`。
- 库本身不包含渲染层，只输出点集/帧数据，由调用方绘制。

## 发布链路

1. 更新 `package.json` 的 `version`。
2. 打 tag `vX.Y.Z`（预发布支持 `-alpha` / `-beta` / `-rc`）并推送。
3. GitHub Actions `Publish NPM Package` 执行：安装 → `npm test` → `npm publish --provenance` → 创建 GitHub Release。
4. 发布目标为 `https://registry.npmjs.org/`，本地安装源配置为 npmmirror（见 `package.json` 的 `config.registry`）。

## 文档体系

- `README.md` / `README.en.md`：中英文入口与快速开始。
- `docs/`：按模块拆分（geometry、logic、animation、behavior-tree、process-orchestration、state-machine、time-scheduler）。
- `DESIGN.md`：二维图形生成与动画变换的系统设计，架构级变更时更新。
