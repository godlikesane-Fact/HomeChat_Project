# 系统设计概述

## 技术栈
- 后端：Node.js 18 + Express，提供 REST API 并托管前端静态资源
- 数据库：SQLite（使用 better-sqlite3 同步驱动，便于部署与备份）
- 前端：Vite + React + TypeScript，构建单页应用，在 Express 中以静态资源形式发布

## 数据模型
- 表 `messages`
  - `id` INTEGER PRIMARY KEY AUTOINCREMENT
  - `parent_id` INTEGER，允许为空（为空表示顶级吐槽，非空表示回复；引用 `messages.id`）
  - `content` TEXT NOT NULL，存储吐槽或回复正文
  - `created_at` DATETIME NOT NULL，默认 `CURRENT_TIMESTAMP`

父子层级结构允许多级回复，也便于后续扩展（例如增加头像、标签等字段）。

## API 设计
- `GET /api/messages`
  - 返回所有顶级吐槽及其嵌套回复，按 `created_at` 逆序排列顶级吐槽，回复按时间正序。
- `POST /api/messages`
  - 请求体 JSON：`{ content: string, parentId?: number }`
  - 创建新吐槽或回复，返回包含新记录的完整对象。
  - 基本校验：`content` 非空且长度不超过配置上限（暂定 1000 字符）。
- 后续可扩展：例如删除接口、分页查询、关键词过滤等。

## 前端交互流程
- 首页加载时调用 `GET /api/messages`，渲染所有吐槽与回复树。
- 顶部提供“发表吐槽”输入框与提交按钮。
- 每条吐槽下提供“回复”按钮，展开局部回复编辑框并调用 `POST /api/messages`（带 `parentId`）。
- 提交成功后在前端局部更新列表（或重新拉取数据），并对新消息滚动定位。
- 时间戳显示采用本地格式化（例如 `YYYY-MM-DD HH:mm`），保持易读；同时保留原始时间以便排序。

## 部署与运行
- 后端提供单个 `npm run dev`（开发模式）与 `npm run build && npm run start`（生产模式）脚本。
- 局域网内运行时，通过配置 `HOST=0.0.0.0` 暴露服务，供家庭成员访问（例如 `http://<本机IP>:端口`）。
- 日后上云时，可直接将同一 Node.js 应用部署至云主机，并维护 SQLite 备份或迁移至云数据库。
