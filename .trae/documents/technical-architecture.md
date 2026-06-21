## 1. 架构设计

```mermaid
graph TD
    subgraph "UI 层"
        A1["App 主组件"]
        A2["Toolbar 工具栏"]
        A3["CodeEditor 代码编辑器"]
        A4["TreeView 树形视图"]
        A5["GraphView 图形视图"]
        A6["FilterBar 过滤栏"]
        A7["QueryPanel 查询面板"]
        A8["ExportMenu 导出菜单"]
    end

    subgraph "状态管理层 (Zustand)"
        B1["useASTStore - AST 数据"]
        B2["useEditorStore - 编辑器状态"]
        B3["useFilterStore - 过滤状态"]
    end

    subgraph "核心服务层"
        C1["GrammarLoader - Grammar 加载器"]
        C2["ParseScheduler - 解析调度器"]
        C3["TreeRenderer - 树渲染器"]
        C4["GraphRenderer - 图渲染器"]
        C5["QueryEngine - 查询引擎（占位）"]
        C6["Exporter - 导出器"]
    end

    subgraph "数据层"
        D1["WASM Grammar 缓存"]
        D2["AST 节点数据结构"]
        D3["语言配置表"]
    end

    A1 --> B1
    A1 --> B2
    A1 --> B3
    B1 --> C2
    C2 --> C1
    C2 --> D2
    C1 --> D1
    C1 --> D3
    A4 --> C3
    A5 --> C4
    A7 --> C5
    A8 --> C6
    C3 --> D2
    C4 --> D2
    C5 --> D2
    C6 --> D2
```

## 2. 技术描述

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite 5
- **样式方案**：TailwindCSS 3 + CSS Variables
- **状态管理**：Zustand
- **代码编辑器**：CodeMirror 6（轻量、可扩展）
- **图形渲染**：d3-force（力导向图）
- **Tree-sitter**：web-tree-sitter（WASM 版本）
- **图标**：Lucide React

### 核心模块拆分

| 模块 | 职责 | 文件位置 |
|------|------|----------|
| GrammarLoader | WASM grammar 加载、缓存、语言注册 | `src/services/grammarLoader.ts` |
| ParseScheduler | 增量解析、分块处理、取消令牌 | `src/services/parseScheduler.ts` |
| TreeRenderer | 树形结构转换、虚拟滚动、展开状态 | `src/services/treeRenderer.ts` |
| GraphRenderer | 节点布局、力导向模拟、SVG 渲染 | `src/services/graphRenderer.ts` |
| QueryEngine | s-expression 查询、占位实现 | `src/services/queryEngine.ts` |
| Exporter | JSON / DOT 格式导出 | `src/services/exporter.ts` |

## 3. 目录结构

```
src/
├── components/
│   ├── Toolbar/
│   │   ├── LanguageSelector.tsx
│   │   ├── ViewToggle.tsx
│   │   ├── ExportButton.tsx
│   │   └── QueryButton.tsx
│   ├── CodeEditor/
│   │   ├── CodeEditor.tsx
│   │   └── useCodeMirror.ts
│   ├── TreeView/
│   │   ├── TreeView.tsx
│   │   ├── TreeNode.tsx
│   │   └── useVirtualTree.ts
│   ├── GraphView/
│   │   ├── GraphView.tsx
│   │   └── useForceGraph.ts
│   ├── FilterBar/
│   │   └── FilterBar.tsx
│   └── QueryPanel/
│       └── QueryPanel.tsx
├── services/
│   ├── grammarLoader.ts
│   ├── parseScheduler.ts
│   ├── treeRenderer.ts
│   ├── graphRenderer.ts
│   ├── queryEngine.ts
│   └── exporter.ts
├── store/
│   ├── useASTStore.ts
│   ├── useEditorStore.ts
│   └── useFilterStore.ts
├── types/
│   └── ast.ts
├── data/
│   └── languages.ts
├── utils/
│   └── cancelable.ts
├── App.tsx
└── main.tsx
```

## 4. 数据模型

### 4.1 AST 节点类型

```typescript
interface ASTNode {
  id: string;
  type: string;
  startPosition: { row: number; column: number };
  endPosition: { row: number; column: number };
  startIndex: number;
  endIndex: number;
  children: ASTNode[];
  text?: string;
  isNamed: boolean;
}
```

### 4.2 语言配置

```typescript
interface LanguageConfig {
  id: string;
  name: string;
  wasmUrl: string;
  sampleCode: string;
  nodeTypes: string[];
}
```

### 4.3 解析状态

```typescript
interface ParseState {
  status: 'idle' | 'loading' | 'parsing' | 'ready' | 'error';
  progress: number;
  error?: string;
  cancelToken?: CancelToken;
}
```

## 5. 解析调度器设计

### 5.1 分块解析策略

- 大文件按行分块（默认 100 行/块）
- 每块解析后让出主线程（requestIdleCallback）
- 支持增量解析（仅重新解析变更区域）
- 提供取消令牌（AbortController 模式）

### 5.2 取消机制

```typescript
interface CancelToken {
  isCanceled: boolean;
  cancel(): void;
  onCancel(callback: () => void): void;
}
```

## 6. 节点过滤与查询

### 6.1 节点类型过滤
- 基于 Set 的 O(1) 过滤判断
- 支持按节点类型搜索
- 保留树形层级结构（父节点自动展开以显示匹配子节点）

### 6.2 查询引擎（占位实现）
- 接受 s-expression 格式查询
- 返回匹配节点列表
- 占位版本仅支持简单节点类型查询
- 标注 "tree-query 功能开发中"

## 7. 导出格式

### 7.1 JSON 导出
- 完整 AST 树形结构
- 包含所有节点位置、类型、文本信息

### 7.2 DOT 导出
- Graphviz DOT 格式
- 节点类型配色
- 可直接用于 Graphviz 渲染
