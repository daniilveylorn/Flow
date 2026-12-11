import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Background, BackgroundVariant, Handle, Position, MiniMap, ReactFlow, ReactFlowProvider, useReactFlow, useViewport, type Node, type NodeProps, type Edge } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './styles.css'
import { BeforeAfter } from './dev/BeforeAfter.tsx'
import type { Board, FlowNode, Project, ProjectSummary, Side } from './schema/types.ts'

type CanvasData = { item: FlowNode; projectId: string; resolved?: FlowNode; onBoard: (id: string) => void; [key: string]: unknown }
type CanvasNode = Node<CanvasData, 'content'>
const sidePosition = { t: Position.Top, r: Position.Right, b: Position.Bottom, l: Position.Left }
const assetUrl = (project: string, asset: string) => `/api/projects/${encodeURIComponent(project)}/assets/${encodeURIComponent(asset)}`

function ContentNode({ data }: NodeProps<CanvasNode>) {
  const original = data.item
  const item = original.type === 'ref' ? data.resolved : original
  if (!item) return <div className="node-card missing">Referenced node unavailable</div>
  const links = 'links' in item ? item.links : undefined
  const image = item.type === 'screen' ? item.image : undefined
  return <>
    {(['t', 'r', 'b', 'l'] as Side[]).map(side => <span key={side}><Handle type="source" id={`s-${side}`} position={sidePosition[side]} /><Handle type="target" id={`t-${side}`} position={sidePosition[side]} /></span>)}
    {item.type === 'group' ? <div className="group-node" style={{ width: item.w, height: item.h }}><span>{item.title}</span></div> : item.type === 'text' ? <div className={`text-node text-${item.size ?? 'm'}`}>{item.text}</div> : <>{item.type === 'screen' && <div className="node-label"><span>{item.title}</span></div>}{item.type === 'card' && <div className="card-label"><span>{item.kind}</span>{item.status && <span className={`status status-${item.status}`}>{item.status}</span>}</div>}<div className={`node-card node-${item.type}`}>
      {image && <img className="screen-image" src={assetUrl(data.projectId, image.thumb?.asset ?? image.asset)} alt={image.alt ?? ''} />}
      <div className="node-body">
        {(item.type === 'screen' || item.type === 'card') && <>{item.type === 'card' && <div className="node-title">{item.title}</div>}{item.type === 'screen' && item.meta && <div className="node-meta">{item.meta}</div>}{item.details && <p>{item.details}</p>}{item.type === 'card' && item.progress && <div className="progress">{item.progress[0]} / {item.progress[1]} complete</div>}</>}
        {item.type === 'note' && <p>{item.text}</p>}
        {original.type === 'ref' && <button className="node-link" onClick={() => data.onBoard(original.ref.board)}>↗ View original</button>}
        {links && links.length > 0 && <div className="node-links">{links.map((link, index) => link.href ? <a key={index} href={link.href} target="_blank" rel="noreferrer" className="nodrag">{link.label} ↗</a> : <button key={index} className="node-link nodrag" onClick={() => data.onBoard(link.board ?? link.ref?.board ?? '')}>{link.label} ↗</button>)}</div>}
      </div>
    </div></>}
  </>
}
const nodeTypes = { content: ContentNode }
async function getJson<T>(url: string): Promise<T> { const res = await fetch(url); if (!res.ok) throw new Error(`Could not load content (${res.status})`); return res.json() as Promise<T> }

function CanvasControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const { zoom } = useViewport()
  return <div className="canvas-controls"><button title="Zoom out" aria-label="Zoom out" onClick={() => void zoomOut()}>−</button><span>{Math.round(zoom * 100)}%</span><button title="Zoom in" aria-label="Zoom in" onClick={() => void zoomIn()}>+</button><i /><button title="Fit board" aria-label="Fit board" onClick={() => void fitView({ padding: .18, duration: 300 })}>⌗</button></div>
}
function App() {
  const [project, setProject] = useState<Project | null>(null)
  const [boards, setBoards] = useState<Record<string, Board>>({})
  const [active, setActive] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { let cancelled = false; (async () => { try {
    const projects = await getJson<ProjectSummary[]>('/api/projects')
    if (!projects.length) { if (!cancelled) setError('No projects found. Add a project to your content directory to get started.'); return }
    const selected = projects.find(p => p.id === 'nameco') ?? projects[0]
    const p = await getJson<Project>(`/api/projects/${encodeURIComponent(selected.id)}`)
    const loaded = await Promise.all(p.boards.map(async b => [b.id, await getJson<Board>(`/api/projects/${encodeURIComponent(p.id)}/boards/${encodeURIComponent(b.id)}`)] as const))
    if (!cancelled) { setProject(p); setBoards(Object.fromEntries(loaded)); setActive(p.boards.find(b => !b.parent)?.id ?? p.boards[0]?.id ?? '') }
  } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load project') } })(); return () => { cancelled = true } }, [])
  const board = boards[active]
  const nodes = useMemo<CanvasNode[]>(() => (board?.nodes ?? []).map(item => ({
    id: item.id, type: 'content', position: { x: item.x, y: item.y }, parentId: item.group, selectable: item.type !== 'group', draggable: false,
    style: { width: item.w ?? (item.type === 'text' ? 500 : 280), ...(item.type === 'group' ? { zIndex: -1 } : {}) },
    data: { item, projectId: project?.id ?? '', resolved: item.type === 'ref' ? boards[item.ref.board]?.nodes.find(n => n.id === item.ref.node) : undefined, onBoard: setActive },
  })), [board, boards, project])
  const edges = useMemo<Edge[]>(() => (board?.edges ?? []).map(e => ({ id: e.id, source: e.from, target: e.to, sourceHandle: `s-${e.fromSide ?? 'r'}`, targetHandle: `t-${e.toSide ?? 'l'}`, label: e.label, type: 'smoothstep', className: `edge-${e.kind}` })), [board])
  const boardKeys = ['user-flow', 'design-pillars', 'development']
  const boardIndex = Math.max(0, (project?.boards.filter(b => !b.parent) ?? []).findIndex(b => b.id === active))
  return <div className="app-shell">{import.meta.env.DEV && <BeforeAfter board={boardKeys[boardIndex] ?? boardKeys[0]} />}<div className="title-block"><div className="brand-mark" aria-label="Flow">✳</div><span className="project-name">{project?.name ?? 'Flow'}</span></div><nav className="tabs" aria-label="Canvas tabs">{project?.boards.filter(b => !b.parent).map(b => <button key={b.id} className={active === b.id ? 'tab active' : 'tab'} aria-current={active === b.id ? 'page' : undefined} onClick={() => setActive(b.id)}>{b.name}</button>)}</nav><span className="review-badge"><span /> Design preview</span>
    <div className="workspace">
      {error ? <div className="empty-state"><h2>Unable to open workspace</h2><p>{error}</p></div> : !board ? <div className="empty-state">Loading workspace…</div> : <div className="canvas"><ReactFlowProvider key={active}><ReactFlow<CanvasNode, Edge> nodes={nodes} edges={edges} nodeTypes={nodeTypes} defaultViewport={board.viewport ?? { x: 100, y: 170, zoom: .8 }} minZoom={.12} maxZoom={2} nodesDraggable={false} nodesConnectable={false} elementsSelectable panOnDrag zoomOnDoubleClick={false} proOptions={{ hideAttribution: true }}><Background variant={BackgroundVariant.Dots} gap={24} size={1.2} color="#242528" /><CanvasControls /><MiniMap pannable zoomable ariaLabel="Minimap" nodeColor="#2f3032" maskColor="rgba(21,22,23,.7)" /></ReactFlow></ReactFlowProvider><div className="canvas-hint">Scroll to zoom <span>·</span> Drag to pan</div></div>}
    </div></div>
}

const compare = import.meta.env.DEV && new URLSearchParams(location.search).has('compare')
if (compare) void import('./dev/Compare.tsx').then(m => createRoot(document.getElementById('root')!).render(<m.Compare app={<App />} />))
else createRoot(document.getElementById('root')!).render(<App />)

