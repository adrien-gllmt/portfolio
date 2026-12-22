import {
  BlocksFeature,
  FixedToolbarFeature,
  HeadingFeature,
  IndentFeature,
  LinkFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { Code } from '../blocks/Code'
import { Figure } from '../blocks/Figure'
import { Note } from '../blocks/Note'

const UNRENDERED = ['align', 'checklist', 'upload', 'relationship']

const links = () =>
  LinkFeature({
    enabledCollections: ['projects', 'posts'],
    fields: ({ defaultFields }) => defaultFields.filter((f) => !('name' in f) || f.name !== 'newTab'),
  })
const nesting = () => IndentFeature({ disabledNodes: ['paragraph', 'heading', 'quote'], disableTabNode: true })
const without = (keys: string[]) => (f: { key: string }) => ![...UNRENDERED, 'link', 'indent', ...keys].includes(f.key)

export const writeUpEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter(without(['heading'])),
    links(),
    nesting(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
    BlocksFeature({ blocks: [Figure, Code, Note] }),
    FixedToolbarFeature(),
  ],
})

export const proseEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter(without(['heading', 'blockquote', 'horizontalRule'])),
    links(),
    nesting(),
  ],
})
