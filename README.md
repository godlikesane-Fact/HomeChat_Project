# 家庭树洞吐槽墙

一个可在家庭局域网内部署的匿名吐槽墙，支持留言与多层回复，所有记录都会标注时间戳。后端使用 Node.js + Express + SQLite，前端使用 React + Vite。

## 功能简介

- 发表匿名吐槽，自动记录 SQLite 时间戳
- 对任意吐槽进行多层树状回复
- 列表自动按时间排序，可手动刷新
- 前端界面简单美观，自适应桌面/移动浏览
- 服务端可直接托管打包后的前端静态资源

## 本地开发环境准备

1. 安装 Node.js（建议 18 及以上版本）与 npm。
2. 在项目根目录执行依赖安装：
   ```bash
   cd server
   npm install
   cd ../client
   npm install
   ```

## 开发模式

- 启动后端（默认端口 3001）：
  ```bash
  cd server
  npm run dev
  ```
- 启动前端（默认端口 5173）：
  ```bash
  cd client
  npm run dev
  ```
  Vite 已配置监听 `0.0.0.0`，确保本机防火墙允许访问后，局域网内其他设备可通过 `http://<本机IP>:5173` 访问前端开发服务器。

> 如果希望前端开发环境直接调用后端 API，可在 `client/.env` 中设置：
> ```env
> VITE_API_BASE_URL=http://localhost:3001
> ```
>
> 然后重新启动前端开发服务器。

## 生产构建与部署

1. 构建前端静态文件：
   ```bash
   cd client
   npm run build
   ```
   构建结果输出在 `client/dist/`。

2. 构建后端并将前端静态资源交给 Express 托管：
   ```bash
   cd server
   npm run build
   npm start
   ```

3. 服务启动后会尝试从 `client/dist` 读取静态文件。若目录存在，
   - 访问 `http://<本机IP>:3001/` 显示前端应用
   - `http://<本机IP>:3001/api/messages` 暴露 REST 接口

4. 若要在局域网中共享，保持服务器机器与访问设备处于同一网段，并在系统防火墙中放行对应端口（3001 或自定义端口）。

## 数据持久化

- SQLite 数据库文件位于 `server/data/home-chat.db`
- 可定期备份该文件以保存历史吐槽
- 若迁移至云主机，可继续使用 SQLite，或改用托管数据库（例如 PostgreSQL），只需调整数据层实现

## 日后上云的建议

- 将服务端部署到云服务器（如轻量应用服务器/云主机），开放 80/443 端口并配置 Nginx 反向代理至 Node 应用
- 申请域名与 HTTPS 证书，确保家庭成员在外网访问时的安全性
- 若访问量增加，可考虑：
  - 引入 Redis 作为缓存
  - 将留言存储迁移至云数据库
  - 增加简单的访问密码或验证码，避免被陌生人滥用

## 项目结构

```
Home_Chat/
├── client/      # React + Vite 前端应用
├── server/      # Express + SQLite 后端服务
├── docs/        # 设计文档
└── README.md
```

欢迎根据家庭需求继续扩展，例如增加图片上传、情绪标签、点赞等功能。
