import { useMemo, useRef, useEffect, useState } from 'react';
import { ChevronRight, ChevronDown, Circle } from 'lucide-react';
import { useASTStore } from '@/store/useASTStore';
import { useFilterStore } from '@/store/useFilterStore';
import { treeRenderer } from '@/services/treeRenderer';
import { graphRenderer } from '@/services/graphRenderer';
import { cn } from '@/lib/utils';
import type { FlatTreeNode } from '@/services/treeRenderer';
import { ASTNode } from '@/types/ast';

export function TreeView() {
  const ast = useASTStore((state) => state.ast);
  const selectedNodeId = useASTStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useASTStore((state) => state.setSelectedNodeId);
  const filteredTypes = useFilterStore((state) => state.filteredTypes);
  const searchQuery = useFilterStore((state) => state.searchQuery);
  const expandedNodeIds = useFilterStore((state) => state.expandedNodeIds);
  const toggleNodeExpanded = useFilterStore((state) => state.toggleNodeExpanded);
  const setNodeExpanded = useFilterStore((state) => state.setNodeExpanded);

  const containerRef = useRef<HTMLDivElement>(null);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 50 });

  useEffect(() => {
    if (ast && expandedNodeIds.size === 0) {
      expandFirstLevels(ast, 2);
    }
  }, [ast]);

  const expandFirstLevels = (node: ASTNode, levels: number, currentLevel: number = 0) => {
    if (currentLevel >= levels) return;
    if (node.children.length > 0) {
      setNodeExpanded(node.id, true);
      node.children.forEach((child) => {
        expandFirstLevels(child, levels, currentLevel + 1);
      });
    }
  };

  const flatNodes = useMemo(() => {
    if (!ast) return [];

    treeRenderer.setFilterTypes(filteredTypes.length > 0 ? filteredTypes : null);
    treeRenderer.setSearchQuery(searchQuery);

    expandedNodeIds.forEach((id) => {
      treeRenderer.setExpanded(id, true);
    });

    return treeRenderer.flatten(ast);
  }, [ast, filteredTypes, searchQuery, expandedNodeIds]);

  const itemHeight = 28;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, clientHeight } = container;
      const start = Math.floor(scrollTop / itemHeight) - 5;
      const end = start + Math.ceil(clientHeight / itemHeight) + 10;
      setVisibleRange({
        start: Math.max(0, start),
        end: Math.min(flatNodes.length, end),
      });
    };

    container.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => container.removeEventListener('scroll', handleScroll);
  }, [flatNodes.length]);

  useEffect(() => {
    if (selectedNodeId && containerRef.current) {
      const index = flatNodes.findIndex((n) => n.id === selectedNodeId);
      if (index >= 0) {
        containerRef.current.scrollTop = index * itemHeight - 100;
      }
    }
  }, [selectedNodeId, flatNodes]);

  if (!ast) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500">
        <div className="text-center">
          <Circle className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No AST parsed yet</p>
          <p className="text-xs mt-1 text-slate-600">Paste code to begin parsing</p>
        </div>
      </div>
    );
  }

  const visibleNodes = flatNodes.slice(visibleRange.start, visibleRange.end);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/50 bg-slate-800/30">
        <span className="text-xs font-medium text-slate-400">AST Tree</span>
        <span className="text-[10px] text-slate-500 font-mono">
          {flatNodes.length} nodes
        </span>
      </div>

      <div ref={containerRef} className="flex-1 overflow-auto font-mono text-xs">
        <div style={{ height: flatNodes.length * itemHeight, position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              top: visibleRange.start * itemHeight,
              left: 0,
              right: 0,
            }}
          >
            {visibleNodes.map((node) => (
              <TreeNodeItem
                key={node.id}
                node={node}
                isSelected={node.id === selectedNodeId}
                onToggle={() => toggleNodeExpanded(node.id)}
                onSelect={() => setSelectedNodeId(node.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface TreeNodeItemProps {
  node: FlatTreeNode;
  isSelected: boolean;
  onToggle: () => void;
  onSelect: () => void;
}

function TreeNodeItem({ node, isSelected, onToggle, onSelect }: TreeNodeItemProps) {
  const nodeColor = graphRenderer.getNodeColor(node.type);

  return (
    <div
      className={cn(
        'flex items-center gap-1 px-2 cursor-pointer transition-colors',
        'hover:bg-slate-700/30',
        isSelected && 'bg-cyan-500/15 border-l-2 border-cyan-400',
        !isSelected && 'border-l-2 border-transparent'
      )}
      style={{
        height: 28,
        paddingLeft: node.depth * 16 + 8,
      }}
      onClick={onSelect}
    >
      {node.hasChildren ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className="w-4 h-4 flex items-center justify-center text-slate-500 hover:text-slate-300 transition-colors"
        >
          {node.isExpanded ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronRight className="w-3 h-3" />
          )}
        </button>
      ) : (
        <div className="w-4" />
      )}

      <span
        className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide"
        style={{
          backgroundColor: `${nodeColor}25`,
          color: nodeColor,
        }}
      >
        {node.type}
      </span>

      {node.text && (
        <span className="ml-1 text-slate-400 truncate max-w-[200px]">
          {node.text.length > 30 ? node.text.slice(0, 30) + '...' : node.text}
        </span>
      )}
    </div>
  );
}
