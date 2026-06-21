import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as d3 from 'd3-force';
import { useASTStore } from '@/store/useASTStore';
import { useFilterStore } from '@/store/useFilterStore';
import { graphRenderer } from '@/services/graphRenderer';
import { GraphNode, GraphLink } from '@/types/ast';
import { cn } from '@/lib/utils';
import { ZoomIn, ZoomOut, Maximize2, RotateCcw } from 'lucide-react';

export function GraphView() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [links, setLinks] = useState<GraphLink[]>([]);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  const ast = useASTStore((state) => state.ast);
  const selectedNodeId = useASTStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useASTStore((state) => state.setSelectedNodeId);
  const filteredTypes = useFilterStore((state) => state.filteredTypes);

  const graphData = useMemo(() => {
    if (!ast) return { nodes: [], links: [] };
    graphRenderer.setFilterTypes(filteredTypes.length > 0 ? filteredTypes : null);
    return graphRenderer.convertToGraphData(ast);
  }, [ast, filteredTypes]);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateDimensions = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        setDimensions({ width, height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);

    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    if (graphData.nodes.length === 0) {
      setNodes([]);
      setLinks([]);
      if (simulationRef.current) {
        simulationRef.current.stop();
        simulationRef.current = null;
      }
      return;
    }

    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const initialNodes = graphData.nodes.map((n) => ({
      ...n,
      x: dimensions.width / 2 + (Math.random() - 0.5) * 200,
      y: dimensions.height / 2 + (Math.random() - 0.5) * 200,
    }));

    const initialLinks = graphData.links.map((l) => ({ ...l }));

    setNodes(initialNodes);
    setLinks(initialLinks);

    const simulation = d3
      .forceSimulation<GraphNode>(initialNodes)
      .force(
        'link',
        d3
          .forceLink<GraphNode, GraphLink>(initialLinks)
          .id((d: any) => d.id)
          .distance(80)
          .strength(0.6)
      )
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(dimensions.width / 2, dimensions.height / 2))
      .force('collision', d3.forceCollide().radius(30))
      .on('tick', () => {
        setNodes([...initialNodes]);
        setLinks([...initialLinks]);
      });

    simulationRef.current = simulation;

    return () => {
      simulation.stop();
    };
  }, [graphData, dimensions]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setTransform((prev) => ({
      ...prev,
      k: Math.max(0.1, Math.min(3, prev.k * delta)),
    }));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).tagName === 'circle') return;
    setIsDragging(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      tx: transform.x,
      ty: transform.y,
    };
  }, [transform]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setTransform((prev) => ({
      ...prev,
      x: dragStart.current.tx + dx,
      y: dragStart.current.ty + dy,
    }));
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleZoomIn = () => {
    setTransform((prev) => ({ ...prev, k: Math.min(3, prev.k * 1.2) }));
  };

  const handleZoomOut = () => {
    setTransform((prev) => ({ ...prev, k: Math.max(0.1, prev.k * 0.8) }));
  };

  const handleReset = () => {
    setTransform({ x: 0, y: 0, k: 1 });
    if (simulationRef.current) {
      simulationRef.current.alpha(0.3).restart();
    }
  };

  const handleNodeClick = (nodeId: string) => {
    setSelectedNodeId(nodeId);
  };

  if (!ast || nodes.length === 0) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/50 bg-slate-800/30">
          <span className="text-xs font-medium text-slate-400">AST Graph</span>
          <span className="text-[10px] text-slate-500 font-mono">0 nodes</span>
        </div>
        <div className="flex items-center justify-center flex-1 text-slate-500">
          <div className="text-center">
            <p className="text-sm">No graph to display</p>
            <p className="text-xs mt-1 text-slate-600">Paste code to generate graph</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/50 bg-slate-800/30 z-10">
        <span className="text-xs font-medium text-slate-400">AST Graph</span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-500 font-mono">
            {nodes.length} nodes
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={handleZoomOut}
              className="p-1 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleZoomIn}
              className="p-1 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleReset}
              className="p-1 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-hidden cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="w-full h-full"
        >
          <defs>
            <radialGradient id="bg-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(6, 182, 212, 0.05)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width="100%" height="100%" fill="url(#bg-glow)" />

          <g
            transform={`translate(${transform.x}, ${transform.y}) scale(${transform.k})`}
          >
            {links.map((link, i) => {
              const source = nodes.find((n) => n.id === link.source);
              const target = nodes.find((n) => n.id === link.target);
              if (!source || !target) return null;

              const sx = source.x || 0;
              const sy = source.y || 0;
              const tx = target.x || 0;
              const ty = target.y || 0;

              const midX = (sx + tx) / 2;
              const midY = (sy + ty) / 2 - 20;

              return (
                <path
                  key={`link-${i}`}
                  d={`M ${sx} ${sy} Q ${midX} ${midY} ${tx} ${ty}`}
                  stroke="rgba(100, 116, 139, 0.3)"
                  strokeWidth="1.5"
                  fill="none"
                />
              );
            })}

            {nodes.map((node) => {
              const color = graphRenderer.getNodeColor(node.type);
              const radius = graphRenderer.getNodeRadius(node);
              const isSelected = node.id === selectedNodeId;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer"
                  onClick={() => handleNodeClick(node.id)}
                >
                  {isSelected && (
                    <circle
                      r={radius + 8}
                      fill="none"
                      stroke={color}
                      strokeWidth="2"
                      opacity="0.5"
                      className="animate-pulse"
                    />
                  )}
                  <circle
                    r={radius}
                    fill={`${color}33`}
                    stroke={color}
                    strokeWidth="2"
                    filter="url(#glow)"
                    className="transition-all duration-200 hover:stroke-cyan-300"
                  />
                  <text
                    textAnchor="middle"
                    dy="0.35em"
                    fill="#e2e8f0"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    style={{ pointerEvents: 'none' }}
                  >
                    {node.label.length > 8 ? node.label.slice(0, 7) + '…' : node.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
