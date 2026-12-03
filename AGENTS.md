# AGENTS.md

> 供 AI 编码 Agent 阅读的仓库事实与约定。通用的测试执行/Review 规范见 [docs/agent-testing.md](docs/agent-testing.md)，GitHub Pages 发布核验见 [docs/agent-release.md](docs/agent-release.md)。
> 修改本文件需同步更新相关代码描述。

## 项目概述

沸点火锅点单与门店履约概念演示应用（`hdl-order-demo`）。React SPA，业务逻辑全部在浏览器内存中运行，不依赖后端 API。`server/` 仅为可选的健康检查 Express 应用，不参与核心链路。

主流程视图状态机：`home → welcome → menu → order → checkout`。视图经 hash 路由与 URL 一一对应（`#/home`、`#/welcome`、`#/menu`、`#/order`、`#/checkout`），支持深链接与浏览器前进/后退；选用 hash 模式（非 History 模式）以兼容 Vite `base './'` 与 GitHub Pages 子路径部署。

附加视图 `#/package`（双11套餐详情页）不改变主流程顺序：进入点餐页自动弹出套餐推销弹窗，弹窗按钮进入详情页；购买记录与核销码仅存前端内存态（`AppState.packagePurchase`），与菜品购物车/订单金额解耦，刷新或演示重置即清空。

## 技术栈

React 18 · TypeScript ~5.6 · Vite 6 · Tailwind CSS 3.4 · Radix UI（Dialog）· lucide-react · class-variance-authority · qrcode.react（本地 SVG 二维码）· i18next（中/英）· Playwright（E2E）。状态用 `useReducer` 内存态管理；ESM；路径别名 `@` → `src/`。

## 目录结构

```
src/
├── main.tsx               # 入口，挂载 React
├── App.tsx                # 根组件：useReducer + 视图路由 + 全局布局
├── types.ts               # AppState / AppAction / Product / CartItem / OrderItem / ServiceRequest / Package*
├── i18n.ts                # i18next 初始化 + zh/en 资源
├── index.css              # 基础样式、老人模式、过渡、自定义 utilities
├── state/orderReducer.ts  # 订单/购物车/服务/售罄/支付/套餐购买 reducer
├── data/menu.ts           # 菜品/分类/桌台静态数据
├── data/package.ts        # 双11套餐静态数据（原价 277 / 活动价 199 / 7 道菜品）
├── hooks/useElderlyMode.ts# 老人模式：localStorage + html.elderly
├── hooks/useTheme.ts      # 主题：localStorage + html.dark + theme-color
├── hooks/useViewRoute.ts  # 视图 ↔ URL hash 双向同步（含深链接/非法地址纠正）
├── lib/utils.ts           # cn（类名合并）、money（¥ 格式化）
├── lib/packageCode.ts     # 12 位数字核销码生成（crypto + 降级）
├── components/            # 页面组件（HomeView/WelcomeView/MenuView/OrderView/CheckoutView/PackageView 对应各视图）；PackageView 与 OrderView 复用 RedemptionCode 核销码组件；通用件在 components/ui/（button、dialog）
└── assets/                # hotpot/broth/beef/vegetables 图片
e2e/super-spicy.spec.ts    # 超级辣风险提示 E2E 验收
e2e/view-routing.spec.ts   # 视图 URL hash 路由 E2E 验收
e2e/theme-toggle.spec.ts   # 深色主题切换/持久化/叠加 E2E 验收
e2e/double-11-package.spec.ts # 双11套餐推销弹窗/详情购买/核销码 E2E 验收
index.html                 # 入口，含初始化语言与主题的内联脚本
tailwind.config.js         # 自定义色板；vite.config.ts 配 base './' 与 @ 别名
playwright.config.ts       # E2E 配置
```

> 页面级视图组件统一以 `*View.tsx` 命名，文件名与视图状态一一对应（`home`→`HomeView`、`welcome`→`WelcomeView`…）。新增视图时同步：`ViewName` 类型、`useViewRoute` 的 `VIEWS`、对应 `*View.tsx` 组件。

