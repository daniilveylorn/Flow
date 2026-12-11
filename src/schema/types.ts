// Flow content schema v1. Documented in docs/SCHEMA.md. No React or canvas-engine types here.

export const PROJECT_SCHEMA = 'flow.project/1'
export const BOARD_SCHEMA = 'flow.board/1'

export type Id = string

export interface NodeRef {
  board: Id
  node: Id
}

export interface BoardMeta {
  id: Id
  name: string
  /** Set for breakdown boards. Boards without a parent are tabs, in array order. */
  parent?: NodeRef
}

export interface Project {
  schema: typeof PROJECT_SCHEMA
  id: Id
  name: string
  boards: BoardMeta[]
}

export interface ProjectSummary {
  id: Id
  name: string
}

export interface Viewport {
  x: number
  y: number
  zoom: number
}

export interface Board {
  schema: typeof BOARD_SCHEMA
  id: Id
  viewport?: Viewport
  nodes: FlowNode[]
  edges: FlowEdge[]
}

export type LinkKind = 'url' | 'live' | 'obsidian' | 'spec' | 'node' | 'board'

export interface Link {
  kind: LinkKind
  label: string
  /** External links: http(s) or obsidian URLs. */
  href?: string
  /** Internal node link. */
  ref?: NodeRef
  /** Internal board link. */
  board?: Id
}

export interface ImageAsset {
  /** File name in the project's assets folder. */
  asset: string
  /** Intrinsic pixel size, used to keep the aspect ratio before load. */
  w: number
  h: number
}

export interface ImageRef extends ImageAsset {
  alt?: string
  /** Smaller canvas preview: the top of the image, downscaled, same width ratio. */
  thumb?: ImageAsset
}

interface NodeBase {
  id: Id
  /** Position. Relative to the group when `group` is set. */
  x: number
  y: number
  w?: number
  group?: Id
  links?: Link[]
}

export interface ScreenNode extends NodeBase {
  type: 'screen'
  title: string
  /** Short secondary line, such as a route. */
  meta?: string
  details?: string
  image?: ImageRef
  variants?: { label: string; image: ImageRef }[]
}

export type CardKind = 'feature' | 'concept' | 'decision' | 'task' | 'friction' | 'outcome' | 'pillar'
export type Status = 'open' | 'active' | 'done'

export interface CardNode extends NodeBase {
  type: 'card'
  kind: CardKind
  title: string
  details?: string
  status?: Status
  progress?: [done: number, total: number]
  /** Child board that breaks this card down. */
  breakdown?: Id
}

export interface TextNode extends NodeBase {
  type: 'text'
  text: string
  size?: 's' | 'm' | 'l'
}

export interface NoteNode extends NodeBase {
  type: 'note'
  text: string
}

export interface GroupNode extends NodeBase {
  type: 'group'
  title: string
  w: number
  h: number
}

/** Live copy of a node on another board. Edits change the original. */
export interface RefNode extends NodeBase {
  type: 'ref'
  ref: NodeRef
}

export type FlowNode = ScreenNode | CardNode | TextNode | NoteNode | GroupNode | RefNode
export type NodeType = FlowNode['type']

export type EdgeKind = 'flow' | 'depends' | 'relates' | 'failure'
export type Side = 't' | 'r' | 'b' | 'l'

export interface FlowEdge {
  id: Id
  from: Id
  to: Id
  kind: EdgeKind
  label?: string
  /** Defaults: from 'r', to 'l'. */
  fromSide?: Side
  toSide?: Side
}
