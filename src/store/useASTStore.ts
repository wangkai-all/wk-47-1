import { create } from 'zustand';
import { ASTNode, ParseStatus, ViewMode } from '@/types/ast';

interface ASTState {
  ast: ASTNode | null;
  parseStatus: ParseStatus;
  parseProgress: number;
  parseError: string | null;
  selectedNodeId: string | null;
  viewMode: ViewMode;
  currentLanguageId: string;

  setAST: (ast: ASTNode | null) => void;
  setParseStatus: (status: ParseStatus) => void;
  setParseProgress: (progress: number) => void;
  setParseError: (error: string | null) => void;
  setSelectedNodeId: (id: string | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setCurrentLanguageId: (id: string) => void;
  resetParse: () => void;
}

export const useASTStore = create<ASTState>((set) => ({
  ast: null,
  parseStatus: 'idle',
  parseProgress: 0,
  parseError: null,
  selectedNodeId: null,
  viewMode: 'tree',
  currentLanguageId: 'javascript',

  setAST: (ast) => set({ ast }),
  setParseStatus: (status) => set({ parseStatus: status }),
  setParseProgress: (progress) => set({ parseProgress: progress }),
  setParseError: (error) => set({ parseError: error }),
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setCurrentLanguageId: (id) => set({ currentLanguageId: id }),
  resetParse: () =>
    set({
      ast: null,
      parseStatus: 'idle',
      parseProgress: 0,
      parseError: null,
      selectedNodeId: null,
    }),
}));
