# HighLower

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 15.2.11.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Deploy with Nginx

Build the application and copy the generated files to the Nginx web root:

```bash
npm ci
npm run build
sudo mkdir -p /var/www/high-lower
sudo cp -r dist/high-lower/. /var/www/high-lower/
```

Install the provided site configuration and reload Nginx:

```bash
sudo cp deploy/nginx/high-lower.conf /etc/nginx/conf.d/high-lower.conf
sudo nginx -t
sudo systemctl reload nginx
```

The configuration serves the Angular application and proxies `/api/` to
`http://47.114.102.203/`. It strips the `/api` prefix, so
`/api/user/login` is forwarded as `/user/login`, matching `proxy.conf.json`.
Update `server_name`, `root`, or `listen` if the server uses a domain name,
different web root, or HTTPS.

## GitHub Actions 自动部署到阿里云 ECS

`.github/workflows/deploy-ecs.yml` 在 `master` 分支发生 push 或手动触发时执行：

1. `npm ci` 并以生产模式构建（`--base-href /`）。
2. 将 `dist/high-lower` 打包上传到 ECS。
3. 在 ECS 上解压到临时目录后原子替换 `/var/www/kb-frontend`，并保留最近 5 份备份。
4. 请求 `http://127.0.0.1/` 做健康检查；失败时自动回滚到上一版本。

### 需要配置的 Secrets

在 GitHub 仓库 **Settings → Secrets and variables → Actions → New repository secret** 添加：

| 名称 | 说明 |
| --- | --- |
| `ECS_SSH_PRIVATE_KEY` | 可登录 ECS 的 SSH 私钥全文（包含 `BEGIN`/`END` 行）。不要提交到仓库。 |

可选 Variables（不配置时使用默认值）：

| 名称 | 默认值 |
| --- | --- |
| `ECS_HOST` | `47.114.102.203` |
| `ECS_USER` | `root` |
| `ECS_PORT` | `22` |
| `ECS_DEPLOY_PATH` | `/var/www/kb-frontend` |

### 触发方式

- 推送到 `master`：`git push origin master`
- 手动触发：GitHub 仓库 **Actions → Deploy frontend to Aliyun ECS → Run workflow**

部署目录需与 Nginx 中的 `root /var/www/kb-frontend;` 保持一致。该流程只更新静态文件，不需要 reload Nginx。

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
