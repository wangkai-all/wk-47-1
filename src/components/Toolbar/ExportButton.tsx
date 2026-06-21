import { useState, useRef, useEffect } from 'react';
import { Download, FileJson, Share2 } from 'lucide-react';
import { useASTStore } from '@/store/useASTStore';
import { exporter } from '@/services/exporter';
import { cn } from '@/lib/utils';

export function ExportButton() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const ast = useASTStore((state) => state.ast);
  const currentLanguageId = useASTStore((state) => state.currentLanguageId);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExportJSON = () => {
    if (ast) {
      exporter.downloadJSON(ast, `${currentLanguageId}-ast.json`);
    }
    setIsOpen(false);
  };

  const handleExportDOT = () => {
    if (ast) {
      exporter.downloadDOT(ast, `${currentLanguageId}-ast.dot`);
    }
    setIsOpen(false);
  };

  const disabled = !ast;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg',
          'border transition-all duration-200',
          disabled
            ? 'bg-slate-800/30 border-slate-700/30 text-slate-600 cursor-not-allowed'
            : 'bg-slate-800/60 border-slate-600/50 text-slate-200 hover:bg-slate-700/60 hover:border-cyan-500/50'
        )}
      >
        <Download className="w-4 h-4" />
        <span className="text-sm font-medium">Export</span>
      </button>

      {isOpen && !disabled && (
        <div
          className={cn(
            'absolute top-full right-0 mt-2 w-48',
            'bg-slate-800/95 backdrop-blur-sm',
            'border border-slate-600/50 rounded-lg',
            'shadow-xl shadow-black/30',
            'z-50 overflow-hidden',
            'animate-in fade-in slide-in-from-top-2 duration-200'
          )}
        >
          <button
            onClick={handleExportJSON}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors"
          >
            <FileJson className="w-4 h-4 text-yellow-400" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={handleExportDOT}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors"
          >
            <Share2 className="w-4 h-4 text-emerald-400" />
            <span>Export DOT (Graphviz)</span>
          </button>
        </div>
      )}
    </div>
  );
}
