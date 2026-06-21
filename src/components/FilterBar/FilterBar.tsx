import { useState, useMemo } from 'react';
import { Filter, X, Search, ChevronUp, ChevronDown } from 'lucide-react';
import { useFilterStore } from '@/store/useFilterStore';
import { useASTStore } from '@/store/useASTStore';
import { treeRenderer } from '@/services/treeRenderer';
import { graphRenderer } from '@/services/graphRenderer';
import { cn } from '@/lib/utils';

export function FilterBar() {
  const [isExpanded, setIsExpanded] = useState(false);
  const filteredTypes = useFilterStore((state) => state.filteredTypes);
  const toggleFilterType = useFilterStore((state) => state.toggleFilterType);
  const searchQuery = useFilterStore((state) => state.searchQuery);
  const setSearchQuery = useFilterStore((state) => state.setSearchQuery);
  const resetFilters = useFilterStore((state) => state.resetFilters);

  const ast = useASTStore((state) => state.ast);

  const nodeTypes = useMemo(() => {
    if (!ast) return [];
    return treeRenderer.collectNodeTypes(ast);
  }, [ast]);

  const activeFilterCount = filteredTypes.length + (searchQuery ? 1 : 0);

  return (
    <div
      className={cn(
        'border-t border-slate-700/50',
        'bg-slate-800/40 backdrop-blur-sm',
        'transition-all duration-300',
        isExpanded ? 'min-h-[140px]' : 'h-10'
      )}
    >
      <div
        className="flex items-center justify-between px-3 h-10 cursor-pointer hover:bg-slate-700/20 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-medium text-slate-300">Node Filter</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 rounded-full text-[10px] font-bold">
              {activeFilterCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {nodeTypes.length > 0 && (
            <span className="text-[10px] text-slate-500 font-mono">
              {nodeTypes.length} types
            </span>
          )}
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="px-3 pb-3 animate-in fade-in slide-in-from-top duration-200">
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search node types..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'w-full pl-8 pr-3 py-1.5 rounded-lg text-xs',
                'bg-slate-900/60 border border-slate-600/50',
                'text-slate-200 placeholder-slate-500',
                'focus:outline-none focus:border-cyan-500/50',
                'transition-colors'
              )}
            />
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
            {nodeTypes.length === 0 ? (
              <span className="text-xs text-slate-500">No node types available</span>
            ) : (
              nodeTypes.map((type) => {
                const isActive = filteredTypes.includes(type);
                const color = graphRenderer.getNodeColor(type);

                return (
                  <button
                    key={type}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFilterType(type);
                    }}
                    className={cn(
                      'px-2 py-0.5 rounded text-[10px] font-medium',
                      'transition-all duration-150',
                      'border',
                      isActive
                        ? 'border-transparent'
                        : 'bg-slate-900/60 border-slate-600/50 text-slate-400 hover:bg-slate-800/60 hover:text-slate-300'
                    )}
                    style={
                      isActive
                        ? {
                            backgroundColor: `${color}25`,
                            color: color,
                            borderColor: `${color}50`,
                          }
                        : undefined
                    }
                  >
                    {type}
                  </button>
                );
              })
            )}
          </div>

          {activeFilterCount > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                resetFilters();
              }}
              className="mt-2 text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
