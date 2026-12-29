# Git星探 · 像刷小红书一样刷 GitHub

> 一个属于你自己的「GitHub 小红书」：两列瀑布流、渐变封面、刷到好项目就收藏。纯前端、零后端，打开就能用。

**在线体验：<https://sirzxbig-a11y.github.io/gitxingshen/>** · 源码：<https://github.com/sirzxbig-a11y/gitxingshen>

![桌面预览](preview-desktop.png)

![手机预览](preview-mobile.png)

## 这是什么

刷 GitHub 时经常不知道搜什么，只是想随便逛逛，看看最近又有人做了什么好玩的小工具。

**Git星探**把 GitHub 开源项目变成小红书式的信息流：仓库 = 笔记，Star = 点赞，README = 正文。数据来自 GitHub 公开接口，点赞、收藏、浏览记录都只保存在你的浏览器里。

一个完整的项目详情页（带 README 预览）：

![详情页预览](preview-detail.png)

AI 找项目（下面这张是内置 Mock AI 的演示截图，黄色标签里的推荐理由为示例文本；真实使用时由你配置的 DeepSeek 生成）：

![AI 找项目](preview-ai.png)

## 已经有的功能

- **发现**：12 个兴趣分类（推荐 / AI / 效率 / 开发工具 / Web / 移动端 / 学习 / 设计 / 游戏 / 数据 / 运维），瀑布流卡片，「换一批」随机换一批好项目，下滑自动加载更多。
- **热榜**：总榜 + 近 1 / 3 / 7 天新建项目榜，看看最近谁最火。
- **搜索**：按关键词搜项目；详情里的 `#话题` 也能点，直接按 GitHub topic 搜。
- **AI 找项目**：用一句大白话说说需求，AI 先理解需求并生成 GitHub 搜索条件，再从候选项目里挑出 6~12 个最匹配的，逐个写中文推荐理由；结果会记住，下次打开还在。
- **AI 解读**：在任意项目详情页点「✨ AI 解读」，AI 读 README 后用中文讲清楚「它是做什么的 / 亮点 / 适合谁 / 上手提示」，结果缓存在本机，重复看不再重复扣费。
- **详情页**：渐变封面、项目简介、话题、Star / Fork / 语言 / 许可证 / 更新时间、**README 预览**（Markdown 渲染 + 图片 + 相对链接修复）、复制链接、直达 GitHub。
- **点赞 / 收藏**：右上角小红心、小书签一点就行，收藏页集中查看。点得动的按钮在卡片和详情里状态同步。
- **我的**：收藏 / 点赞 / 看过统计、浏览历史、可选填 GitHub Token、清空本地数据。
- **移动端适配**：手机上就是双列瀑布流 + 底部导航（发现 / 热榜 / 收藏 / 我的），带 manifest，可「添加到主屏幕」当 App 用。
- **数据本地化**：没有服务器，没有账号，没有埋点；所有个人数据存在 `localStorage`。

> 说明：GitHub 没有公开的「每日涨星」接口，所以 1 / 3 / 7 天榜用「近 N 天新建的项目按 Star 排序」来近似；总榜是历史 Star 总排行。项目按热度排序，不是真正的个性化推荐算法。

## 3 分钟用起来

### 方式一：直接打开（最简单）

双击 `index.html`，用浏览器打开就能用（已实测 `file://` 直接打开可以正常拉取 GitHub 数据）。

### 方式二：本地小服务（推荐）

需要 Node.js 18+：

```bash
cd gitxingshen
node serve.mjs
# 打开 http://127.0.0.1:5179
```

零依赖，只监听本机。想换端口：`PORT=8080 node serve.mjs`。

### 方式三：发布到网上（免费）

这是一个纯静态站点，没有任何构建步骤。以 GitHub Pages 为例：

1. 在 GitHub 新建一个仓库（比如 `gitxingshen`），把本文件夹里的全部文件推上去：

   ```bash
   cd gitxingshen
   git init
   git add .
   git commit -m "Git星探：像刷小红书一样刷 GitHub"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/gitxingshen.git
   git push -u origin main
   ```

2. 打开仓库的 **Settings → Pages**，Source 选 **Deploy from a branch**，分支选 `main`、目录选 `/ (root)`，保存。
3. 等一两分钟，访问 `https://<你的用户名>.github.io/gitxingshen/`。

