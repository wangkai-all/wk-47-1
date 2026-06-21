import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { languages } from '@/data/languages';
import { useASTStore } from '@/store/useASTStore';
import { useEditorStore } from '@/store/useEditorStore';
import { cn } from '@/lib/utils';

export function LanguageSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const currentLanguageId = useASTStore((state) => state.currentLanguageId);
  const setCurrentLanguageId = useASTStore((state) => state.setCurrentLanguageId);
  const resetParse = useASTStore((state) => state.resetParse);
  const setCode = useEditorStore((state) => state.setCode);

  const currentLang = languages.find((l) => l.id === currentLanguageId);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (langId: string) => {
    const lang = languages.find((l) => l.id === langId);
    if (lang) {
      setCurrentLanguageId(langId);
      setCode(lang.sampleCode);
      resetParse();
    }
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg',
          'bg-slate-800/60 hover:bg-slate-700/60',
          'border border-slate-600/50',
          'text-slate-200 text-sm font-medium',
          'transition-all duration-200',
          'hover:border-cyan-500/50'
        )}
      >
        <Globe className="w-4 h-4 text-cyan-400" />
        <span>{currentLang?.name || 'Select Language'}</span>
        <ChevronDown
          className={cn('w-4 h-4 text-slate-400 transition-transform duration-200', {
            'rotate-180': isOpen,
          })}
        />
      </button>

      {isOpen && (
        <div
          className={cn(
            'absolute top-full left-0 mt-2 w-48',
            'bg-slate-800/95 backdrop-blur-sm',
            'border border-slate-600/50 rounded-lg',
            'shadow-xl shadow-black/30',
            'z-50 overflow-hidden',
            'animate-in fade-in slide-in-from-top-2 duration-200'
          )}
        >
          {languages.map((lang) => (
            <button
              key={lang.id}
              onClick={() => handleSelect(lang.id)}
              className={cn(
                'w-full px-4 py-2.5 text-left text-sm',
                'transition-colors duration-150',
                lang.id === currentLanguageId
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
              )}
            >
              {lang.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
