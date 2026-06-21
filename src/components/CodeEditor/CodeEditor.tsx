import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { useEditorStore } from '@/store/useEditorStore';
import { useASTStore } from '@/store/useASTStore';
import { treeRenderer } from '@/services/treeRenderer';
import { cn } from '@/lib/utils';

interface CodeEditorProps {
  className?: string;
}

export function CodeEditor({ className }: CodeEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  const setCode = useEditorStore((state) => state.setCode);
  const code = useEditorStore((state) => state.code);
  const setCursorPosition = useEditorStore((state) => state.setCursorPosition);

  const ast = useASTStore((state) => state.ast);
  const selectedNodeId = useASTStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useASTStore((state) => state.setSelectedNodeId);

  useEffect(() => {
    if (!editorRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        const newCode = update.state.doc.toString();
        setCode(newCode);
      }

      if (update.selectionSet || update.focusChanged) {
        const sel = update.state.selection.main;
        const line = update.state.doc.lineAt(sel.head);
        setCursorPosition(line.number - 1, sel.head - line.from);

        if (ast && update.selectionSet && !update.docChanged) {
          const pos = update.state.selection.main.head;
          const lineInfo = update.state.doc.lineAt(pos);
          const row = lineInfo.number - 1;
          const col = pos - lineInfo.from;
          const node = treeRenderer.getNodeAtPosition(ast, row, col);
          if (node) {
            setSelectedNodeId(node.id);
          }
        }
      }
    });

    const highlightTheme = EditorView.theme({
      '&': {
        backgroundColor: 'transparent',
        height: '100%',
      },
      '.cm-scroller': {
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
        fontSize: '13px',
        lineHeight: '1.6',
      },
      '.cm-gutters': {
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        color: '#64748b',
        border: 'none',
        borderRight: '1px solid rgba(71, 85, 105, 0.3)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'rgba(6, 182, 212, 0.1)',
        color: '#06b6d4',
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(6, 182, 212, 0.05)',
      },
      '.cm-cursor': {
        borderLeftColor: '#06b6d4',
      },
      '.cm-selectionBackground': {
        backgroundColor: 'rgba(6, 182, 212, 0.2) !important',
      },
      '&.cm-focused .cm-selectionBackground': {
        backgroundColor: 'rgba(6, 182, 212, 0.25) !important',
      },
    });

    const state = EditorState.create({
      doc: code,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        bracketMatching(),
        indentOnInput(),
        autocompletion(),
        keymap.of([...defaultKeymap, ...historyKeymap, ...completionKeymap]),
        highlightTheme,
        updateListener,
        EditorView.lineWrapping,
      ],
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!viewRef.current) return;

    const currentCode = viewRef.current.state.doc.toString();
    if (code !== currentCode) {
      viewRef.current.dispatch({
        changes: {
          from: 0,
          to: currentCode.length,
          insert: code,
        },
      });
    }
  }, [code]);

  useEffect(() => {
    if (!viewRef.current || !ast || !selectedNodeId) return;

    const node = treeRenderer.getNodeById(ast, selectedNodeId);
    if (!node) return;

    viewRef.current.dispatch({
      selection: {
        anchor: node.startIndex,
        head: node.endIndex,
      },
      effects: EditorView.scrollIntoView(node.startIndex, { y: 'center' }),
    });
  }, [selectedNodeId, ast]);

  return (
    <div
      className={cn(
        'relative flex flex-col h-full bg-slate-900/40',
        className
      )}
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/50 bg-slate-800/30">
        <span className="text-xs font-medium text-slate-400">Source Code</span>
        <CursorPositionDisplay />
      </div>
      <div ref={editorRef} className="flex-1 overflow-hidden" />
    </div>
  );
}

function CursorPositionDisplay() {
  const cursorPosition = useEditorStore((state) => state.cursorPosition);

  return (
    <span className="text-[10px] text-slate-500 font-mono">
      Ln {cursorPosition.row + 1}, Col {cursorPosition.column + 1}
    </span>
  );
}
