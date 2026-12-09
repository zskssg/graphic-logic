# 10 代码风格

以现有代码为准，格式与规范由 Oxc 工具链自动执行；不要手工批量格式化无关文件。

## 自动化工具

格式与规范由工具强制执行，不依赖人工约定：

| 工具 | 职责 | 命令 |
| --- | --- | --- |
| oxlint | 规则检查与自动修复 | `pnpm lint` / `pnpm lint:fix` |
| oxfmt | 代码格式化与格式校验 | `pnpm format` / `pnpm format:check` |

- 配置为 `.oxlintrc.json` 与 `.oxfmtrc.json`；修改规则或格式选项需在提交说明中写明原因。
- 提交前运行 `pnpm check`；格式化结果以 oxfmt 输出为准，不手工调整缩进与换行。
- 新增 lint 规则前先确认存量代码可通过，或在同一提交中修复全部告警。
- 规则基线：correctness 为 error，suspicious / perf 为 warn，`--deny-warnings` 在 CI 生效。
- `examples/` 不纳入 lint 与 format 范围。

## 语言与格式

- TypeScript strict 全开，遵循 `tsconfig.json`；不使用 `// @ts-ignore` 绕过类型错误。
- 2 空格缩进、单引号、语句结尾分号、多行参数/数组保留尾逗号。
- 文件编码 UTF-8，换行 LF。
- 注释与 JSDoc 使用中文，与现有代码保持一致。

## 类型

- 公共方法必须有显式返回类型。
- 源码禁止 `any`；平台兼容桥接（如 `platform-adapter.ts` 中的全局对象检测）可用 `unknown` + 类型收窄。
- `noUncheckedIndexedAccess` 已开启：数组下标访问先判空或用局部变量收窄；源码中避免滥用 `!`，测试中允许。
- 对象结构优先用 `interface`，联合类型、映射类型、别名用 `type`。
- 有限状态集合用 `enum`（参考 `EasingFunction`）。
- 不要为了消除报错而把类型放宽为 `any` 或 `object`。

## 命名

| 对象 | 规则 | 示例 |
| --- | --- | --- |
| 类 / 接口 / 枚举 | PascalCase | `CircleShapeGenerator` |
| 方法 / 变量 / 参数 | camelCase | `generatePoints` |
| 常量 | UPPER_SNAKE_CASE | `MAX_FRAME_COUNT` |
| 类文件名 | 与主类同名 PascalCase | `RotateTransformation.ts` |
| 工具 / 接口文件名 | camelCase 或 kebab-case | `platform-adapter.ts` |
| 目录 | kebab-case | `state-machine` |

## 组织

- `generators/`、`transformations/` 下一个文件只放一个主类。
- 接口与类型集中放在模块的 `interfaces.ts`，实现文件引用而非重复定义。
- 不使用 `export default`，统一具名导出。
- 新增文件必须在所属层 `index.ts` 中追加 `export * from './Xxx'`。
- import 顺序：第三方 → 跨模块（`@/` 或相对具体文件）→ 同目录相对路径，组间空一行。
- 模块内部引用具体文件，不引用上层 `index.ts`，避免循环依赖。

## 数值计算

- 角度统一使用弧度与 `Math.PI`。
- 浮点比较使用容差：源码用 `1e-9` 级别阈值，测试用 `toBeCloseTo`；不要用 `===` 比较计算结果。
- 除法、归一化、取模前判断分母为 0 或向量长度为 0 的退化情况。
- 构造函数中对非法参数做保护（如点数下限、半径非负），行为需有测试覆盖。
