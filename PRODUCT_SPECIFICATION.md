# 新創分析研究平台 - 產品規格說明書
## 基於曼報(Manny)商業分析框架

### 🎯 產品概述

本平台是一個智能化的新創公司研究分析工具，運用曼報(Manny)的商業分析框架，為用戶提供結構化、深度的新創公司研究體驗。平台採用白板式視覺化界面，讓用戶能夠系統性地分析新創公司，從基本資訊到深度商業洞察。

### 🏗️ 核心功能架構

#### 1. 產業選擇與公司搜尋
- **產業分類選擇器**：提供主要產業類別選項
- **AI智能搜尋**：自動搜尋值得研究的YC或其他加速器新創公司
- **公司篩選邏輯**：優先選擇B輪、C輪、D輪融資公司

#### 2. 白板式視覺化界面
- **無限畫布**：類似Heptabase的白板模式
- **卡片系統**：每個研究主題以卡片形式呈現
- **空間布局**：支持拖拽、縮放、區域劃分
- **連接線系統**：展示卡片間的關聯性

#### 3. 曼報分析框架整合
- **5W1H框架實現**
- **三大核心問題意識**
- **Angela反覆提問機制**

### 📋 詳細功能規格

#### 功能模組1：產業選擇系統
```
功能：產業分類與選擇
輸入：用戶點擊選擇
處理：
- 顯示預設產業分類（科技、金融科技、電商、健康科技等）
- 支持自定義產業輸入
- 記錄用戶偏好歷史
輸出：選定的產業類別
```

#### 功能模組2：AI公司搜尋引擎
```
功能：智能搜尋目標新創公司
輸入：產業類別、融資階段偏好
處理：
- 搜尋YC、Techstars、500 Startups等加速器數據庫
- 優先篩選B/C/D輪公司
- 評估公司的市場動能(traction)
- 過濾重複或過時資訊
輸出：推薦的新創公司清單
```

#### 功能模組3：公司基礎資訊卡片
```
功能：生成公司基本介紹卡片
內容包含：
- 公司名稱、Logo、成立時間
- 一句話描述
- 融資狀況（輪次、金額、投資人）
- 創辦人基本資訊
- 官網連結
視覺：卡片式設計，可在白板上拖拽
```

#### 功能模組4：曼報分析框架問題系統

##### 4.1 What（是什麼）問題模組
```
核心問題：
1. 這間公司到底在做什麼產品或服務？
2. 它面對的目標市場是什麼？
3. 它所處的產業是什麼？

功能：
- 可點擊的問題卡片
- AI調研功能：自動搜尋公司官網、新聞、產品資訊
- 生成結構化答案卡片
- 支持用戶手動補充資訊
```

##### 4.2 Why（為什麼）問題模組
```
核心問題：
1. 為什麼這個產品或服務有發展潛力或「搞頭」？
2. 為什麼市場正在成長？有什麼動力驅動成長？
3. 這個服務或產品要怎麼賺錢？

功能：
- AI市場分析：搜尋產業報告、市場趨勢
- 商業模式分析
- 競爭優勢識別
```

##### 4.3 How（如何做）問題模組
```
核心問題：
1. 他們是如何成長的？包含一開始如何選擇市場、如何進入？
2. 中間有沒有轉型(pivot)過？
3. 有沒有使用哪些不同的市場成長策略或手段？

功能：
- 時間線視覺化
- 成長策略分析
- 轉型歷程追蹤
```

##### 4.4 Who（是誰）問題模組
```
核心問題：
1. 創辦人或現任經營者是誰？
2. 創辦人的成長經歷或過去經驗，如何讓他看到市場機會並投入？

功能：
- 創辦人背景調研
- LinkedIn、AngelList資料整合
- 經歷時間線製作
```

#### 功能模組5：三大核心問題意識
```
1. 解決什麼問題？
   - 痛點識別
   - 需求分析
   - 市場機會評估

2. 產業的競合關係？
   - 競爭對手分析
   - 合作夥伴識別
   - 生態系統地圖

3. 成長策略？
   - 微觀策略分析
   - 宏觀環境影響
   - 戰略決策評估
```

#### 功能模組6：Angela反覆提問系統
```
「為什麼？」提問機制：
- 自動生成深度追問
- 引導用戶思考根本原因
- 提供多層次分析視角

「是嗎？」質疑機制：
- 事實查證功能
- 替代方案探索
- 批判性思考引導
```

