# .agent 规范索引

本目录是 `graphic-logic` 的 AI 协作规范库，与具体 AI 工具无关。根目录 [`AGENTS.md`](../AGENTS.md) 是入口，本文件是导航。

## 目录结构

```
.agent/
├── README.md          # 本索引
├── project.md         # 项目事实：架构、命令、边界、发布链路
├── rules/             # 常驻规则，按编号顺序加载
├── workflows/         # 可复用任务流程（SOP）
├── skills/            # 通用技能，供任意 agent 发现与执行
└── templates/         # ADR、PR 等模板
```

## 场景导航

| 场景 | 文件 |
| --- | --- |
| 了解项目全貌与模块边界 | [`project.md`](./project.md) |
| 通用工作方式与红线 | [`rules/00-core.md`](./rules/00-core.md) |
| 代码风格与命名 | [`rules/10-code-style.md`](./rules/10-code-style.md) |
| 架构与扩展点 | [`rules/20-architecture.md`](./rules/20-architecture.md) |
| 测试编写 | [`rules/30-testing.md`](./rules/30-testing.md) |
| 文档同步 | [`rules/40-docs.md`](./rules/40-docs.md) |
| Git 提交与发版 | [`rules/50-git-release.md`](./rules/50-git-release.md) |
| 开发新功能 | [`workflows/feature.md`](./workflows/feature.md) |
| 排查并修复缺陷 | [`workflows/bugfix.md`](./workflows/bugfix.md) |
| 发布 npm 版本 | [`workflows/release.md`](./workflows/release.md) |

## 技能（Skills）

| 技能 | 用途 |
| --- | --- |
| [`add-shape-generator`](./skills/add-shape-generator/SKILL.md) | 新增 `ShapeGenerator` 图形生成器并补齐导出、测试、文档 |
| [`add-transformation`](./skills/add-transformation/SKILL.md) | 新增动画 `Transformation` 变换并补齐导出、测试、文档 |
| [`release-npm`](./skills/release-npm/SKILL.md) | 按语义化版本发布到 npm 并校验 CI |

每个技能为独立目录，必须包含 `SKILL.md`，frontmatter 提供 `name` 与 `description`，正文描述触发条件、步骤与校验标准。

## 维护约定

1. **单一事实来源**：规则只在本目录与根 `AGENTS.md` 维护，其他工具的配置文件只做引用，不复制规则。
2. **编号稳定**：`rules/` 文件名编号代表加载顺序，新增规则追加编号，不改已有编号。
3. **同步索引**：新增、重命名或删除文件后，同步更新本文件与 `AGENTS.md` 的「开工前必读」。
4. **规则可执行**：每条规则应能对应到具体动作或校验命令，避免只写原则。
5. **与代码一致**：规范变化若源于代码约定变化，同一次提交内完成规则更新。
