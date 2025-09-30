# 前端組件架構設計

## 🏗️ 整體架構概覽

```
src/
├── components/           # 可重用UI組件
│   ├── ui/              # 基礎UI組件 (Button, Input, Modal等)
│   ├── whiteboard/      # 白板相關組件
│   ├── cards/           # 卡片系統組件
│   ├── analysis/        # 分析框架組件
│   └── layout/          # 布局組件
├── pages/               # 頁面組件
├── hooks/               # 自定義React Hooks
├── store/               # Redux狀態管理
├── services/            # API服務層
├── types/               # TypeScript類型定義
├── utils/               # 工具函數
└── constants/           # 常數定義
```

## 🎨 核心組件設計

### 1. App Root Component
```typescript
// src/App.tsx
interface AppState {
  currentSession: AnalysisSession | null;
  user: User | null;
  theme: 'light' | dark';
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <ThemeProvider>
          <ErrorBoundary>
            <Layout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/analysis/:sessionId" element={<AnalysisPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </Layout>
          </ErrorBoundary>
        </ThemeProvider>
      </BrowserRouter>
    </Provider>
  );
}
```

### 2. 主要布局組件

#### Layout Component
```typescript
// src/components/layout/Layout.tsx
interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="h-screen flex flex-col">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 relative">
          {children}
        </main>
        <RightPanel />
      </div>
      <StatusBar />
    </div>
  );
}
```

#### Header Component
```typescript
// src/components/layout/Header.tsx
export function Header() {
  const { currentSession } = useAnalysisSession();

  return (
    <header className="h-12 border-b bg-white flex items-center px-4">
      <Logo />
      <IndustrySelector />
      <div className="flex-1" />
      <SearchBar />
      <UserMenu />
    </header>
  );
}
```

#### Sidebar Component
```typescript
// src/components/layout/Sidebar.tsx
export function Sidebar() {
  const { frameworks, currentFramework } = useAnalysisFramework();

  return (
    <aside className="w-64 border-r bg-gray-50">
      <FrameworkNavigator frameworks={frameworks} />
      <QuestionList questions={currentFramework.questions} />
      <ResearchStatus />
      <SessionHistory />
    </aside>
  );
}
```

### 3. 白板系統組件

#### Whiteboard Container
```typescript
// src/components/whiteboard/WhiteboardContainer.tsx
interface WhiteboardState {
  cards: Card[];
  connections: Connection[];
  viewport: { x: number; y: number; zoom: number };
  selectedCards: string[];
  mode: 'select' | 'drag' | 'connect';
}

export function WhiteboardContainer() {
  const [state, dispatch] = useReducer(whiteboardReducer, initialState);
  const { cards, loading } = useCards();

  return (
    <div className="h-full relative overflow-hidden bg-gray-100">
      <WhiteboardCanvas
        cards={cards}
        viewport={state.viewport}
        selectedCards={state.selectedCards}
        onCardMove={handleCardMove}
        onCardSelect={handleCardSelect}
        onViewportChange={handleViewportChange}
      />
      <WhiteboardToolbar
        mode={state.mode}
        onModeChange={handleModeChange}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitToScreen={handleFitToScreen}
      />
      <MiniMap cards={cards} viewport={state.viewport} />
    </div>
  );
}
```

#### Whiteboard Canvas
```typescript
// src/components/whiteboard/WhiteboardCanvas.tsx
interface WhiteboardCanvasProps {
  cards: Card[];
  viewport: Viewport;
  selectedCards: string[];
  onCardMove: (cardId: string, position: Position) => void;
  onCardSelect: (cardId: string, multiSelect?: boolean) => void;
  onViewportChange: (viewport: Viewport) => void;
}

export function WhiteboardCanvas({
  cards,
  viewport,
  selectedCards,
  onCardMove,
  onCardSelect,
  onViewportChange
}: WhiteboardCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const { handlePan, handleZoom } = useViewportControls(onViewportChange);

  return (
    <div
      ref={canvasRef}
      className="absolute inset-0 select-none"
      onMouseDown={handlePan}
      onWheel={handleZoom}
      style={{
        transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`
      }}
    >
      <svg className="absolute inset-0 pointer-events-none">
        {/* Connection lines */}
        <ConnectionLines cards={cards} />
      </svg>

      {cards.map(card => (
        <CardComponent
          key={card.id}
          card={card}
          selected={selectedCards.includes(card.id)}
          onMove={(position) => onCardMove(card.id, position)}
          onSelect={(multiSelect) => onCardSelect(card.id, multiSelect)}
        />
      ))}
    </div>
  );
}
```

### 4. 卡片系統組件

#### Card Component Base
```typescript
// src/components/cards/CardComponent.tsx
interface CardComponentProps {
  card: Card;
  selected: boolean;
  onMove: (position: Position) => void;
  onSelect: (multiSelect: boolean) => void;
}

