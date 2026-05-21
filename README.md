# 原神攻略站（样例）

本仓库包含一个静态网站骨架，演示主页与两个样例攻略页面。

快速尝试：

使用 Python 内置服务器（推荐）：

```bash
cd "d:/桌面/1"
python -m http.server 8000
# 然后在浏览器打开 http://localhost:8000
```

或直接用 VS Code 的 Live Server 插件打开 `index.html`。

下一步建议：添加更多攻略内容、搜索索引、以及部署到 GitHub Pages 或静态主机。

生成器：

项目提供一个简单的生成脚本，可以从 `data/guides.json` 与 `templates/guide.html` 批量生成 `guides/` 页面。

运行（需要安装 Node.js）：

```bash
cd "d:/桌面/1"
# 使用 node 直接运行
node scripts/generate.js

# 或使用 npm 脚本
npm run build
```

生成后会在 `guides/` 下写入所有条目对应的 HTML 文件，适合维护数据驱动的攻略页。

注意：构建脚本会在生成前自动清理 `guides/` 目录（删除旧的生成文件），请确保将任何手动修改的页面备份到其他位置。

备份：构建之前，脚本会将当前的 `guides/` 整个目录移动到 `guides_backup/<timestamp>/`，以便保留历史输出。若移动失败会回退为复制再删除。

备份清单：每次备份操作都会记录到 `guides_backup/backup-log.json`，包含时间戳、备份目录、文件数量、备份方式以及当前保留上限。

保留数量：脚本会默认保留最近 5 个备份；如需更改，可在运行时设置环境变量 `MAX_BACKUPS`（例如 `MAX_BACKUPS=10 node scripts/generate.js`）。

图片部署说明：构建时脚本会把 `data/guides.json` 中 `image` 字段引用的文件从仓库 `images/` 复制到每次生成的 `guides/assets/images/` 目录，生成的页面会引用 `assets/images/<name>`，便于直接将 `guides/` 目录部署到静态主机。

部署到 GitHub Pages：

- 已添加 GitHub Actions 工作流 `.github/workflows/deploy.yml`，在你将仓库推送到 GitHub 后，向 `main` 分支的每次 `push` 将触发构建并把 `guides/` 内容发布到 `gh-pages` 分支。
- 要启用 Pages：在 GitHub 仓库 Settings -> Pages 中，将来源设置为 `gh-pages` 分支并选择根目录（/）。

本地测试：

```bash
cd "d:/桌面/1"
# 构建并检查生成结果
npm ci
npm run build
# 本地查看
python -m http.server 8000 -d guides
# 然后访问 http://localhost:8000
```
