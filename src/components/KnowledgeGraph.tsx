import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { store as vectorStore, type SourceRecord } from '../ai/vectorStore';
import { cosine } from '../ai/embeddings';
import { useStore } from '../store/appStore';
import { queuePrompt } from '../lib/bus';
import { Icon } from './Icons';

interface GraphNode {
  id: string;
  title: string;
  kind: 'knowledge' | 'document' | 'note' | 'conversation';
  category: string;
  color: string;
  chunkCount: number;
  embedding: Float32Array;
  excerpt: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface GraphEdge {
  source: string;
  target: string;
  weight: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  ml: '#5ef0c8',
  systems: '#7c8cff',
  web: '#ff9f1c',
  security: '#ff5c8a',
  science: '#a86bff',
  document: '#ffd166',
  conversation: '#818cf8',
  note: '#3dff94',
  core: '#60a5fa',
};

function sourceCategory(s: SourceRecord): string {
  if (s.kind === 'document') return 'document';
  if (s.kind === 'conversation') return 'conversation';
  if (s.kind === 'note') return 'note';
  if (s.id.startsWith('pk:p-ml-') || s.id.includes('lora') || s.id.includes('eval') || s.id.includes('rag')) return 'ml';
  if (s.id.startsWith('pk:p-web-') || s.id.includes('wasm') || s.id.includes('css') || s.id.includes('dom')) return 'web';
  if (s.id.includes('crypto') || s.id.includes('xss') || s.id.includes('security') || s.id.includes('auth')) return 'security';
  if (s.id.includes('relativity') || s.id.includes('quantum') || s.id.includes('crispr') || s.id.includes('astronomy')) return 'science';
  if (s.id.includes('distributed') || s.id.includes('cap') || s.id.includes('raft') || s.id.includes('linux')) return 'systems';
  return 'core';
}

export function KnowledgeGraph(): JSX.Element {
  const store = useStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const dragNodeRef = useRef<GraphNode | null>(null);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });

  // Build nodes & edges from VectorStore
  const { nodes, edges } = useMemo(() => {
    const rawSources = vectorStore.listSources();
    const gNodes: GraphNode[] = [];

    // Assign initial phyllotaxis spiral layout
    const golden = Math.PI * (3 - Math.sqrt(5));
    rawSources.forEach((s, i) => {
      const chunks = vectorStore.chunksFor(s.id);
      if (!chunks.length) return;
      const emb = chunks[0].embedding;
      const cat = sourceCategory(s);
      const theta = i * golden;
      const r = Math.sqrt(i + 1) * 28 + 20;

      gNodes.push({
        id: s.id,
        title: s.title,
        kind: s.kind,
        category: cat,
        color: CATEGORY_COLORS[cat] ?? '#7c8cff',
        chunkCount: chunks.length,
        embedding: emb,
        excerpt: chunks[0].text.slice(0, 280),
        x: Math.cos(theta) * r,
        y: Math.sin(theta) * r,
        vx: 0,
        vy: 0,
        radius: Math.min(12, Math.max(5, 5 + Math.log2(chunks.length + 1) * 2)),
      });
    });

    const gEdges: GraphEdge[] = [];
    for (let i = 0; i < gNodes.length; i++) {
      for (let j = i + 1; j < gNodes.length; j++) {
        const u = gNodes[i];
        const v = gNodes[j];
        const sim = cosine(u.embedding, v.embedding);
        if (sim > 0.36) {
          gEdges.push({ source: u.id, target: v.id, weight: sim });
        }
      }
    }

    return { nodes: gNodes, edges: gEdges };
  }, [store.documents.length, store.indexStats.chunks]);

  const filteredNodes = useMemo(() => {
    return nodes.filter((n) => {
      if (filter !== 'all' && n.category !== filter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return n.title.toLowerCase().includes(q) || n.excerpt.toLowerCase().includes(q);
      }
      return true;
    });
  }, [nodes, filter, search]);

  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes]);

  // Physics animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let running = true;

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    const step = () => {
      if (!running) return;

      const w = canvas.width;
      const h = canvas.height;

      // Force calculations
      const activeNodes = filteredNodes;
      const nLen = activeNodes.length;

      // 1. Repulsion between active nodes
      for (let i = 0; i < nLen; i++) {
        const a = activeNodes[i];
        for (let j = i + 1; j < nLen; j++) {
          const b = activeNodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy || 1;
          const dist = Math.sqrt(distSq);
          if (dist < 260) {
            const force = (160 / distSq) * 1.5;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            if (dragNodeRef.current !== a) {
              a.vx -= fx;
              a.vy -= fy;
            }
            if (dragNodeRef.current !== b) {
              b.vx += fx;
              b.vy += fy;
            }
          }
        }
      }

      // 2. Spring forces along edges
      edges.forEach((e) => {
        if (!filteredNodeIds.has(e.source) || !filteredNodeIds.has(e.target)) return;
        const u = nodeMap.get(e.source);
        const v = nodeMap.get(e.target);
        if (!u || !v) return;

        const dx = v.x - u.x;
        const dy = v.y - u.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const targetDist = 75 * (1 - e.weight * 0.4);
        const force = (dist - targetDist) * 0.015 * e.weight;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        if (dragNodeRef.current !== u) {
          u.vx += fx;
          u.vy += fy;
        }
        if (dragNodeRef.current !== v) {
          v.vx -= fx;
          v.vy -= fy;
        }
      });

      // 3. Center gravity and update positions
      activeNodes.forEach((n) => {
        if (dragNodeRef.current === n) return;
        // Gravity towards center
        n.vx -= n.x * 0.0035;
        n.vy -= n.y * 0.0035;

        // Damping
        n.vx *= 0.86;
        n.vy *= 0.86;

        n.x += n.vx;
        n.y += n.vy;
      });

      // Render
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2 + pan.x, h / 2 + pan.y);
      ctx.scale(zoom, zoom);

      // Draw Edges
      edges.forEach((e) => {
        if (!filteredNodeIds.has(e.source) || !filteredNodeIds.has(e.target)) return;
        const u = nodeMap.get(e.source);
        const v = nodeMap.get(e.target);
        if (!u || !v) return;

        const isHoveredEdge =
          (hoveredNode && (hoveredNode.id === u.id || hoveredNode.id === v.id)) ||
          (selectedNode && (selectedNode.id === u.id || selectedNode.id === v.id));

        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(v.x, v.y);
        ctx.lineWidth = isHoveredEdge ? 2 : Math.max(0.6, e.weight * 1.5);
        ctx.strokeStyle = isHoveredEdge
          ? 'rgba(124, 140, 255, 0.75)'
          : `rgba(130, 150, 200, ${e.weight * 0.22})`;
        ctx.stroke();
      });

      // Draw Nodes
      activeNodes.forEach((n) => {
        const isHovered = hoveredNode?.id === n.id;
        const isSelected = selectedNode?.id === n.id;

        // Outer glow on hover or select
        if (isHovered || isSelected) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius + 6, 0, Math.PI * 2);
          ctx.fillStyle = isSelected ? 'rgba(255, 209, 102, 0.35)' : 'rgba(124, 140, 255, 0.35)';
          ctx.fill();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.5 : 1;
        ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.4)';
        ctx.stroke();

        // Node Label
        if (zoom > 0.85 || isHovered || isSelected || activeNodes.length < 35) {
          ctx.font = `${isHovered || isSelected ? '600' : '400'} 10px -apple-system, sans-serif`;
          ctx.fillStyle = isHovered || isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.75)';
          ctx.textAlign = 'center';
          ctx.fillText(n.title.slice(0, 22), n.x, n.y + n.radius + 12);
        }
      });

      ctx.restore();
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => {
      running = false;
      cancelAnimationFrame(animId);
    };
  }, [nodes, edges, filteredNodes, filteredNodeIds, hoveredNode, selectedNode, zoom, pan]);

  // Canvas Mouse Coordinates to Graph Coordinates
  const getGraphCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left - canvas.width / 2 - pan.x;
      const cy = e.clientY - rect.top - canvas.height / 2 - pan.y;
      return { x: cx / zoom, y: cy / zoom };
    },
    [pan, zoom],
  );

  const findNodeAt = useCallback(
    (pos: { x: number; y: number }): GraphNode | null => {
      for (let i = filteredNodes.length - 1; i >= 0; i--) {
        const n = filteredNodes[i];
        const dx = n.x - pos.x;
        const dy = n.y - pos.y;
        if (dx * dx + dy * dy <= (n.radius + 4) * (n.radius + 4)) {
          return n;
        }
      }
      return null;
    },
    [filteredNodes],
  );

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getGraphCoords(e);
    const hit = findNodeAt(pos);
    if (hit) {
      dragNodeRef.current = hit;
    } else {
      isPanningRef.current = true;
      panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getGraphCoords(e);
    if (dragNodeRef.current) {
      dragNodeRef.current.x = pos.x;
      dragNodeRef.current.y = pos.y;
      dragNodeRef.current.vx = 0;
      dragNodeRef.current.vy = 0;
    } else if (isPanningRef.current) {
      setPan({ x: e.clientX - panStartRef.current.x, y: e.clientY - panStartRef.current.y });
    } else {
      const hit = findNodeAt(pos);
      setHoveredNode(hit);
    }
  };

  const onMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragNodeRef.current && !isPanningRef.current) {
      const pos = getGraphCoords(e);
      const hit = findNodeAt(pos);
      setSelectedNode(hit);
    }
    dragNodeRef.current = null;
    isPanningRef.current = false;
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((z) => Math.min(3, Math.max(0.35, z * factor)));
  };

  // Top nearest neighbors for selected node
  const nearestNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    return nodes
      .filter((n) => n.id !== selectedNode.id)
      .map((n) => ({ node: n, sim: cosine(selectedNode.embedding, n.embedding) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 4);
  }, [selectedNode, nodes]);

  return (
    <div className="card kg-shell" style={{ marginTop: 14 }}>
      <div className="card-head kg-toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="row" style={{ gap: 6, alignItems: 'center' }}>
          <Icon name="db" size={15} className="ico" />
          <span className="card-title">Semantic Knowledge Graph</span>
          <span className="badge" data-tone="info">{filteredNodes.length} nodes</span>
        </div>

        <div className="row" style={{ gap: 5, flexWrap: 'wrap' }}>
          {['all', 'ml', 'systems', 'web', 'security', 'science', 'document'].map((cat) => (
            <button
              key={cat}
              type="button"
              className="chip"
              data-on={filter === cat}
              onClick={() => setFilter(cat)}
              style={{ fontSize: 11 }}
            >
              {cat === 'all' ? 'All Domains' : cat === 'document' ? 'Your Docs' : cat.toUpperCase()}
            </button>
          ))}
        </div>

        <span style={{ flex: 1 }} />

        <div className="row" style={{ gap: 6 }}>
          <input
            className="input"
            style={{ width: 140, height: 26, fontSize: 11.5 }}
            placeholder="Filter nodes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            title="Zoom In"
            onClick={() => setZoom((z) => Math.min(3, z * 1.2))}
          >
            +
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            title="Zoom Out"
            onClick={() => setZoom((z) => Math.max(0.35, z / 1.2))}
          >
            -
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            title="Reset View"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
          >
            <Icon name="refresh" size={12} />
          </button>
        </div>
      </div>

      <div style={{ position: 'relative', overflow: 'hidden', height: 460, background: 'rgba(5, 8, 18, 0.45)' }}>
        <canvas
          ref={canvasRef}
          width={900}
          height={460}
          style={{ width: '100%', height: '100%', display: 'block', cursor: dragNodeRef.current ? 'grabbing' : 'grab' }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onWheel={onWheel}
        />

        {/* Selected Node Inspector Drawer */}
        {selectedNode ? (
          <div
            className="card card-pad kg-inspector"
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: min(320, '90%'),
              maxHeight: 'calc(100% - 24px)',
              overflowY: 'auto',
              background: 'var(--surface-solid)',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 10,
              fontSize: 12,
            }}
          >
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="badge" style={{ background: selectedNode.color, color: '#000', fontWeight: 600 }}>
                {selectedNode.category.toUpperCase()}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ width: 20, height: 20 }}
                onClick={() => setSelectedNode(null)}
              >
                ✕
              </button>
            </div>
            <strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>{selectedNode.title}</strong>
            <p style={{ color: 'var(--text-dim)', fontSize: 11.5, lineHeight: 1.45, marginBottom: 10 }}>
              {selectedNode.excerpt}…
            </p>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10.5, color: 'var(--text-faint)', textTransform: 'uppercase', marginBottom: 4 }}>
                Semantic Neighbors
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {nearestNeighbors.map(({ node, sim }) => (
                  <div
                    key={node.id}
                    className="row"
                    style={{
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      padding: '2px 4px',
                      borderRadius: 4,
                      background: 'var(--surface-2)',
                    }}
                    onClick={() => setSelectedNode(node)}
                  >
                    <span style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {node.title}
                    </span>
                    <span className="mono" style={{ fontSize: 10, opacity: 0.75 }}>
                      {(sim * 100).toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-sm btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => {
                store.newConversation(`About ${selectedNode.title}`);
                queuePrompt(
                  `Summarise the core concepts of "${selectedNode.title}" based on our indexed knowledge base and explain its practical applications.`
                );
              }}
            >
              <Icon name="chat" size={12} /> Ask in chat
            </button>
          </div>
        ) : null}

        {/* Floating tooltip on hover */}
        {hoveredNode && !selectedNode ? (
          <div
            style={{
              position: 'absolute',
              bottom: 12,
              left: 12,
              padding: '6px 12px',
              borderRadius: 6,
              background: 'rgba(10, 14, 26, 0.85)',
              border: '1px solid var(--border)',
              color: '#fff',
              fontSize: 11.5,
              pointerEvents: 'none',
              zIndex: 5,
            }}
          >
            <strong>{hoveredNode.title}</strong> · <span style={{ color: hoveredNode.color }}>{hoveredNode.category}</span> ({hoveredNode.chunkCount} chunk{hoveredNode.chunkCount === 1 ? '' : 's'})
          </div>
        ) : null}
      </div>
    </div>
  );
}

function min(val: number, fallback: string): string {
  return `min(${val}px, ${fallback})`;
}
