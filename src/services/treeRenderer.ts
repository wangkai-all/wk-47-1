import { ASTNode } from '@/types/ast';

export interface FlatTreeNode {
  id: string;
  type: string;
  depth: number;
  isNamed: boolean;
  hasChildren: boolean;
  isExpanded: boolean;
  isFiltered: boolean;
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
  startIndex: number;
  endIndex: number;
  text: string;
  parentId: string | null;
}

class TreeRenderer {
  private expandedNodes: Set<string> = new Set();
  private filteredTypes: Set<string> | null = null;
  private searchQuery: string = '';

  setExpanded(nodeId: string, expanded: boolean): void {
    if (expanded) {
      this.expandedNodes.add(nodeId);
    } else {
      this.expandedNodes.delete(nodeId);
    }
  }

  toggleExpanded(nodeId: string): void {
    if (this.expandedNodes.has(nodeId)) {
      this.expandedNodes.delete(nodeId);
    } else {
      this.expandedNodes.add(nodeId);
    }
  }

  isExpanded(nodeId: string): boolean {
    return this.expandedNodes.has(nodeId);
  }

  expandAll(root: ASTNode): void {
    this.walk(root, (node) => {
      if (node.children.length > 0) {
        this.expandedNodes.add(node.id);
      }
    });
  }

  collapseAll(): void {
    this.expandedNodes.clear();
  }

  setFilterTypes(types: string[] | null): void {
    this.filteredTypes = types ? new Set(types) : null;
  }

  setSearchQuery(query: string): void {
    this.searchQuery = query.toLowerCase();
  }

  flatten(root: ASTNode): FlatTreeNode[] {
    const result: FlatTreeNode[] = [];
    this.flattenNode(root, 0, null, result);
    return result;
  }

  private flattenNode(
    node: ASTNode,
    depth: number,
    parentId: string | null,
    result: FlatTreeNode[]
  ): boolean {
    const hasChildren = node.children.length > 0;
    const isExpanded = this.expandedNodes.has(node.id);
    const isFiltered = this.isNodeFiltered(node);

    const flatNode: FlatTreeNode = {
      id: node.id,
      type: node.type,
      depth,
      isNamed: node.isNamed,
      hasChildren,
      isExpanded,
      isFiltered,
      startRow: node.startPosition.row,
      startCol: node.startPosition.column,
      endRow: node.endPosition.row,
      endCol: node.endPosition.column,
      startIndex: node.startIndex,
      endIndex: node.endIndex,
      text: node.text || '',
      parentId,
    };

    if (this.filteredTypes || this.searchQuery) {
      const matchesSelf = this.matchesFilter(node);
      let hasMatchingDescendant = false;

      if (hasChildren) {
        for (const child of node.children) {
          if (this.hasMatchingDescendant(child)) {
            hasMatchingDescendant = true;
            break;
          }
        }
      }

      if (!matchesSelf && !hasMatchingDescendant) {
        return false;
      }

      result.push(flatNode);

      if (hasChildren && isExpanded) {
        for (const child of node.children) {
          this.flattenNode(child, depth + 1, node.id, result);
        }
      }

      return true;
    }

    result.push(flatNode);

    if (hasChildren && isExpanded) {
      for (const child of node.children) {
        this.flattenNode(child, depth + 1, node.id, result);
      }
    }

    return true;
  }

  private matchesFilter(node: ASTNode): boolean {
    if (this.filteredTypes && !this.filteredTypes.has(node.type)) {
      return false;
    }

    if (this.searchQuery) {
      const typeMatch = node.type.toLowerCase().includes(this.searchQuery);
      const textMatch = (node.text || '').toLowerCase().includes(this.searchQuery);
      return typeMatch || textMatch;
    }

    return true;
  }

  private hasMatchingDescendant(node: ASTNode): boolean {
    if (this.matchesFilter(node)) {
      return true;
    }

    for (const child of node.children) {
      if (this.hasMatchingDescendant(child)) {
        return true;
      }
    }

    return false;
  }

  private isNodeFiltered(_node: ASTNode): boolean {
    return false;
  }

  getNodeById(root: ASTNode, id: string): ASTNode | null {
    let result: ASTNode | null = null;
    this.walk(root, (node) => {
      if (node.id === id) {
        result = node;
        return false;
      }
      return true;
    });
    return result;
  }

  getNodeAtPosition(root: ASTNode, row: number, column: number): ASTNode | null {
    let bestMatch: ASTNode | null = null;

    this.walk(root, (node) => {
      const inRange =
        (node.startPosition.row < row || (node.startPosition.row === row && node.startPosition.column <= column)) &&
        (node.endPosition.row > row || (node.endPosition.row === row && node.endPosition.column >= column));

      if (inRange) {
        if (!bestMatch || this.isDescendantOf(node, bestMatch)) {
          bestMatch = node;
        }
      }

      return true;
    });

    return bestMatch;
  }

  private isDescendantOf(node: ASTNode, ancestor: ASTNode): boolean {
    if (node.startIndex >= ancestor.startIndex && node.endIndex <= ancestor.endIndex) {
      return node.startIndex > ancestor.startIndex || node.endIndex < ancestor.endIndex;
    }
    return false;
  }

  walk(root: ASTNode, callback: (node: ASTNode) => boolean | void): void {
    const continueWalk = callback(root);
    if (continueWalk === false) return;

    for (const child of root.children) {
      this.walk(child, callback);
    }
  }

  collectNodeTypes(root: ASTNode): string[] {
    const types = new Set<string>();

    this.walk(root, (node) => {
      types.add(node.type);
    });

    return Array.from(types).sort();
  }

  countNodes(root: ASTNode): number {
    let count = 0;
    this.walk(root, () => {
      count++;
    });
    return count;
  }
}

export const treeRenderer = new TreeRenderer();
