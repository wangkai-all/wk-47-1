import { ASTNode } from '@/types/ast';
import { treeRenderer } from './treeRenderer';

export interface QueryResult {
  nodes: ASTNode[];
  query: string;
  isPlaceholder: boolean;
}

class QueryEngine {
  private isPlaceholder: boolean = true;

  query(root: ASTNode, expression: string): QueryResult {
    const results: ASTNode[] = [];

    if (!expression.trim()) {
      return {
        nodes: [],
        query: expression,
        isPlaceholder: this.isPlaceholder,
      };
    }

    const trimmed = expression.trim();

    if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
      const typeMatch = trimmed.match(/^\(\s*(\w+)/);
      if (typeMatch) {
        const nodeType = typeMatch[1];
        treeRenderer.walk(root, (node) => {
          if (node.type === nodeType) {
            results.push(node);
          }
        });
      }
    } else {
      treeRenderer.walk(root, (node) => {
        if (
          node.type.toLowerCase().includes(trimmed.toLowerCase()) ||
          (node.text || '').toLowerCase().includes(trimmed.toLowerCase())
        ) {
          results.push(node);
        }
      });
    }

    return {
      nodes: results,
      query: expression,
      isPlaceholder: this.isPlaceholder,
    };
  }

  toSExpression(node: ASTNode): string {
    if (node.children.length === 0) {
      if (node.text) {
        return `(${node.type} ${JSON.stringify(node.text)})`;
      }
      return `(${node.type})`;
    }

    const children = node.children
      .map((child) => this.toSExpression(child))
      .join(' ');

    return `(${node.type} ${children})`;
  }

  getIsPlaceholder(): boolean {
    return this.isPlaceholder;
  }
}

export const queryEngine = new QueryEngine();
