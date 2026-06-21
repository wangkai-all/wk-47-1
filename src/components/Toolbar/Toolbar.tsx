import { LanguageSelector } from './LanguageSelector';
import { ViewToggle } from './ViewToggle';
import { ExportButton } from './ExportButton';
import { QueryButton } from './QueryButton';
import { useASTStore } from '@/store/useASTStore';
import { Loader2, AlertCircle, CheckCircle, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

function StatusIndicator() {
  const parseStatus = useASTStore((state) => state.parseStatus);
  const parseProgress = useASTStore((state) => state.parseProgress);

  const statusConfig = {
    idle: { icon: Circle, label: 'Ready', color: 'text-slate-500' },
    loading: { icon: Loader2, label: 'Loading Grammar', color: 'text-yellow-400' },
    parsing: { icon: Loader2, label: 'Parsing', color: 'text-cyan-400' },
    ready: { icon: CheckCircle, label: 'Parsed', color: 'text-emerald-400' },
    error: { icon: AlertCircle, label: 'Error', color: 'text-red-400' },
  };

  const config = statusConfig[parseStatus];
  const Icon = config.icon;

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <Icon
          className={cn('w-4 h-4', config.color, {
            'animate-spin': parseStatus === 'loading' || parseStatus === 'parsing',
          })}
        />
        {(parseStatus === 'parsing' || parseStatus === 'loading') && (
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-1 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-300"
              style={{ width: `${parseProgress}%` }}
            />
          </div>
        )}
      </div>
      <span className={cn('text-xs font-medium', config.color)}>{config.label}</span>
    </div>
  );
}

export function Toolbar() {
  return (
    <header
      className={cn(
        'h-14 flex items-center justify-between px-4',
        'bg-slate-900/80 backdrop-blur-sm',
        'border-b border-slate-700/50',
        'sticky top-0 z-40'
      )}
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm">TS</span>
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">Tree-sitter AST Viewer</h1>
            <p className="text-[10px] text-slate-400">Syntax Tree Visualizer</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <StatusIndicator />
        <div className="w-px h-6 bg-slate-700/50" />
        <LanguageSelector />
        <ViewToggle />
        <QueryButton />
        <ExportButton />
      </div>
    </header>
  );
}
