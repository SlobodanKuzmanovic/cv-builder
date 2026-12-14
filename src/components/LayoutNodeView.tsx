import type { LayoutNode } from '../types'
import { BlockView } from './BlockView'
import { SplitView } from './SplitView'

export function LayoutNodeView({ node }: { node: LayoutNode }) {
  return node.kind === 'leaf' ? <BlockView node={node} /> : <SplitView node={node} />
}
