import { create } from 'zustand';

interface EditorState {
  code: string;
  cursorPosition: { row: number; column: number };
  isQueryPanelOpen: boolean;

  setCode: (code: string) => void;
  setCursorPosition: (row: number, column: number) => void;
  setIsQueryPanelOpen: (open: boolean) => void;
  toggleQueryPanel: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  code: '',
  cursorPosition: { row: 0, column: 0 },
  isQueryPanelOpen: false,

  setCode: (code) => set({ code }),
  setCursorPosition: (row, column) => set({ cursorPosition: { row, column } }),
  setIsQueryPanelOpen: (open) => set({ isQueryPanelOpen: open }),
  toggleQueryPanel: () => set((state) => ({ isQueryPanelOpen: !state.isQueryPanelOpen })),
}));
