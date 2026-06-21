import { TreePine, Network } from 'lucide-react';
import { useASTStore } from '@/store/useASTStore';
import { ViewMode } from '@/types/ast';
import { cn } from '@/lib/utils';

export function ViewToggle() {
  const viewMode = useASTStore((state) => state.viewMode);
  const setViewMode = useASTStore((state) => state.setViewMode);

  const modes: { id: ViewMode; icon: typeof TreePine; label: string }[] = [
    { id: 'tree', icon: TreePine, label: 'Tree' },
    { id: 'graph', icon: Network, label: 'Graph' },
  ];

  return (
    <div className="flex items-center bg-slate-800/60 rounded-lg p-1 border border-slate-600/50">
      {modes.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => setViewMode(id)}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium',
            'transition-all duration-200',
            viewMode === id
              ? 'bg-cyan-500/20 text-cyan-300 shadow-inner'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
          )}
          title={label}
        >
          <Icon className="w-4 h-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
