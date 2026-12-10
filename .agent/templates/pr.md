# Pull Request

## 变更说明

{做了什么，为什么做。关联 Issue：}

## 变更类型

- [ ] 新功能（feat）
- [ ] 缺陷修复（fix）
- [ ] 重构（refactor）
- [ ] 文档（docs）
- [ ] 测试（test）
- [ ] 构建 / CI（build / ci）

## 影响范围

- 模块：
- 公共 API 变化：无 / 有（说明）
- 是否破坏兼容：否 / 是（需 major）

## 验证

- [ ] `pnpm typecheck` 通过
- [ ] `pnpm test` 通过
- [ ] `pnpm build` 通过（涉及导出或构建配置时）
- [ ] 新增/修改的行为有测试覆盖
- [ ] `docs/` 与中英文 README 已同步（涉及 API 时）

## 自查

- [ ] 无无关改动与调试残留
- [ ] 未删除既有导出或兼容别名
- [ ] 未修改 `examples/` 的既有 UI 样式
- [ ] 提交信息符合 Conventional Commits