export function CardComponent({
  card,
  selected,
  onMove,
  onSelect
}: CardComponentProps) {
  const { isDragging, dragHandlers } = useDrag({ onMove });

  const CardRenderer = getCardRenderer(card.type);

  return (
    <div
      className={cn(
        'absolute bg-white rounded-lg shadow-md border-2 min-w-64 max-w-96',
        selected && 'border-blue-500',
        isDragging && 'shadow-lg'
      )}
      style={{
        left: card.position.x,
        top: card.position.y
      }}
      {...dragHandlers}
      onClick={(e) => onSelect(e.shiftKey)}
    >
      <CardHeader card={card} />
      <CardContent>
        <CardRenderer card={card} />
      </CardContent>
      <CardFooter card={card} />
    </div>
  );
}
```

#### 不同類型的卡片組件
```typescript
// src/components/cards/CompanyInfoCard.tsx
export function CompanyInfoCard({ card }: { card: CompanyInfoCard }) {
  const company = card.content.company;

  return (
    <div className="p-4">
      <div className="flex items-center mb-3">
        <img src={company.logoUrl} alt={company.name} className="w-12 h-12 rounded" />
        <div className="ml-3">
          <h3 className="font-bold text-lg">{company.name}</h3>
          <p className="text-gray-600 text-sm">{company.description}</p>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <div><strong>Founded:</strong> {company.foundedYear}</div>
        <div><strong>Industry:</strong> {company.industry}</div>
        <div><strong>Funding:</strong> {formatFunding(company.latestFunding)}</div>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        {company.tags.map(tag => (
          <span key={tag} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

// src/components/cards/QuestionCard.tsx
export function QuestionCard({ card }: { card: QuestionCard }) {
  const { investigateQuestion, loading } = useAIResearch();

  return (
    <div className="p-4">
      <h3 className="font-semibold mb-2 text-gray-700">
        {card.content.framework} Question
      </h3>
      <p className="text-lg mb-4">{card.content.question}</p>

      <Button
        onClick={() => investigateQuestion(card.id)}
        disabled={loading}
        className="w-full"
      >
        {loading ? <Spinner /> : <Search className="w-4 h-4 mr-2" />}
        AI Research
      </Button>
    </div>
  );
}

// src/components/cards/AnswerCard.tsx
export function AnswerCard({ card }: { card: AnswerCard }) {
  return (
    <div className="p-4">
      <div className="mb-3">
        <Badge variant="secondary">AI Research Result</Badge>
        <span className="ml-2 text-xs text-gray-500">
          Confidence: {card.content.confidence}%
        </span>
      </div>

      <div className="prose prose-sm max-w-none">
        <ReactMarkdown>{card.content.answer}</ReactMarkdown>
      </div>

      <div className="mt-4">
        <details className="cursor-pointer">
          <summary className="text-sm text-gray-600">Sources ({card.content.sources.length})</summary>
          <div className="mt-2 space-y-1">
            {card.content.sources.map((source, index) => (
              <a
                key={index}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs text-blue-600 hover:underline"
              >
                {source.title}
              </a>
            ))}
          </div>
        </details>
      </div>

      {card.content.followUpQuestions.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium mb-2">Follow-up Questions:</h4>
          <div className="space-y-1">
            {card.content.followUpQuestions.map((question, index) => (
              <button
                key={index}
                className="block text-left text-sm text-blue-600 hover:underline"
                onClick={() => investigateFollowUp(question)}
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```

### 5. 分析框架組件

#### Framework Navigator
```typescript
// src/components/analysis/FrameworkNavigator.tsx
export function FrameworkNavigator({ frameworks }: { frameworks: Framework[] }) {
  const { currentFramework, switchFramework } = useAnalysisFramework();

  return (
    <div className="p-4">
      <h3 className="font-semibold mb-3">Analysis Framework</h3>
      <div className="space-y-2">
        {frameworks.map(framework => (
          <button
            key={framework.id}
            className={cn(
              'w-full text-left p-2 rounded',
              currentFramework.id === framework.id
                ? 'bg-blue-100 text-blue-700'
                : 'hover:bg-gray-100'
            )}
            onClick={() => switchFramework(framework.id)}
          >
            <div className="font-medium">{framework.name}</div>
            <div className="text-sm text-gray-600">{framework.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
```

#### Question List
```typescript
// src/components/analysis/QuestionList.tsx
export function QuestionList({ questions }: { questions: Question[] }) {
  const { addQuestionCard } = useCards();

  return (
    <div className="p-4 border-t">
      <h3 className="font-semibold mb-3">Questions</h3>
      <div className="space-y-2">
        {questions.map(question => (
          <div
            key={question.id}
            className="p-2 border rounded cursor-pointer hover:bg-gray-50"
            onClick={() => addQuestionCard(question)}
          >
            <div className="text-sm">{question.text}</div>
            <div className="text-xs text-gray-500 mt-1">
              Category: {question.category}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

## 🔄 狀態管理設計

### Redux Store 結構
```typescript
// src/store/index.ts
export interface RootState {
  session: SessionState;
  cards: CardsState;
  whiteboard: WhiteboardState;
  research: ResearchState;
  ui: UIState;
}

// src/store/slices/sessionSlice.ts
interface SessionState {
  current: AnalysisSession | null;
  company: Company | null;
  industry: string;
  history: AnalysisSession[];
}

// src/store/slices/cardsSlice.ts
interface CardsState {
  items: Record<string, Card>;
  positions: Record<string, Position>;
  selectedIds: string[];
  loading: boolean;
}

// src/store/slices/whiteboardSlice.ts
interface WhiteboardState {
  viewport: { x: number; y: number; zoom: number };
  mode: 'select' | 'drag' | 'connect';
  connections: Connection[];
}

// src/store/slices/researchSlice.ts
interface ResearchState {
  activeQueries: Record<string, ResearchQuery>;
  results: Record<string, ResearchResult>;
  loading: boolean;
}
```

### 自定義 Hooks
```typescript
// src/hooks/useCards.ts
export function useCards() {
  const dispatch = useAppDispatch();
  const cards = useAppSelector(selectCards);

  const addCard = useCallback((card: Omit<Card, 'id'>) => {
    dispatch(cardsActions.addCard({
      ...card,
      id: generateId(),
      createdAt: Date.now()
    }));
  }, [dispatch]);

  const updateCard = useCallback((id: string, updates: Partial<Card>) => {
    dispatch(cardsActions.updateCard({ id, updates }));
  }, [dispatch]);

  const deleteCard = useCallback((id: string) => {
    dispatch(cardsActions.deleteCard(id));
  }, [dispatch]);

  return {
    cards,
    addCard,
    updateCard,
    deleteCard,
    loading: cards.loading
  };
}

// src/hooks/useAIResearch.ts
export function useAIResearch() {
  const dispatch = useAppDispatch();
  const research = useAppSelector(selectResearch);

  const investigateQuestion = useCallback(async (questionId: string) => {
    dispatch(researchActions.startResearch({ questionId }));

    try {
      const result = await researchAPI.investigate({
        sessionId: currentSession.id,
        questionId,
        companyId: currentSession.companyId
      });

      dispatch(researchActions.completeResearch({
        questionId,
        result
      }));

      // 自動創建答案卡片
      dispatch(cardsActions.addCard({
        type: 'answer',
        content: result,
        position: getNextCardPosition(),
        framework: getQuestionFramework(questionId)
      }));
    } catch (error) {
      dispatch(researchActions.failResearch({ questionId, error }));
    }
  }, [dispatch]);

  return {
    investigateQuestion,
    loading: research.loading,
    activeQueries: research.activeQueries
  };
}

// src/hooks/useDrag.ts
export function useDrag({ onMove }: { onMove: (position: Position) => void }) {
  const [isDragging, setIsDragging] = useState(false);
  const [startPosition, setStartPosition] = useState<Position | null>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setStartPosition({ x: e.clientX, y: e.clientY });
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !startPosition) return;

    const deltaX = e.clientX - startPosition.x;
    const deltaY = e.clientY - startPosition.y;

    onMove({ x: deltaX, y: deltaY });
  }, [isDragging, startPosition, onMove]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setStartPosition(null);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return {
    isDragging,
    dragHandlers: {
      onMouseDown: handleMouseDown
    }
  };
}
```

## 📱 響應式設計

### 斷點系統
```typescript
// src/constants/breakpoints.ts
export const BREAKPOINTS = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
} as const;

// src/hooks/useBreakpoint.ts
export function useBreakpoint() {
  const [breakpoint, setBreakpoint] = useState<keyof typeof BREAKPOINTS>('lg');

  useEffect(() => {
    const updateBreakpoint = () => {
      const width = window.innerWidth;
      if (width < 640) setBreakpoint('sm');
      else if (width < 768) setBreakpoint('md');
      else if (width < 1024) setBreakpoint('lg');
      else if (width < 1280) setBreakpoint('xl');
      else setBreakpoint('2xl');
    };

    updateBreakpoint();
    window.addEventListener('resize', updateBreakpoint);
    return () => window.removeEventListener('resize', updateBreakpoint);
  }, []);

  return breakpoint;
}
```

### 行動版適配
```typescript
// src/components/layout/MobileLayout.tsx
export function MobileLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="h-screen flex flex-col">
      <MobileHeader onMenuClick={() => setSidebarOpen(true)} />

      <div className="flex-1 relative overflow-hidden">
        {children}

        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="absolute inset-y-0 left-0 w-80 bg-white shadow-lg z-50"
            >
              <MobileSidebar onClose={() => setSidebarOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
```

## 🎯 性能優化策略

### 組件優化
```typescript
// 使用React.memo優化卡片渲染
export const CardComponent = React.memo<CardComponentProps>(({
  card,
  selected,
  onMove,
  onSelect
}) => {
  // Component implementation
}, (prevProps, nextProps) => {
  return (
    prevProps.card.id === nextProps.card.id &&
    prevProps.selected === nextProps.selected &&
    prevProps.card.updatedAt === nextProps.card.updatedAt
  );
});

// 虛擬滾動大量卡片
export function VirtualizedCardList({ cards }: { cards: Card[] }) {
  const { FixedSizeList } = require('react-window');

  return (
    <FixedSizeList
      height={600}
      itemCount={cards.length}
      itemSize={120}
      itemData={cards}
    >
      {({ index, style, data }) => (
        <div style={style}>
          <CardComponent card={data[index]} />
        </div>
      )}
    </FixedSizeList>
  );
}
```

### 懶加載策略
```typescript
// src/components/LazyCard.tsx
const CardComponent = lazy(() => import('./CardComponent'));

export function LazyCard(props: CardProps) {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <CardComponent {...props} />
    </Suspense>
  );
}
```

## 🧪 測試策略

### 組件測試範例
```typescript
// src/components/__tests__/CardComponent.test.tsx
describe('CardComponent', () => {
  it('should render company info card correctly', () => {
    const mockCard: CompanyInfoCard = {
      id: '1',
      type: 'company_info',
      content: { company: mockCompany },
      position: { x: 100, y: 100 }
    };

    render(
      <CardComponent
        card={mockCard}
        selected={false}
        onMove={jest.fn()}
        onSelect={jest.fn()}
      />
    );

    expect(screen.getByText(mockCompany.name)).toBeInTheDocument();
  });

  it('should handle drag operations', () => {
    const onMove = jest.fn();
    // Test implementation
  });
});
```

這個前端架構設計提供了：

1. **清晰的組件層次結構**
2. **完整的狀態管理方案**
3. **可重用的自定義Hooks**
4. **響應式設計支持**
5. **性能優化策略**
6. **測試框架整合**

開發團隊可以根據這個架構快速開始建構符合曼報分析框架的新創研究平台。