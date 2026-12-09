---
name: release-npm
description: 按语义化版本发布 graphic-logic 到 npm，包含发布前校验、版本号选择、打 tag 触发 GitHub Actions 以及发布后验证。当用户要求发版、发布 npm 包或创建 release 时使用。
---

# 发布 npm

## 适用场景

用户要求发布新版本、修复已发布版本不可用、或创建正式/预发布 release。

## 前置条件

- 工作区干净，当前分支为发布分支
- 有推送 tag 的权限
- GitHub 仓库已配置 `NPM_TOKEN`

## 步骤

1. 阅读 `.agent/rules/50-git-release.md` 与 `.agent/workflows/release.md`。
2. 运行校验：

```bash
pnpm typecheck
pnpm test
pnpm build
```

3. 按变更类型确定版本位（patch / minor / major，预发布加 `-alpha/-beta/-rc`）。
4. 修改 `package.json` 的 `version`，提交 `chore(release): vX.Y.Z`。
5. 打 tag 并推送：

```bash
git tag vX.Y.Z
git push origin main
git push origin vX.Y.Z
```

6. 等待 GitHub Actions `Publish NPM Package` 完成。
7. 验证：

```bash
npm view graphic-logic@X.Y.Z version
```

同时检查 npm 文件列表、provenance 与 GitHub Release。

## 禁止

- 手动 `npm publish` 绕过 CI
- 测试未通过时发版
- 对已发布 tag 重复使用或强推
- 未更新版本文档就发 major 版本

## 完成标准

- [ ] CI 全部通过
- [ ] npm 可查询到目标版本
- [ ] GitHub Release 已生成
- [ ] 版本号与变更类型匹配