#### 功能模組7：AI調研引擎
```
資料來源整合：
- 公司官網爬蟲
- 新聞資料庫搜尋
- SEC文件（上市公司）
- 投資人報告
- 產業報告
- 社群媒體動態

處理能力：
- 自然語言理解
- 關鍵資訊抽取
- 多源資料整合
- 事實查證
- 摘要生成
```

#### 功能模組8：用戶互動系統
```
卡片操作：
- 新增自定義卡片
- 編輯AI生成內容
- 添加個人註解
- 標記重要資訊

延伸研究：
- AI推薦相關問題
- 深度挖掘建議
- 相關公司推薦
- 產業趨勢連結
```

#### 功能模組9：白板管理系統
```
布局管理：
- 自動排版建議
- 區域劃分功能
- 卡片分類整理
- 視覺層次優化

導出功能：
- 研究報告生成
- PDF輸出
- 分享連結
- 協作功能
```

### 🎨 用戶界面設計規範

#### 視覺風格
- **設計語言**：現代、簡潔、專業
- **色彩系統**：以藍色為主調，體現專業和信任感
- **字體系統**：清晰易讀的無襯線字體
- **圖標風格**：線性圖標，保持一致性

#### 布局結構
```
頂部導航欄：
- Logo和產品名稱
- 產業選擇下拉選單
- 搜尋功能
- 用戶設定

左側邊欄：
- 分析框架導航
- 問題清單
- AI調研狀態
- 歷史記錄

主要工作區：
- 無限白板畫布
- 卡片系統
- 縮放和平移控制
- 工具列（新增卡片、連接線等）

右側面板：
- 卡片詳細資訊
- 編輯功能
- AI推薦建議
- 資料來源引用
```

#### 卡片設計系統
```
基礎卡片模板：
- 標題區域
- 內容區域
- 標籤系統
- 操作按鈕
- 資料來源標示

卡片類型：
1. 公司基本資訊卡片
2. 問題卡片
3. 答案卡片
4. 用戶註解卡片
5. AI推薦卡片
```

### 🔧 技術架構規範

#### 前端技術棧
```
核心框架：React 18+ with TypeScript
狀態管理：Redux Toolkit + RTK Query
UI框架：Tailwind CSS + Headless UI
白板實現：React Flow 或 Excalidraw
圖表庫：D3.js 或 Recharts
動畫：Framer Motion
```

#### 後端技術棧
```
Web框架：Node.js + Express.js 或 Next.js API Routes
資料庫：PostgreSQL + Redis (快取)
搜尋引擎：Elasticsearch
AI整合：OpenAI API, Anthropic Claude API
網頁爬蟲：Puppeteer + Cheerio
任務佇列：Bull Queue
```

#### 數據模型設計
```sql
-- 公司資料表
CREATE TABLE companies (
    id UUID PRIMARY KEY,
    name VARCHAR NOT NULL,
    description TEXT,
    industry VARCHAR,
    founded_year INTEGER,
    website VARCHAR,
    logo_url VARCHAR,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 融資資料表
CREATE TABLE funding_rounds (
    id UUID PRIMARY KEY,
    company_id UUID REFERENCES companies(id),
    round_type VARCHAR, -- seed, series_a, series_b, etc.
    amount BIGINT, -- in cents
    currency VARCHAR DEFAULT 'USD',
    date DATE,
    investors JSONB
);

-- 創辦人資料表
CREATE TABLE founders (
    id UUID PRIMARY KEY,
    company_id UUID REFERENCES companies(id),
    name VARCHAR NOT NULL,
    title VARCHAR,
    background TEXT,
    linkedin_url VARCHAR,
    image_url VARCHAR
);

-- 分析會話表
CREATE TABLE analysis_sessions (
    id UUID PRIMARY KEY,
    user_id UUID,
    company_id UUID REFERENCES companies(id),
    industry VARCHAR,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 卡片資料表
CREATE TABLE cards (
    id UUID PRIMARY KEY,
    session_id UUID REFERENCES analysis_sessions(id),
    type VARCHAR, -- company_info, question, answer, user_note
    title VARCHAR,
    content JSONB,
    position JSONB, -- x, y coordinates
    framework_category VARCHAR, -- what, why, how, who
    created_by VARCHAR, -- ai, user
    created_at TIMESTAMP DEFAULT NOW()
);

-- 問題模板表
CREATE TABLE question_templates (
    id UUID PRIMARY KEY,
    category VARCHAR, -- what, why, how, who
    question TEXT NOT NULL,
    order_index INTEGER,
    is_active BOOLEAN DEFAULT TRUE
);
```

