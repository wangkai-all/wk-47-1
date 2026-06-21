import { Search } from 'lucide-react';
import { useEditorStore } from '@/store/useEditorStore';
import { cn } from '@/lib/utils';

export function QueryButton() {
  const isQueryPanelOpen = useEditorStore((state) => state.isQueryPanelOpen);
  const toggleQueryPanel = useEditorStore((state) => state.toggleQueryPanel);

  return (
    <button
      onClick={toggleQueryPanel}
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg',
        'border transition-all duration-200',
        isQueryPanelOpen
          ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
          : 'bg-slate-800/60 border-slate-600/50 text-slate-200 hover:bg-slate-700/60 hover:border-cyan-500/50'
      )}
      title="Query (S-expression)"
    >
      <Search className="w-4 h-4" />
      <span className="text-sm font-medium">Query</span>
    </button>
  );
}
