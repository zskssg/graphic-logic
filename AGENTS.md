# AGENTS.md

> 本文件是本仓库所有 AI 编码工具（Codex / Cursor / Copilot / Claude Code / Trae 等）的唯一入口。
> 详细规则、流程与技能统一存放在 `.agent/`，这里只保留必须始终生效的内容。

## 项目定位

`graphic-logic` 是一个 TypeScript 图形化逻辑库，提供几何计算、逻辑门、行为树、状态机、流程编排、时间调度与动画生成能力，面向 Web 前端、Cocos 小游戏、微信小游戏等运行环境。

- 包管理器：pnpm 10.30.3（不要用 npm / yarn 安装依赖）
- 语言与构建：TypeScript 6 + tsup，产物 CJS + ESM + d.ts，target ES2020
- 测试：Vitest 4
- 代码规范：oxlint（规则）+ oxfmt（格式），配置见 `.oxlintrc.json` / `.oxfmtrc.json`
- 许可证：LGPL-3.0-only

## 开工前必读

按任务加载，不要一次性通读全部文件：

| 任务 | 必读 |
| --- | --- |
| 任何改动 | `.agent/rules/00-core.md` |
| 写代码 | `.agent/rules/10-code-style.md`、`.agent/rules/20-architecture.md` |
| 加功能 | `.agent/workflows/feature.md` |
| 修 Bug | `.agent/workflows/bugfix.md` |
| 写/改测试 | `.agent/rules/30-testing.md` |
| 改公共 API / 文档 | `.agent/rules/40-docs.md` |
| 提交 / 发版 | `.agent/rules/50-git-release.md`、`.agent/workflows/release.md` |

## 硬性规则

1. **先方案后编码**：涉及 3 个以上文件、公共 API 或构建配置的改动，先给出文件清单、接口变化、测试计划与风险，确认后再动手。
2. **最小改动**：只改与任务直接相关的代码，不顺手重构；格式统一交给 oxfmt（`pnpm format`），不手工调整缩进与换行。
3. **公共 API 稳定**：`src/index.ts` 及其子模块 `index.ts` 导出的内容即公共 API。删除/重命名导出、修改方法签名或返回值，必须按 major 版本处理并在方案中显式说明。
4. **不许"改测试让它过"**：测试预期代表既有契约；只有需求变更时才调整，并在提交说明中写明原因。
5. **不擅自改视觉样式**：`examples/` 下的页面结构、样式与布局是既定 UI，除任务明确要求外不得调整。
6. **不引入新依赖**：确有必要时，先说明用途、体积影响与替代方案。
7. **改完必须自检**：`pnpm check` 通过（lint + 格式 + 类型 + 测试）；涉及构建或导出时再跑 `pnpm build`。
8. **不提交产物**：`dist/`、`node_modules/`、`.env`、日志与临时文件不得进入提交。
9. **不绕过工具**：不得通过修改 `.oxlintrc.json` / `.oxfmtrc.json` 或内联注释来消除告警；确需调整规则时先说明原因，并在同一提交中修复存量。

## 常用命令

```bash
pnpm install          # 安装依赖
pnpm dev              # tsup watch 构建
pnpm build            # 生产构建
pnpm test             # Vitest 单次运行
pnpm test:run         # Vitest 强制单次运行（check 使用）
pnpm test:watch       # Vitest watch
pnpm typecheck        # 源码类型检查
pnpm typecheck:test   # 测试类型检查
pnpm lint             # oxlint 规则检查
pnpm lint:fix         # oxlint 自动修复
pnpm lint:ci          # CI 用，告警视为失败
pnpm format           # oxfmt 格式化
pnpm format:check     # 格式校验
pnpm check            # 提交前完整校验（lint + format + typecheck + test）
```

## 代码规范与工具链

| 项 | 说明 |
| --- | --- |
| 规则检查 | oxlint，配置 `.oxlintrc.json`；correctness 为 error，suspicious / perf 为 warn |
| 代码格式 | oxfmt，配置 `.oxfmtrc.json`；单引号、100 列、2 空格、分号、尾逗号 |
| 检查范围 | `src/`、`test/`、`tsup.config.ts`；`examples/`、`docs/` 不纳入 |
| CI 校验 | `pnpm lint:ci`（`--deny-warnings`）+ `pnpm format:check`，任一失败即阻止发布 |

- 提交前必须运行 `pnpm check`，不要只跑 `pnpm test`。
- 能自动修复的优先用 `pnpm lint:fix` 与 `pnpm format`，其余按提示手工修复。
- 新增或调整规则需同步更新 `.agent/rules/10-code-style.md`。
- `typescript/no-explicit-any` 暂未开启，新增代码仍按规范避免 `any`。

## 目录地图

```
src/
├── geometry/       # Point / Line / Rectangle / Circle
├── logic/          # LogicGate、TimeScheduler、scheduler、state-machine、process、behavior-tree
├── animation/      # 动画接口、图形生成器、变换、帧生成器
├── utils/          # 纯函数工具（math）
├── types.ts        # 公共类型
└── index.ts        # 根导出（公共 API 边界）
test/               # Vitest 测试，结构镜像 src/
docs/               # 使用文档，按模块拆分
examples/           # 浏览器演示与性能测试（既有 UI，勿擅改）
```

## 依赖方向

```
geometry ← animation
utils    ← 任意模块
logic    独立（不依赖 animation / geometry）
types    被所有模块引用
```

- 禁止 `geometry` 反向依赖 `animation` / `logic`。
- 禁止通过上层 `index.ts` 造成循环引用；模块内部引用具体文件，对外由各层 `index.ts` 汇总导出。
- 平台差异（Cocos / 微信 / Node / 浏览器）只在 `src/logic/process/platform-adapter.ts` 处理，不要在业务代码里散落 `window`、`cc` 判断。

## 提交与发布

- 提交信息遵循 Conventional Commits，中文描述，例如 `feat(animation): 添加椭圆图形生成器`。
- 发布由 tag 触发：`vX.Y.Z` → GitHub Actions 依次执行 lint、格式校验、测试与 npm 发布。
- 详细步骤见 `.agent/rules/50-git-release.md` 与 `.agent/workflows/release.md`。

## 索引

完整规范导航见 [.agent/README.md](.agent/README.md)。
