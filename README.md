# 新創分析研究平台

基於曼報(Manny)商業分析框架的AI驅動新創公司研究平台，提供結構化、深度的商業分析體驗。

## 🎯 核心功能

- **智能公司搜尋**: 自動搜尋值得研究的YC和其他加速器新創公司
- **5W1H分析框架**: 基於曼報框架的結構化問題分析
- **AI調研引擎**: 整合OpenAI和Anthropic的智能調研功能
- **白板式界面**: 類似Heptabase的視覺化分析環境
- **動態卡片系統**: 可拖拽、可編輯的分析卡片
- **深度追問機制**: Angela式反覆提問系統

## 🏗️ 技術架構

### 前端
- React 18 + TypeScript
- Redux Toolkit + RTK Query
- Tailwind CSS + Headless UI
- React Flow (白板實現)
- Framer Motion (動畫)

### 後端
- Node.js + Express.js + TypeScript
- PostgreSQL + Redis
- Bull Queue (任務佇列)
- Puppeteer (網頁爬蟲)
- Winston (日誌)

### AI服務
- OpenAI GPT-4
- Anthropic Claude
- 多源資料整合

## 🚀 快速開始

### 先決條件
- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Docker (可選)

### 安裝和設置

1. **克隆專案並安裝依賴**
```bash
git clone <repository-url>
cd startup-research-platform
npm run setup
```

2. **配置環境變數**
```bash
# 複製環境變數模板
cp .env.example .env

# 編輯 .env 文件，填入必要的API密鑰和配置
```

3. **設置資料庫**
```bash
# 創建PostgreSQL資料庫
createdb startup_research

# 運行資料庫遷移
cd backend
npm run migrate
```

4. **啟動開發環境**
```bash
# 方式一：同時啟動前後端
npm run dev

# 方式二：分別啟動
npm run dev:backend    # 後端 http://localhost:8000
npm run dev:frontend   # 前端 http://localhost:3000
```

### 使用Docker

```bash
# 建構並啟動所有服務
npm run docker:up

# 停止服務
npm run docker:down
```

## 📁 專案結構

```
startup-research-platform/
├── backend/                 # 後端API服務
│   ├── src/
│   │   ├── controllers/     # API控制器
│   │   ├── services/        # 業務邏輯服務
│   │   ├── models/          # 資料庫模型
│   │   ├── routes/          # API路由
│   │   ├── middleware/      # 中間件
│   │   └── utils/           # 工具函數
│   ├── tests/               # 測試文件
│   └── package.json
├── frontend/                # 前端React應用
│   ├── src/
│   │   ├── components/      # React組件
│   │   ├── pages/           # 頁面組件
│   │   ├── hooks/           # 自定義Hooks
│   │   ├── store/           # Redux狀態管理
│   │   ├── services/        # API服務
│   │   └── types/           # TypeScript類型
│   └── package.json
├── database/                # 資料庫配置和遷移
├── docker-compose.yml       # Docker配置
└── docs/                    # 文檔
```

## 🔧 開發指南

### API文檔
API文檔可在開發環境中訪問：http://localhost:8000/api-docs

### 主要工作流程

1. **選擇產業** → 系統推薦相關新創公司
2. **選擇公司** → 生成基本資訊卡片
3. **選擇分析維度** → 基於5W1H框架提問
4. **AI調研** → 自動搜集和分析資料
5. **深度探索** → 追問和補充分析
6. **匯出報告** → 生成結構化分析報告

### 環境變數配置

重要的環境變數包括：

```bash
# 資料庫
DATABASE_URL=postgresql://user:password@localhost:5432/startup_research
REDIS_URL=redis://localhost:6379

# AI服務
OPENAI_API_KEY=sk-your_openai_api_key
ANTHROPIC_API_KEY=sk-your_anthropic_api_key

# 搜尋服務
GOOGLE_SEARCH_API_KEY=your_google_search_api_key
NEWS_API_KEY=your_news_api_key

# JWT密鑰
JWT_SECRET=your_jwt_secret_key
```

## 🧪 測試

```bash
# 運行所有測試
npm run test

# 分別運行測試
npm run test:backend
npm run test:frontend

# 生成測試覆蓋率報告
npm run test:coverage
```

## 📦 部署

### 生產環境部署

1. **建構應用**
```bash
npm run build
```

2. **使用Docker部署**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

3. **手動部署**
```bash
# 設置生產環境變數
export NODE_ENV=production

# 啟動應用
npm run start
```

## 🤝 貢獻指南

1. Fork 專案
2. 創建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打開 Pull Request

## 📄 許可證

本專案使用 MIT 許可證 - 詳見 [LICENSE](LICENSE) 文件

## 🆘 支援

如果遇到問題或有疑問，請：

1. 查看 [文檔](./docs/)
2. 搜索現有的 [Issues](https://github.com/your-org/startup-research-platform/issues)
3. 創建新的 Issue

## 🚧 開發狀態

- [x] 基礎架構設計
- [x] 資料庫設計
- [x] 基礎API實現
- [ ] AI調研引擎實現
- [ ] 前端白板系統
- [ ] 用戶認證系統
- [ ] 部署配置
- [ ] 測試覆蓋

## 📊 曼報分析框架

本平台實現了完整的曼報商業分析框架：

### 5W1H框架
- **What**: 產品和服務分析
- **Why**: 市場機會和潛力分析
- **How**: 成長策略和發展路徑
- **Who**: 團隊背景和創辦人分析

### 核心問題意識
- 解決什麼問題？
- 產業競合關係？
- 成長策略是什麼？

### Angela反覆提問
- 為什麼要看這件事？
- 真的是這樣嗎？
- 團隊做對了什麼？