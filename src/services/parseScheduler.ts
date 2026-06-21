import { ASTNode, LanguageConfig, ParseStatus, CancelToken } from '@/types/ast';
import { grammarLoader } from './grammarLoader';
import { mockParser } from './mockParser';
import { createCancelToken, yieldToMain } from '@/utils/cancelable';

interface ParseSchedulerOptions {
  chunkSize?: number;
  useMock?: boolean;
  onProgress?: (progress: number) => void;
  onStatusChange?: (status: ParseStatus) => void;
}

class ParseScheduler {
  private currentToken: CancelToken | null = null;
  private chunkSize: number = 50;
  private useMock: boolean = true;

  async parse(
    code: string,
    language: LanguageConfig,
    options: ParseSchedulerOptions = {}
  ): Promise<ASTNode | null> {
    this.cancel();

    const token = createCancelToken();
    this.currentToken = token;

    const { chunkSize, useMock, onProgress, onStatusChange } = options;
    if (chunkSize) this.chunkSize = chunkSize;
    if (useMock !== undefined) this.useMock = useMock;

    try {
      onStatusChange?.('loading');

      if (!this.useMock) {
        try {
          await grammarLoader.loadLanguage(language);

          if (token.isCanceled) {
            return null;
          }
        } catch (err) {
          console.warn('Failed to load real grammar, falling back to mock parser:', err);
          this.useMock = true;
        }
      }

      if (token.isCanceled) {
        onStatusChange?.('idle');
        return null;
      }

      onStatusChange?.('parsing');

      const result = await this.parseInChunks(code, token, onProgress);

      if (token.isCanceled) {
        onStatusChange?.('idle');
        return null;
      }

      onStatusChange?.('ready');
      onProgress?.(100);

      return result;
    } catch (error) {
      onStatusChange?.('error');
      throw error;
    } finally {
      if (this.currentToken === token) {
        this.currentToken = null;
      }
    }
  }

  private async parseInChunks(
    code: string,
    token: CancelToken,
    onProgress?: (progress: number) => void
  ): Promise<ASTNode> {
    const lines = code.split('\n');
    const totalLines = lines.length;

    if (totalLines <= this.chunkSize) {
      onProgress?.(50);
      await yieldToMain();
      onProgress?.(100);
      return this.doParse(code);
    }

    const totalChunks = Math.ceil(totalLines / this.chunkSize);
    onProgress?.(0);

    let processedLines = 0;

    for (let i = 0; i < totalChunks; i++) {
      if (token.isCanceled) {
        throw new Error('Parse canceled');
      }

      processedLines = Math.min((i + 1) * this.chunkSize, totalLines);
      const progress = Math.round((processedLines / totalLines) * 80);
      onProgress?.(progress);

      await yieldToMain();
    }

    onProgress?.(90);
    const ast = this.doParse(code);
    onProgress?.(100);

    return ast;
  }

  private doParse(code: string): ASTNode {
    if (this.useMock) {
      return mockParser.parse(code);
    }

    const parser = grammarLoader.getParser();
    if (!parser) {
      return mockParser.parse(code);
    }

    try {
      const tree = parser.parse(code);
      return this.convertTree(tree.rootNode);
    } catch (err) {
      console.warn('Real parser failed, using mock:', err);
      return mockParser.parse(code);
    }
  }

  private convertTree(node: any): ASTNode {
    const result: ASTNode = {
      id: this.nodeId(),
      type: node.type,
      startPosition: {
        row: node.startPosition.row,
        column: node.startPosition.column,
      },
      endPosition: {
        row: node.endPosition.row,
        column: node.endPosition.column,
      },
      startIndex: node.startIndex,
      endIndex: node.endIndex,
      children: [],
      isNamed: node.isNamed(),
      text: node.text,
    };

    if (node.children) {
      result.children = node.children.map((child: any) => this.convertTree(child));
    }

    return result;
  }

  private nodeId(): string {
    return Math.random().toString(36).substring(2, 11);
  }

  cancel(): void {
    if (this.currentToken) {
      this.currentToken.cancel();
      this.currentToken = null;
    }
  }

  isParsing(): boolean {
    return this.currentToken !== null;
  }
}

export const parseScheduler = new ParseScheduler();