## 样式约定

颜色类名直接硬编码在 JSX（如 `bg-rice-100`、`text-charcoal-900`、`border-charcoal-900/5`），不用 CSS 变量或语义 token 层，新组件沿用此模式。

`tailwind.config.js` 的自定义色板：

| 色系 | 色阶 | 用途 |
| --- | --- | --- |
| rice | 50 `#fffdf8` / 100 `#fbf5ea` / 200 `#f3e6d0` / 300 `#d8ccbb` | 背景、卡片、次级面板；深色下 100/200/300 为文字 |
| charcoal | 500 `#5f5b55` / 700 `#34312d` / 800 `#2a2521` / 900 `#211f1c` / 950 `#151210` | 文字、深色背景；深色下 950 页面 / 900 卡片 / 800 内嵌面板 / 700 控件 |
| chili | 50 `#fff1ef` / 100 `#ffddd8` / 400 `#f26a58` / 500 `#e13b2b` / 600 `#c92f21` / 700 `#a9231a` | 按钮、强调、徽章；深色下 400 文字、600 实心按钮 |
| amber | 100 `#fff2c7` / 400 `#f5b83f` / 500 `#e69b18` | 徽章、进度色 |

主题为两档手动切换（浅色默认 / 深色），`tailwind.config.js` 配置 `darkMode: 'class'`，`html.dark` 为唯一开关；深色样式一律通过追加 `dark:` 变体实现，浅色类名保持不变。`index.html` 内联脚本在 React 挂载前按 `localStorage['color-theme']` 预置 `html.dark` 与 `meta[name="theme-color"]`（深色 `#151210` / 浅色 `#fbf5ea`），避免首屏浅色闪烁。全局颜色/字号变化有 250ms 过渡（`src/index.css`），主题与老人模式切换无需额外动画。

## 编码约定

- 页面组件放 `src/components/`，通用件放 `src/components/ui/`；弹窗用封装的 `Dialog`，按钮用 CVA `Button`（default/secondary/outline/ghost），图标用 lucide-react 并靠 `currentColor` 继承。
- 样式只用 Tailwind 类名，不用 CSS Modules / styled-components。
- 新增 i18n 文案在 `src/i18n.ts` 的 zh/en 两处同步添加，按功能分组（`common.`、`menu.`、`cart.`、`order.` 等）。
- 新增 `localStorage` 持久化一律 `try/catch` 包裹，不可用时降级内存态；现有 key：`i18nextLng`、`elderly-mode`（`true`/`false`）、`color-theme`（`light`/`dark`，默认 `light`）。
- 深色新增文字只用实色色阶（`rice-100/200/300`、`chili-400`、`amber-400`、`emerald-400`），保证 WCAG AA；深色与老人模式独立可叠加，不修改既有 `.elderly` 规则。
- 需要在 React 挂载前设置 html 属性/class 时，扩展 `index.html` 的内联脚本。
- npm 源默认走 `https://registry.npmmirror.com`（见根目录与 `server/.npmrc`）。

## 验证命令

| 命令 | 作用 |
| --- | --- |
| `npm ci` / `npm install` | 安装依赖（缺 `node_modules` 时先装） |
| `npm run build` | `tsc -b && vite build`，产物到 `dist/` |
| `npm run lint` | ESLint，零警告通过 |
| `npx tsc -b --noEmit` | 仅类型检查 |
| `npx playwright test` | E2E，webServer 自动拉起 `npm run dev` |

E2E 的执行约束（浏览器来源、报告路径、批量修复、不重跑等）与用例编写/自审规范见 [docs/agent-testing.md](docs/agent-testing.md)。

## 不要做

- 不引入额外的 UI 库或设计系统框架。
- 不使用 CSS Modules 或 styled-components。
- 不修改 `server/`（仅健康检查，无业务逻辑）。
- 不引入后端 API 调用，所有数据为前端内存态。
