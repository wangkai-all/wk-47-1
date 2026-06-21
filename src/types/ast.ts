export interface Position {
  row: number;
  column: number;
}

export interface ASTNode {
  id: string;
  type: string;
  startPosition: Position;
  endPosition: Position;
  startIndex: number;
  endIndex: number;
  children: ASTNode[];
  text?: string;
  isNamed: boolean;
}

export interface LanguageConfig {
  id: string;
  name: string;
  wasmUrl: string;
  sampleCode: string;
  nodeTypes: string[];
}

export type ParseStatus = 'idle' | 'loading' | 'parsing' | 'ready' | 'error';

export interface ParseState {
  status: ParseStatus;
  progress: number;
  error?: string;
}

export interface CancelToken {
  isCanceled: boolean;
  cancel: () => void;
  onCancel: (callback: () => void) => void;
}

export type ViewMode = 'tree' | 'graph';

export interface GraphNode {
  id: string;
  type: string;
  label: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
  depth: number;
}

export interface GraphLink {
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}
