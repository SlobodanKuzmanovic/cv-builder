import type { LayoutNode, SplitDirection } from '../types'
import { createId, createLeaf } from './tree'

const split = (direction: SplitDirection, ratio: number, a: LayoutNode, b: LayoutNode): LayoutNode => ({
  kind: 'split',
  id: createId(),
  direction,
  ratio,
  children: [a, b],
})

const SIDEBAR = { background: '#1e293b', color: '#e2e8f0', padding: 7 }

export function createSidebarTemplate(): LayoutNode {
  return split(
    'row',
    0.34,
    split(
      'column',
      0.22,
      createLeaf(
        { ...SIDEBAR, background: '#0f172a', color: '#ffffff', verticalAlign: 'end' },
        '<h1>Your Name</h1><p><span style="color: #93c5fd">Job Title</span></p>',
      ),
      createLeaf(
        SIDEBAR,
        `<h3>Contact</h3><p>name@email.com<br>+00 000 000 000<br>City, Country</p>
         <h3>Skills</h3><ul><li><p>Skill one</p></li><li><p>Skill two</p></li><li><p>Skill three</p></li></ul>
         <h3>Languages</h3><p>English — fluent<br>Serbian — native</p>`,
      ),
    ),
    split(
      'column',
      0.17,
      createLeaf(
        { verticalAlign: 'center', padding: 8 },
        '<h2>Profile</h2><p>Two or three sentences about who you are, what you do best and what you are looking for next.</p>',
      ),
      split(
        'column',
        0.66,
        createLeaf(
          { padding: 8 },
          `<h2>Experience</h2>
           <h3>Role — Company</h3><p><em>2022 – present</em></p><ul><li><p>What you achieved, with numbers if possible.</p></li><li><p>Another highlight.</p></li></ul>
           <h3>Role — Company</h3><p><em>2019 – 2022</em></p><ul><li><p>What you achieved.</p></li></ul>`,
        ),
        createLeaf(
          { background: '#f1f5f9', padding: 8 },
          '<h2>Education</h2><h3>Degree — University</h3><p><em>2015 – 2019</em></p>',
        ),
      ),
    ),
  )
}

export function createBlankTemplate(): LayoutNode {
  return createLeaf({ padding: 12 }, '')
}