#### API接口設計
```typescript
// 公司搜尋API
POST /api/companies/search
{
    industry: string;
    funding_stage?: string[];
    limit?: number;
}

// 創建分析會話
POST /api/analysis/sessions
{
    company_id: string;
    industry: string;
}

// 獲取問題模板
GET /api/questions/templates?category=what|why|how|who

// AI調研API
POST /api/research/investigate
{
    session_id: string;
    question_id: string;
    company_id: string;
}

// 卡片操作API
POST /api/cards
PUT /api/cards/:id
DELETE /api/cards/:id
GET /api/cards?session_id=:session_id
```

### 🤖 AI整合規範

#### AI調研引擎配置
```typescript
interface ResearchConfig {
    sources: {
        web_search: boolean;
        company_website: boolean;
        news_apis: string[];
        financial_data: boolean;
        social_media: boolean;
    };
    max_sources_per_query: number;
    confidence_threshold: number;
    fact_checking: boolean;
}

interface AIResponse {
    answer: string;
    sources: Source[];
    confidence: number;
    follow_up_questions: string[];
    related_topics: string[];
}
```

#### 提示詞模板系統
```
曼報框架問題模板：

What問題調研提示詞：
"基於以下公司資訊，請回答：{company_name}到底在做什麼產品或服務？
請包含：
1. 核心產品/服務描述
2. 目標用戶群體
3. 解決的主要問題
4. 產品特色和差異化
請提供可靠的資料來源並評估資訊的可信度。"

Why問題調研提示詞：
"分析{company_name}的市場機會和商業潜力：
1. 為什麼這個產品/服務有發展潜力？
2. 市場成長的驱動因素是什麼？
3. 商業模式和獲利方式？
請提供數據支持和市場趨勢分析。"
```

### 📱 用戶體驗流程

#### 主要用戶流程
```
1. 首次使用流程
   登入 → 產業選擇 → 公司推薦 → 開始分析 → 教學引導

2. 分析研究流程
   選擇公司 → 查看基本資訊 → 選擇分析維度 → AI調研 → 深度探索

3. 協作分享流程
   完成研究 → 整理卡片 → 生成報告 → 分享連結
```

#### 關鍵用戶操作
- **拖拽操作**：卡片位置調整、白板導航
- **點擊操作**：問題觸發、卡片展開、功能選擇
- **輸入操作**：自定義卡片、註解添加、搜尋查詢

### 🔍 資料來源與整合

#### 主要資料來源
```
1. 新創公司資料庫
   - Crunchbase API
   - AngelList API
   - Y Combinator 公開資料
   - PitchBook (如有授權)

2. 新聞和市場資料
   - Google News API
   - NewsAPI
   - TechCrunch API
   - 產業報告API

3. 財務資料
   - SEC EDGAR (上市公司)
   - Yahoo Finance API
   - Alpha Vantage API

4. 社群媒體
   - Twitter API
   - LinkedIn API (有限)
   - Reddit API
```

#### 資料品質控制
- 多來源交叉驗證
- 時效性檢查
- 可信度評分
- 資料來源標註
- 定期更新機制

### 🚀 開發階段規劃

#### 第一階段（MVP）
- 基礎白板系統
- 公司搜尋功能
- What問題模組
- 簡單AI調研功能

#### 第二階段
- 完整5W1H框架
- 進階AI調研
- 用戶自定義卡片
- 基礎分享功能

#### 第三階段
- Angela提問系統
- 深度資料整合
- 協作功能
- 行動版支援

### 📊 成功指標

#### 用戶參與指標
- 平均會話時長
- 卡片創建數量
- 問題深度探索率
- 用戶留存率

#### 功能使用指標
- AI調研準確性
- 資料來源多樣性
- 問題回答完整性
- 用戶滿意度評分

#### 商業指標
- 月活躍用戶數
- 付費轉換率
- 客戶生命週期價值
- 推薦淨推廣分數(NPS)

---

**注意事項：**
1. 所有AI生成內容需標註資料來源和可信度
2. 遵守各國資料隱私法規（GDPR、CCPA等）
3. 實施適當的防爬蟲和API頻率限制
4. 建立內容審核機制，避免錯誤資訊傳播
5. 提供用戶資料匯出和刪除功能

此產品規格說明書提供了完整的技術實現指導，可作為開發團隊的詳細參考文檔。