import { create } from 'zustand';

interface FilterState {
  filteredTypes: string[];
  searchQuery: string;
  expandedNodeIds: Set<string>;

  setFilteredTypes: (types: string[]) => void;
  toggleFilterType: (type: string) => void;
  setSearchQuery: (query: string) => void;
  toggleNodeExpanded: (nodeId: string) => void;
  setNodeExpanded: (nodeId: string, expanded: boolean) => void;
  expandAll: () => void;
  collapseAll: () => void;
  resetFilters: () => void;
}

export const useFilterStore = create<FilterState>((set, get) => ({
  filteredTypes: [],
  searchQuery: '',
  expandedNodeIds: new Set(),

  setFilteredTypes: (types) => set({ filteredTypes: types }),

  toggleFilterType: (type) =>
    set((state) => {
      const filtered = new Set(state.filteredTypes);
      if (filtered.has(type)) {
        filtered.delete(type);
      } else {
        filtered.add(type);
      }
      return { filteredTypes: Array.from(filtered) };
    }),

  setSearchQuery: (query) => set({ searchQuery: query }),

  toggleNodeExpanded: (nodeId) =>
    set((state) => {
      const expanded = new Set(state.expandedNodeIds);
      if (expanded.has(nodeId)) {
        expanded.delete(nodeId);
      } else {
        expanded.add(nodeId);
      }
      return { expandedNodeIds: expanded };
    }),

  setNodeExpanded: (nodeId, expanded) =>
    set((state) => {
      const newExpanded = new Set(state.expandedNodeIds);
      if (expanded) {
        newExpanded.add(nodeId);
      } else {
        newExpanded.delete(nodeId);
      }
      return { expandedNodeIds: newExpanded };
    }),

  expandAll: () => {
    // Will be handled by treeRenderer based on current AST
  },

  collapseAll: () => set({ expandedNodeIds: new Set() }),

  resetFilters: () =>
    set({
      filteredTypes: [],
      searchQuery: '',
    }),
}));
