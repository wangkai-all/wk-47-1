import { useEffect, useRef, useMemo } from 'react';
import { Toolbar } from '@/components/Toolbar/Toolbar';
import { CodeEditor } from '@/components/CodeEditor/CodeEditor';
import { TreeView } from '@/components/TreeView/TreeView';
import { GraphView } from '@/components/GraphView/GraphView';
import { FilterBar } from '@/components/FilterBar/FilterBar';
import { QueryPanel } from '@/components/QueryPanel/QueryPanel';
import { useASTStore } from '@/store/useASTStore';
import { useEditorStore } from '@/store/useEditorStore';
import { parseScheduler } from '@/services/parseScheduler';
import { treeRenderer } from '@/services/treeRenderer';
import { languages, getLanguageById } from '@/data/languages';
import { ParseStatus } from '@/types/ast';
import { cn } from '@/lib/utils';

export default function App() {
  const viewMode = useASTStore((state) => state.viewMode);
  const currentLanguageId = useASTStore((state) => state.currentLanguageId);
  const setAST = useASTStore((state) => state.setAST);
  const setParseStatus = useASTStore((state) => state.setParseStatus);
  const setParseProgress = useASTStore((state) => state.setParseProgress);
  const setParseError = useASTStore((state) => state.setParseError);
  const ast = useASTStore((state) => state.ast);
  const isQueryPanelOpen = useEditorStore((state) => state.isQueryPanelOpen);

  const code = useEditorStore((state) => state.code);
  const setCode = useEditorStore((state) => state.setCode);

  const parseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nodeCount = useMemo(() => {
    if (!ast) return 0;
    return treeRenderer.countNodes(ast);
  }, [ast]);

  const lineCount = useMemo(() => {
    return code.split('\n').length;
  }, [code]);

  useEffect(() => {
    const lang = getLanguageById(currentLanguageId);
    if (lang) {
      setCode(lang.sampleCode);
    }
  }, [currentLanguageId, setCode]);

  useEffect(() => {
    if (!code.trim()) {
      setAST(null);
      setParseStatus('idle');
      return;
    }

    if (parseTimeoutRef.current) {
      clearTimeout(parseTimeoutRef.current);
    }

    parseTimeoutRef.current = setTimeout(() => {
      triggerParse();
    }, 300);

    return () => {
      if (parseTimeoutRef.current) {
        clearTimeout(parseTimeoutRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, currentLanguageId]);

  const triggerParse = async () => {
    const lang = getLanguageById(currentLanguageId);
    if (!lang) return;

    parseScheduler.cancel();

    try {
      setParseStatus('parsing');
      setParseProgress(0);

      const result = await parseScheduler.parse(code, lang, {
        useMock: true,
        onProgress: (progress) => {
          setParseProgress(progress);
        },
        onStatusChange: (status: ParseStatus) => {
          setParseStatus(status);
        },
      });

      if (result) {
        setAST(result);
        setParseStatus('ready');
        setParseProgress(100);
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Parse error');
      setParseStatus('error');
    }
  };

  const currentLangName = languages.find((l) => l.id === currentLanguageId)?.name || '';

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900" />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `
              linear-gradient(rgba(100, 116, 139, 0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(100, 116, 139, 0.03) 1px, transparent 1px)
            `,
            backgroundSize: '24px 24px',
          }}
        />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col h-full">
        <Toolbar />

        <div className="flex-1 flex min-h-0">
          <div className="w-1/2 min-w-0 flex flex-col">
            <div className="flex-1 min-h-0">
              <CodeEditor className="h-full" />
            </div>
          </div>

          <div
            className={cn('w-1/2 min-w-0 flex flex-col relative border-l border-slate-700/50', {
              'mr-80': isQueryPanelOpen,
            })}
          >
            <div className="flex-1 min-h-0 relative">
              {viewMode === 'tree' ? <TreeView /> : <GraphView />}
            </div>

            <FilterBar />
          </div>
        </div>

        <QueryPanel />

        <footer className="h-7 flex items-center justify-between px-4 border-t border-slate-700/50 bg-slate-900/60 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <span className="text-[10px] text-slate-500 font-mono">{currentLangName}</span>
            <span className="text-[10px] text-slate-600">{lineCount} lines</span>
            <span className="text-[10px] text-slate-600">{nodeCount} nodes</span>
          </div>
          <div className="text-[10px] text-slate-600">
            Tree-sitter AST Visualizer · {viewMode === 'tree' ? 'Tree View' : 'Graph View'}
          </div>
        </footer>
      </div>
    </div>
  );
}
