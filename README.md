# Una

基于 Solid 2.0 和 Vite 的中英文个人网站。修改前阅读 [AGENTS.md](./AGENTS.md)。

## 本地运行与发布

```sh
pnpm install
pnpm dev
```

```sh
pnpm build
```

将 `dist/client` 部署到能够把目录 URL 映射到目录内 `index.html` 的静态托管服务。Solid 在构建时渲染页面，`prerender-crawler` 从中英文各栏目跟踪站内链接，把列表、文章、项目和作品详情等路由写入静态目录。构建过程中生成的服务端产物只用于预渲染。

## 内容维护

- 文章放在 `src/content/zh/` 和 `src/content/en/`。同一篇文章的两个语言版本使用相同文件名。
- Markdown 文件顶部用两行 `---` 包围 JSON 元数据。字段为 `title`、ISO 日期 `date`、`summary`、标签数组 `tags` 和精选标记 `featured`。
- 项目、作品和标签名在 `src/content/index.js`。站名、导航和简介在 `src/site.js`。
- Notebook 初始单元在 `src/notebook/initial.json`。顶栏右上角图标开关工作区；分栏和全屏共用当前页面会话，刷新才开启新会话。运行全部按顺序执行代码单元，在首个错误处暂停。重启内核保留单元，清空输出移除单元的可见输出。
