# 📖 玩出你的一本书！— Play Your Own Book

> **玩家驱动 × AI 辅助 × 多模态具象化 = 一部活的、可读的小说**

玩家作为主角和作者，AI 作为世界模拟器，共同创造独一无二的交互式小说世界。玩的每一步都在自动生成文学化小说——**"玩出你的一本书"**。

---

## ✨ 核心特性

### 🎮 游戏引擎
- **玩家驱动叙事** — 你是主角也是作者，AI 只负责推演世界因果，不替你编故事
- **结构化世界状态** — HP/理智/能量、特质、物品、地点、标记、时间线均由 `GameWorld` 对象管理
- **流式输出** — AI 回应逐字渲染，实时阅读体验
- **闲置自动演进** — 可配置分钟数，无操作时 AI 自动推进世界事件
- **记忆压缩** — 超过阈值自动压缩历史为长期记忆，避免 token 溢出

### 📖 小说模式
- **实时文学化** — 每回合自动将游戏叙事转换第三人称小说段落
- **自动断章** — 约 10 回合自动断开并 AI 生成章节标题
- **世界之书导出** — 一键生成独立 HTML 电子书，含封面、世界观、时间线、完整叙事

### 🔗 因果图谱
- **D3 力导向图** — 可视化世界因果链
- **自动节点生成** — 每回合创建节点，状态变化产生子节点
- **交互式拖拽** — 缩放、拖拽、查看节点详情

### 🗺️ 渐进世界地图
- **程序化地形** — 根据世界法则种子生成地形
- **战争迷雾** — 探索逐渐揭示
- **位置标记** — 发现新地点自动标注

### 🔄 逆流模式
- **世界线分支** — 回到过去决策点，创造平行世界线
- **蝴蝶效应** — AI 基于分歧点重新推演因果链

### 🎤 语音交互
- **语音输入** — Web Speech API，说话转文字自动提交
- **语音朗读** — 浏览器内置 + 云端 TTS（通义千问/OpenAI 等）

### 🎨 图像生成
- **Pollinations** — 免费，无需 API Key
- **通义万相** / **CogView** / **Seedream** / **DALL-E** — 云端生图

### 🌍 世界遗产
- **分享链接** — base64 压缩世界设定嵌入 URL
- **QR 码** — 扫码即开
- **他人探索** — 新玩家以不同身份进入同一个世界

### 💾 存档系统
- **本地存档** — JSON 格式，兼容旧版 demo
- **自动存档** — 每回合自动保存状态

---

## 🚀 快速开始

### 环境要求
- **Node.js** ≥ 18
- **pnpm** ≥ 10

### 开发运行
```bash
git clone <repo-url>
cd play-your-own-book
pnpm install
pnpm dev
# → http://localhost:3000
```

### PC 独立运行（生产模式）
```bash
pnpm build
pnpm start
# → http://localhost:8080（自带 CORS 代理）
```

### Tauri 桌面应用（需要 Rust）
```bash
# 安装 Rust: https://rustup.rs
cargo install tauri-cli --version "^2"
cd apps/web
pnpm tauri          # 开发模式
pnpm tauri:build    # 打包 .exe + .msi
```

---

## 🏗 项目架构

```
play-your-own-book/
├── packages/
│   ├── shared/          @poyb/shared — 类型、常量、工具函数
│   │   └── src/
│   │       ├── types/        70+ 类型定义
│   │       ├── constants/    Provider 数据库、Prompt 模板、默认值
│   │       └── utils/        JSON 解析、ID 生成、Token 计数
│   │
│   └── engine/          @poyb/engine — 纯逻辑引擎，零 UI 依赖
│       └── src/
│           ├── world/        WorldEngine、StateManager、RuleEngine
│           ├── narrative/    AIAdapter、OutputParser、PromptBuilder、7 个 Provider
│           ├── memory/       MemoryManager（上下文压缩）
│           ├── npc/          NPCAutonomyEngine（NPC 自主生命）
│           ├── causal/       CausalGraphEngine、ButterflyEffect（因果图谱+逆流）
│           ├── novel/        NovelCompiler（小说编译器）
│           ├── map/          MapEngine（程序化地图）
│           ├── audio/        AudioEngine（音频引擎）
│           └── persistence/  SaveManager、LegacyExporter、StorageAdapter
│
├── apps/
│   └── web/             @poyb/web — React SPA + Tauri 桌面
│       └── src/
│           ├── routes/       SetupPage、GamePage
│           ├── components/   ui/ game/ novel/ causal/ map/ voice/ legacy/
│           ├── hooks/        (已内联到页面)
│           ├── services/     GameService、AIService、AudioService、ShareService
│           └── stores/       world、novel、causal、map、settings、ui (Zustand)
│
├── server.js           生产环境服务器（静态文件 + CORS 代理）
└── pnpm-workspace.yaml Monorepo 配置
```

### 技术栈

| 层 | 技术 |
|---|---|
| 语言 | TypeScript 5.x (strict) |
| 前端 | React 19 + React Router 7 |
| 构建 | Vite 6 |
| 状态管理 | Zustand 5 |
| 样式 | Tailwind CSS 4 |
| 图可视化 | D3.js 7 (力导向图) |
| 地图 | HTML5 Canvas |
| 音频 | Tone.js + Web Speech API |
| 桌面 | Tauri 2 (Rust) |
| 包管理 | pnpm Workspaces |

---

## 🤖 AI 平台支持

| 平台 | 文本 | 图像 | 语音 | 状态 |
|---|---|---|---|---|
| **DeepSeek** V4 | ✅ | ❌ → Pollinations | ❌ → 浏览器 | ✅ 已实测 |
| **智谱 GLM** 5.1/5/4.7 | ✅ | CogView-4 | ❌ | ✅ 文档验证 |
| **月之暗面 Kimi** K2.6/2.5 | ✅ | ❌ | ❌ | ✅ 文档验证 |
| **阿里通义千问** Qwen3.7 | ✅ | 通义万相 2.6 | Qwen-TTS / CosyVoice | ✅ 文档验证 |
| **字节豆包** Seed 2.0 | ✅ | Seedream 5.0 | ❌ | ✅ 文档验证 |
| **小米 MiMo** V2.5 | ✅ | ❌ → Pollinations | ❌ → 浏览器 | ✅ 已实测 |
| **OpenAI** GPT-4.1 | ✅ | DALL-E 3 | TTS-1 | ✅ 公开标准 |

> 所有平台使用标准 **OpenAI 兼容 API** + **Bearer Token** 认证。一个平台一把 Key，文本/图像/语音共用。

---

## 🎯 输出协议

AI 每次返回多段结构化输出：

```
[NARRATIVE]  ← 游戏文本（玩家所见）
[STATE]{...} ← 世界状态变更（HP/特质/物品/地点）
[NOVEL]      ← 文学化段落（写入小说缓冲区）
[CAUSAL]{...}← 因果节点（驱动因果图谱）
[NPC]{...}   ← NPC 行为更新
[MAP]{...}   ← 地图揭示
```

各段解析失败不影响其他段——架构天然容错。

---

## 🖥 桌面打包

```bash
cd apps/web
pnpm tauri:build
```

输出：
- `src-tauri/target/release/play-your-own-book.exe` — 便携版 (3.1 MB)
- `src-tauri/target/release/bundle/msi/玩出你的一本书_0.1.0_x64_zh-CN.msi` — 安装包 (1.7 MB)

---

## 📄 许可

MIT License

---

## 🔗 相关链接

- 原始 Demo: `infinite_stream_demo_0.1.html`
- 官方文档: 各 AI 平台参见上方链接
