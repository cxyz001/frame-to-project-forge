# 智慧物流可视化大屏

[在线体验](https://cxyz001.github.io/frame-to-project-forge/) · [源代码](https://github.com/cxyz001/frame-to-project-forge)

从运营总览进入仓库场景，暂停或恢复作业动态。切换到运输车辆，选中车辆后点击货箱查看对应记录。仓储货架支持切换货架和库位，货物追踪页展示所选货件的流转进度。

## 实现与取舍

React 和 TypeScript 管理视图状态，TanStack Router 组织四个页面，Recharts 绘制趋势。仓库场景按需加载，避免把场景渲染代码放入首屏主包。GitHub Pages 使用相对资源路径和哈希路由，子页刷新无需服务端重写。

演示数据来自 src/data/mock，页面定时更新指标。当前未连接真实仓储系统，刷新会重置操作状态。后续优先保存操作上下文，再接入实时库存和异常事件，最后优化大场景加载。

## 本地运行

使用 Node.js 22.20 和 npm。

~~~sh
npm ci
npm run dev
~~~

运行 npm test 执行测试，npx tsc --noEmit 检查类型。npm run build 构建 TanStack Start 应用。npm run build:pages 生成静态目录 dist，使用 npx vite preview --config vite.pages.ts 预览。
