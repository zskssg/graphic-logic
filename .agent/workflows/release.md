# 工作流：发布 npm

## 1. 发布前检查

- [ ] 工作区干净，无未提交改动
- [ ] `pnpm typecheck` 通过
- [ ] `pnpm test` 全绿
- [ ] `pnpm build` 成功，`dist/` 含 `.js`、`.mjs`、`.d.ts`
- [ ] 公共 API 变化已记录，破坏性变更确认走 major
- [ ] `docs/` 与中英文 README 已同步

## 2. 确定版本

| 变更类型 | 版本位 |
| --- | --- |
| 修复、内部优化 | patch |
| 新增兼容能力 | minor |
| 删除/重命名导出、改签名 | major |
| 预发布 | `-alpha.N` / `-beta.N` / `-rc.N` |

## 3. 执行

```bash
# 1. 修改 package.json 的 version
# 2. 本地验证
pnpm typecheck
pnpm test
pnpm build

# 3. 提交与打 tag
git add package.json
git commit -m "chore(release): vX.Y.Z"
git tag vX.Y.Z
git push origin main
git push origin vX.Y.Z
```

## 4. 发布后校验

- GitHub Actions `Publish NPM Package` 全部步骤通过。
- `npm view graphic-logic@X.Y.Z version` 返回目标版本。
- 检查 npm 页面文件列表与 provenance。
- 确认 GitHub Release 与 tag 对应。

## 5. 失败处理

- 流水线失败时先查日志定位具体步骤，不重复推送同一 tag。
- 若版本已部分发布，不再复用该版本号，修复后递增新版本重新发布。
