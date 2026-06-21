import { ASTNode } from '@/types/ast';
import { graphRenderer } from './graphRenderer';

class Exporter {
  toJSON(root: ASTNode): string {
    const cleanNode = this.serializeNode(root);
    return JSON.stringify(cleanNode, null, 2);
  }

  private serializeNode(node: ASTNode): Record<string, unknown> {
    return {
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
      isNamed: node.isNamed,
      text: node.text,
      children: node.children.map((child) => this.serializeNode(child)),
    };
  }

  toDOT(root: ASTNode): string {
    const lines: string[] = [];
    lines.push('digraph AST {');
    lines.push('  rankdir=TD;');
    lines.push('  node [shape=ellipse, style=filled, fontname="JetBrains Mono", fontsize=10];');
    lines.push('  edge [color="#555"];');
    lines.push('');

    this.addDOTNode(root, lines, 0);

    lines.push('}');

    return lines.join('\n');
  }

  private addDOTNode(node: ASTNode, lines: string[], idNum: number): number {
    const nodeId = `n${idNum}`;
    const color = graphRenderer.getNodeColor(node.type);

    const label = this.escapeDOT(node.type);
    lines.push(`  ${nodeId} [label="${label}", fillcolor="${color}33", color="${color}", fontcolor="white"];`);

    let nextId = idNum + 1;

    for (const child of node.children) {
      const childId = `n${nextId}`;
      lines.push(`  ${nodeId} -> ${childId};`);
      nextId = this.addDOTNode(child, lines, nextId);
    }

    return nextId;
  }

  private escapeDOT(str: string): string {
    return str.replace(/"/g, '\\"').replace(/\n/g, '\\n');
  }

  downloadJSON(root: ASTNode, filename: string = 'ast.json'): void {
    const content = this.toJSON(root);
    this.download(content, filename, 'application/json');
  }

  downloadDOT(root: ASTNode, filename: string = 'ast.dot'): void {
    const content = this.toDOT(root);
    this.download(content, filename, 'text/vnd.graphviz');
  }

  private download(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

export const exporter = new Exporter();
