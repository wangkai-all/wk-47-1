import { useState, useEffect, useMemo } from 'react';
import { X, Search, AlertTriangle, ChevronRight } from 'lucide-react';
import { useEditorStore } from '@/store/useEditorStore';
import { useASTStore } from '@/store/useASTStore';
import { queryEngine } from '@/services/queryEngine';
import { graphRenderer } from '@/services/graphRenderer';
import { cn } from '@/lib/utils';

export function QueryPanel() {
  const isOpen = useEditorStore((state) => state.isQueryPanelOpen);
  const setIsQueryPanelOpen = useEditorStore((state) => state.setIsQueryPanelOpen);
  const [query, setQuery] = useState('');
  const ast = useASTStore((state) => state.ast);
  const selectedNodeId = useASTStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useASTStore((state) => state.setSelectedNodeId);

  const result = useMemo(() => {
    if (!ast || !query.trim()) {
      return { nodes: [], query: '', isPlaceholder: true };
    }
    return queryEngine.query(ast, query);
  }, [ast, query]);

  const handleNodeClick = (nodeId: string) => {
    setSelectedNodeId(nodeId);
  };

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        'absolute top-0 right-0 bottom-0 w-80',
        'bg-slate-900/95 backdrop-blur-sm',
        'border-l border-slate-700/50',
        'shadow-2xl shadow-black/30',
        'z-30',
        'animate-in slide-in-from-right duration-300'
      )}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-cyan-400" />
          <span className="text-sm font-medium text-slate-200">S-Expression Query</span>
        </div>
        <button
          onClick={() => setIsQueryPanelOpen(false)}
          className="p-1 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="(expression ...) or type name"
            className={cn(
              'w-full pl-9 pr-3 py-2 rounded-lg text-sm font-mono',
              'bg-slate-800/60 border border-slate-600/50',
              'text-slate-200 placeholder-slate-500',
              'focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30',
              'transition-all'
            )}
          />
        </div>

        {result.isPlaceholder && (
          <div
            className={cn(
              'mt-3 p-3 rounded-lg',
              'bg-amber-500/10 border border-amber-500/30'
            )}
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-amber-300">
                  tree-query placeholder
                </p>
                <p className="text-[11px] text-amber-400/70 mt-1">
                  Full s-expression query support is coming soon. Currently supports simple node type matching.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">Results</span>
            <span className="text-[10px] font-mono text-slate-500">
              {result.nodes.length} matches
            </span>
          </div>

          <div className="space-y-1 max-h-[400px] overflow-y-auto">
            {result.nodes.length === 0 ? (
              <div className="text-center py-8">
                <Search className="w-8 h-8 mx-auto text-slate-600 mb-2" />
                <p className="text-xs text-slate-500">
                  {query.trim() ? 'No matching nodes' : 'Enter a query to search'}
                </p>
              </div>
            ) : (
              result.nodes.map((node) => {
                const color = graphRenderer.getNodeColor(node.type);
                const isSelected = node.id === selectedNodeId;

                return (
                  <button
                    key={node.id}
                    onClick={() => handleNodeClick(node.id)}
                    className={cn(
                      'w-full flex items-center gap-2 px-2 py-1.5 rounded text-left',
                      'transition-colors duration-150',
                      isSelected
                        ? 'bg-cyan-500/15 border border-cyan-500/30'
                        : 'hover:bg-slate-800/60 border border-transparent'
                    )}
                  >
                    <ChevronRight
                      className={cn('w-3 h-3 transition-colors', {
                        'text-cyan-400': isSelected,
                        'text-slate-500': !isSelected,
                      })}
                    />
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                      style={{
                        backgroundColor: `${color}25`,
                        color: color,
                      }}
                    >
                      {node.type}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono ml-auto">
                      L{node.startPosition.row + 1}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-700/50">
          <p className="text-[10px] text-slate-500 mb-2">Quick examples:</p>
          <div className="space-y-1">
            {['call_expression', 'function_declaration', 'identifier'].map((example) => (
              <button
                key={example}
                onClick={() => setQuery(example)}
                className="block w-full text-left text-[11px] text-slate-400 hover:text-cyan-400 font-mono px-2 py-1 rounded hover:bg-slate-800/40 transition-colors"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
