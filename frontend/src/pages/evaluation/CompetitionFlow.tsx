import { useEffect, useRef } from 'react';
import { Background, Controls, Handle, Position, ReactFlow, useNodesState, type Edge, type Node, type NodeProps, type ReactFlowInstance } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { roundStatusLabels, type CompetitionRound } from '../../types/competition.js';

type RoundFlowNode = Node<{ round: CompetitionRound; number: number }, 'round'>;

function RoundNode({ data, selected }: NodeProps<RoundFlowNode>) {
  return <div className={`round-flow-node${selected ? ' is-selected' : ''}`}>
    <Handle type="target" position={Position.Left} isConnectable={false} />
    <span className="civic-kicker">Round {data.number} · {roundStatusLabels[data.round.status]}</span>
    <strong>{data.round.title}</strong>
    <span>{data.round.requiredArtifacts.length} required artifacts · {data.round.requiredJudges} human reviews</span>
    <Handle type="source" position={Position.Right} isConnectable={false} />
  </div>;
}

const nodeTypes = { round: RoundNode };

export function CompetitionFlow({ rounds, selected, locked, onSelect, onReorder }: {
  rounds: CompetitionRound[]; selected?: string; locked?: boolean;
  onSelect: (id: string) => void; onReorder: (ids: string[]) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const viewport = useRef<ReactFlowInstance<RoundFlowNode> | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<RoundFlowNode>([]);
  useEffect(() => {
    setNodes(rounds.map((round, index) => ({
      id: round.id, type: 'round', position: { x: 278 * index, y: 0 },
      data: { round, number: index + 1 }, selected: selected === round.id, draggable: !locked,
    })));
  }, [rounds, selected, locked]);
  useEffect(() => {
    if (!container.current) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => void viewport.current?.fitView({ maxZoom: 1, padding: 0.18 }));
    });
    observer.observe(container.current);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [rounds.length]);
  const edges: Edge[] = rounds.slice(1).map((round, index) => ({
    id: `${rounds[index].id}-${round.id}`, source: rounds[index].id, target: round.id, type: 'straight',
  }));
  return <div ref={container} className="round-flow" aria-label="Competition workflow">
    <ReactFlow<RoundFlowNode> nodes={nodes} edges={edges} nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onNodeClick={(_event, node) => onSelect(node.id)}
      onNodeDragStop={(_event, node) => {
        const order = nodes.map((entry) => entry.id === node.id ? node : entry).sort((a, b) => a.position.x - b.position.x);
        onReorder(order.map((entry) => entry.id));
      }}
      minZoom={0.12} maxZoom={1.6} fitView fitViewOptions={{ maxZoom: 1, padding: 0.2 }}
      nodesConnectable={false} deleteKeyCode={null} onInit={(instance) => { viewport.current = instance; }}
    >
      <Background gap={20} size={1} />
      <Controls showInteractive={false} />
    </ReactFlow>
  </div>;
}