也可以用 Netlify Drop、Cloudflare Pages 之类的服务直接拖整个文件夹上去，同样免费。

**手机使用**：发布到 GitHub Pages 后，用手机浏览器打开，分享菜单选「添加到主屏幕」，就会有一个叫「Git星探」的桌面图标，打开是全屏的，像 App 一样。

### 可选：填一个 GitHub Token

不填也能用，只是 GitHub 未登录时「搜索接口」限制约 **10 次 / 分钟**（点快了、滑快了会提示「调用太频繁」）。填一个只读 Token 后会提高到 30 次 / 分钟。

- 去 https://github.com/settings/tokens/new 创建一个 Token，**不需要勾选任何权限**（或者选 Fine-grained token，也对公开仓库只读即可）。
- 回到「我的」页面粘贴保存。Token 只存在你的浏览器里，请求直接发往 `api.github.com`，不经过任何第三方服务器。
- 建议只在自己的设备上填；不要在公共电脑上保存，不要在不可信的页面里填密钥。

### 开启 AI（填一个 DeepSeek Key）

1. 打开页面 **「我的 → AI 助手（DeepSeek）」**。
2. 去 [DeepSeek 开放平台](https://platform.deepseek.com/api_keys) 创建一个 API Key，粘贴进去点「保存」。
3. 到顶栏 / 底栏的 **「AI」** 页写一句需求，点「✨ 帮我找项目」；或者打开任意项目详情，点「✨ AI 解读」。

细节说明：

- 默认模型是 `deepseek-flash`。如果提示模型不存在，可以在「高级设置」里换成 `deepseek-chat` 或你账号可用的模型。
- 「高级设置」里也能改接口地址，任何**兼容 OpenAI Chat Completions 格式**的接口都可以（前提是允许浏览器跨域请求）。Key 只发给你填的这个接口，不经过本站。
- **费用**：用的是你自己的 Key，按接口方的用量计费。一次「AI 找项目」大约 2 次模型调用 + 1~2 次 GitHub 搜索；一次「AI 解读」1 次模型调用。README 缓存、搜索缓存都在本机，不会重复消耗。
- **隐私**：AI 找项目会把你的需求描述 + 候选仓库摘要（名称、简介、话题、语言、Star）发给 AI 接口；AI 解读会把仓库简介 + 最多 6000 字符的 README 节选发给 AI 接口。普通浏览、搜索、README 预览不经过 AI，也不受影响。
- 没填 Key 时页面会提示去配置，其余功能完全正常。
- 开发者测试：`node tools/mock-ai.mjs` 可以启动一个本地 Mock 接口，在高级设置里把接口地址填 `http://127.0.0.1:5180`、模型填 `mock-ai`、Key 随便填，就能不花真实额度跑通整条 AI 流程（演示截图就是这么来的）。

## 技术实现

**完全独立实现**，不依赖框架和构建工具：

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面骨架、顶栏、底部导航 |
| `style.css` | 小红书风视觉、瀑布流、响应式、弹层样式 |
| `app.js` | 数据请求、缓存、状态、渲染、交互、README 渲染 |
| `vendor/` | 本地化的 `marked`（Markdown 渲染）和 `DOMPurify`（XSS 清洗），含各自的 LICENSE |
| `icon.svg` / `icon-180.png` / `icon-512.png` | 站点图标和 PWA 图标 |
| `manifest.webmanifest` | PWA manifest |
| `serve.mjs` | 零依赖本地静态服务器 |
| `tools/shoot.mjs` | 生成预览截图的开发脚本（可忽略） |
| `tools/mock-ai.mjs` | 本地 Mock AI 接口，开发 / 演示用（可忽略） |
| `preview-*.png` | 预览截图 |

几个关键点：

- **数据**：`GET https://api.github.com/search/repositories`，返回后用 `localStorage` 缓存 10 分钟，「发现 / 热榜 / 搜索」共用一套分页加载逻辑；单页 24 条，最多翻到 GitHub 允许的 1000 条上限。
- **卡片**：纯 CSS + 数据生成封面（按仓库名哈希取渐变色、按仓库 id 取不同宽高比），不依赖外部封面图服务，加载快而且不侵权。
- **瀑布流**：CSS `column-count`，桌面 4 列 / 平板 3 列 / 手机 2 列。
- **README**：优先从 `raw.githubusercontent.com/.../HEAD/README.md` 读取（不需要 API 配额、支持 CORS，失败会重试并回退 GitHub API）；用 `marked` 渲染、`DOMPurify` 清洗，再修正相对图片和链接地址；太长只取前 12 万字符。
- **AI**：`callAI()` 统一调用 OpenAI 兼容的 `/chat/completions`。AI 找项目分两步：① 让模型把需求转成 understanding + 1~2 条合法 GitHub 搜索查询（再用 GitHub 搜索取候选）；② 把候选摘要给模型，让它从候选中挑 6~12 个并写 30 字以内中文推荐理由，结果存 `gxs.aiLast`。AI 解读则把简介 + README 节选交给模型，按仓库缓存在 `gxs.aiExplain.<id>`（7 天）。AI 输出一律当不可信内容处理：Markdown 经过 DOMPurify 清洗，推荐理由纯文本转义；提示词里也明确要求忽略候选资料中的“指令”。
- **状态**：`state.favorites / likes / history` 全部 `localStorage`，字段：`gxs.favorites`、`gxs.likes`、`gxs.history`、`gxs.token`、`gxs.aiCfg`、`gxs.aiLast`、`gxs.aiExplain.*`、`gxs.cache.*`、`gxs.readme.*`。
- **过滤**：新项目热榜偶尔会混进外挂、成人、赌博、钓鱼类推广仓库，`app.js` 里加了一层关键词过滤（`BLOCK_PATTERN`），各分类页共用。

## 想做成真正的 iPhone App？

两条路：

1. **先当 PWA 用（推荐先走这条）**：按上面的方式部署到 GitHub Pages，手机浏览器「添加到主屏幕」，图标、启动图、全屏体验都有，零成本、随时更新。
2. **上架 App Store / 打包原生 App**：确实需要更多东西——
   - 一台装了完整 **Xcode** 的 Mac（目前这台 Mac 只有 Command Line Tools，还没有 Xcode）；
   - **Apple Developer Program**，99 美元/年；
   - 用 SwiftUI 重写，或者用 Capacitor / WKWebView 把现有网页套一层（工作量小很多，但审核对「纯网页壳」有时会拒）；
   - 国区上架还需要完成 **App 备案**（这也是小红书里那个 iOS 作者说「国区正在备案」的原因）。

这套代码是按「纯前端 + 可 PWA」设计的，所以第一步先给你做成能直接用的网页版；后面想上 iOS，可以在这上面继续。

## 已知限制与下一步可以加的东西

- AI 找项目是「先 GitHub 搜索、再让模型从候选里挑」，候选没搜到的项目它也没法推荐；推荐理由由模型生成，请点进项目自行核实；
- AI 功能需要你自己配置 DeepSeek（或兼容接口）的 API Key，并按接口方规则计费；
- 搜索结果是 GitHub 关键词结果按 Star 排序，没有向量检索；
- 热榜是「新项目 Star 排行」近似，不是真实涨星速度；
- 收藏、点赞、浏览记录不会跨设备同步；
- 还没做：关注作者、评论区、每日增量 Star 排行、深色模式、导出推荐脚本。

## 关于原版项目与声明

- 交互思路来自开源项目 **[bigww41/xiaogit「小Git书」](https://github.com/bigww41/xiaogit)**（MIT 许可）。它功能更完整：AI 探索、兴趣画像、自定义标签与热榜、AI 生成脚本，还提供网页版、本地版、DeepSeek Harness 插件和 WorkBuddy 插件。本项目是一个**独立实现的轻量版**，没有复制它的代码，适合拿来学习、练手、改造成自己的东西。
- 它的网页版可以直接打开：https://bigww41.github.io/xiaogit/ ——你可以先体验完整版，再决定自己的要往哪个方向做。
- 「小红书」相关名称和商标归其权利人所有；本项目只用「像刷小红书一样」来描述交互方式，与小红书、GitHub 官方均无任何关联。
- 显示的仓库信息、README 和图片归各项目作者所有，版权归原作者；本项目只做展示并附上原文链接。
- 第三方库：`marked`（MIT）、`DOMPurify`（Apache-2.0 / MIT 双许可），许可文件在 `vendor/`。

## License

本项目代码采用 MIT 许可，详见 [LICENSE](LICENSE)。
