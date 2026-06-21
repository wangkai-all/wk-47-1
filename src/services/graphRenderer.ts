import { ASTNode, GraphData, GraphNode, GraphLink } from '@/types/ast';
import * as d3 from 'd3-force';

class GraphRenderer {
  private filteredTypes: Set<string> | null = null;

  setFilterTypes(types: string[] | null): void {
    this.filteredTypes = types ? new Set(types) : null;
  }

  convertToGraphData(root: ASTNode): GraphData {
    const nodes: GraphNode[] = [];
    const links: GraphLink[] = [];

    this.addNode(root, 0, nodes, links);

    return { nodes, links };
  }

  private addNode(
    node: ASTNode,
    depth: number,
    nodes: GraphNode[],
    links: GraphLink[]
  ): boolean {
    const isFiltered = this.filteredTypes && !this.filteredTypes.has(node.type);

    const graphNode: GraphNode = {
      id: node.id,
      type: node.type,
      label: node.type,
      depth,
    };

    if (isFiltered) {
      return false;
    }

    nodes.push(graphNode);

    let hasVisibleChildren = false;

    for (const child of node.children) {
      const childVisible = this.addNode(child, depth + 1, nodes, links);
      if (childVisible) {
        hasVisibleChildren = true;
        links.push({
          source: node.id,
          target: child.id,
        });
      }
    }

    return true;
  }

  createForceSimulation(
    graphData: GraphData,
    width: number,
    height: number,
    onTick: (nodes: GraphNode[], links: GraphLink[]) => void
  ): d3.Simulation<GraphNode, GraphLink> {
    const nodes = [...graphData.nodes];
    const links = graphData.links.map((l) => ({ ...l }));

    const simulation = d3
      .forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<GraphNode, GraphLink>(links)
          .id((d: GraphNode) => d.id)
          .distance(60)
          .strength(0.5)
      )
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(25))
      .on('tick', () => {
        onTick(nodes, links);
      });

    return simulation;
  }

  getNodeColor(type: string): string {
    const colors: Record<string, string> = {
      program: '#00d4ff',
      function_declaration: '#ff6b6b',
      if_statement: '#ffd93d',
      return_statement: '#6bcb77',
      variable_declaration: '#9b59b6',
      expression_statement: '#e17055',
      call_expression: '#00cec9',
      binary_expression: '#fd79a8',
      identifier: '#a8dadc',
      number: '#f1c40f',
      string: '#2ecc71',
      keyword: '#e74c3c',
      operator: '#95a5a6',
      comment: '#7f8c8d',
      formal_parameters: '#3498db',
      statement_block: '#8e44ad',
      arguments: '#16a085',
    };

    return colors[type] || '#6c7ae0';
  }

  getNodeRadius(node: GraphNode): number {
    if (node.type === 'program' || node.type === 'function_declaration') {
      return 20;
    }
    if (node.type === 'if_statement' || node.type === 'call_expression') {
      return 15;
    }
    return 10 + Math.min(8, node.depth * 2);
  }
}

export const graphRenderer = new GraphRenderer();
