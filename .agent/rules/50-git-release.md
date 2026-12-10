# 50 Git 与发布

## 提交信息

格式：`<type>(<scope>): <中文描述>`

- type：`feat` / `fix` / `docs` / `refactor` / `test` / `perf` / `build` / `ci` / `chore` / `revert`
- scope 可选：`geometry` / `logic` / `animation` / `scheduler` / `docs` / `release`
- 示例：`feat(animation): 添加椭圆图形生成器`

## 提交粒度

- 一个提交只解决一件事。
- 功能提交必须包含对应测试。
- 不提交构建产物与临时文件；`.vscode/settings.json` 已受版本管理，修改需说明原因。

## 版本规则

- 遵循 SemVer：修复 `patch`、新增兼容能力 `minor`、破坏性变更 `major`。
- 公共 API 的删除、重命名、签名变化一律视为破坏性变更。

## 发布流程

1. 更新 `package.json` 的 `version`。
2. 本地校验：`pnpm typecheck && pnpm test && pnpm build`。
3. 提交：`chore(release): vX.Y.Z`。
4. 打 tag 并推送：`git tag vX.Y.Z` → `git push origin vX.Y.Z`。
5. 等待 GitHub Actions `Publish NPM Package` 全部通过。
6. 校验 npm 上的版本、文件列表与 provenance，确认 GitHub Release 已生成。

## 禁止

- 手动 `npm publish` 绕过 CI。
- 对已发布的 tag 重新打版本或强推。
- 在测试未通过时发版。
- 预发布版本使用正式版本号（应使用 `-alpha` / `-beta` / `-rc` 后缀）。
