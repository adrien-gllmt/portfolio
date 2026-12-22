import type { LanguageCode } from '@portfolio/shared/languages'

import { block, doc, h2, p, ul } from '../firstContent/lexical'

type L<T = string> = Record<LanguageCode, T>
const t = (fr: string, en: string): L => ({ fr, en })

const LOREM = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Curabitur ac est sodales, dignissim felis vitae, rutrum orci. Sed et tortor neque. Nulla in luctus quam. Aliquam ut ultrices turpis. Integer a pulvinar turpis. Proin auctor tristique nibh, vel eleifend leo.',
  'Duis eu ex vitae nunc tincidunt ultrices. Sed quis orci urna. Donec arcu ligula, dictum a condimentum sagittis, venenatis ut dui. Curabitur at neque vel quam scelerisque placerat eget sit amet mauris.',
  'Proin finibus dictum malesuada. Nam ex mauris, feugiat vitae ex in, vestibulum luctus dui. Sed egestas, velit et tempus fermentum, ligula lectus interdum sapien, in consequat turpis tellus non felis.',
  'Integer pharetra ante eu nisi fermentum interdum. Suspendisse molestie ultricies luctus. Vivamus vitae nisi id turpis lobortis hendrerit. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas.',
  'Aenean accumsan porttitor aliquam. Nullam ac cursus nulla. Mauris vitae bibendum sem. Duis iaculis nisi in faucibus euismod. Quisque nec elit vel arcu molestie interdum et fermentum tellus.',
  'Curabitur vestibulum, mauris id sodales aliquam, ligula metus porttitor ex, eget interdum ipsum nibh eget neque. Pellentesque id mollis tortor.',
  'Duis vehicula sapien vel semper venenatis. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae. Donec auctor ac nisi eget finibus.',
]
const STORY = {
  why: t('[Pourquoi je l’ai fait]', '[Why I made it]'),
  how: t('[Comment ça marche]', '[How it works]'),
  build: t('[Comment je l’ai construit]', '[How I built it]'),
  learned: t('[Ce que j’ai appris]', '[What I learned]'),
  note: t('[Un détail à souligner]', '[A detail worth pointing out]'),
  excerpt: t('// [Un extrait du code]', '// [An excerpt from the code]'),
}

export const sampleStory = (l: LanguageCode) =>
  doc(
    h2(STORY.why[l]),
    p(LOREM[0]),
    p(LOREM[1]),
    block('note', { lead: 'Note.', text: STORY.note[l] }),
    h2(STORY.how[l]),
    p(LOREM[2]),
    p(LOREM[3]),
    h2(STORY.build[l]),
    p(LOREM[4]),
    block('code', { file: '[file.go]', language: 'go', code: `${STORY.excerpt[l]}\nfunc main() {\n    // [code]\n}` }),
    p(LOREM[5]),
    h2(STORY.learned[l]),
    p(LOREM[6]),
    ul([
      'Nullam consequat tellus sed est interdum, ut placerat diam aliquet.',
      'Cras eleifend egestas mauris, eu interdum neque.',
      'Morbi dignissim porttitor interdum, praesent auctor interdum nisi.',
    ]),
  )

type SampleProject = { slug: string; title: L; technologies: string[]; ongoing?: boolean }
const PLACEHOLDER_NAME = t('[Nom du projet]', '[Project name]')
const sample = (n: number, technologies: string[], ongoing = false): SampleProject => ({
  slug: `project-${n}`,
  title: PLACEHOLDER_NAME,
  technologies,
  ongoing,
})

export const projects: SampleProject[] = [
  {
    slug: 'heliotropic-tower',
    title: t('Heliotropic Tower', 'Heliotropic Tower'),
    technologies: ['jsts', 'react', 'go'],
  },
  sample(2, ['php', 'symfony'], true),
  sample(3, ['csharp', 'dotnet']),
  sample(4, ['python', 'flask']),
  sample(5, ['jsts', 'vue']),
  sample(6, ['jsts', 'python', 'react']),
  sample(7, ['go']),
  sample(8, ['jsts', 'react']),
  sample(9, ['csharp']),
  sample(10, ['php', 'jsts', 'vue']),
  sample(11, ['python']),
  sample(12, ['jsts', 'go', 'react']),
  sample(13, ['csharp', 'dotnet', 'jsts']),
  sample(14, ['php', 'symfony']),
  sample(15, ['python', 'flask', 'jsts', 'vue']),
  sample(16, ['jsts']),
]
export const projectSummary = t(
  '[Une ligne sur ce que c’est et à qui il s’adresse]',
  '[One line on what it is and who it is for]',
)

export const posts: {
  date: string
  read: number
  title: string
  excerpt: string
  topics: string[]
  language: LanguageCode
}[] = [
  {
    date: '2026-11-04',
    read: 7,
    title: 'Focus rings that survive a redesign',
    excerpt:
      'Keeping keyboard focus visible when a design system changes its colours, its radii and half its components.',
    topics: ['access', 'front'],
    language: 'en',
  },
  {
    date: '2026-09-18',
    read: 9,
    title: 'Container queries, one year in',
    excerpt: 'Where they replaced media queries for good, where they didn’t, and the bug that cost me a day.',
    topics: ['front'],
    language: 'en',
  },
  {
    date: '2026-06-02',
    read: 6,
    title: 'Un thème clair et un thème sombre qui se répondent',
    excerpt: 'Deux palettes construites à partir des mêmes rôles, pour que chaque couleur ait son double.',
    topics: ['design'],
    language: 'fr',
  },
  {
    date: '2025-12-10',
    read: 11,
    title: 'The jobs that ran twice',
    excerpt:
      'Making background jobs safe to retry. The three patterns I now reach for first, and the one I stopped using.',
    topics: ['back', 'tools'],
    language: 'en',
  },
  {
    date: '2025-07-21',
    read: 5,
    title: 'A week with a screen reader',
    excerpt: 'Five days of doing everything with NVDA, and the fixes it pushed into my own sites.',
    topics: ['access'],
    language: 'en',
  },
  {
    date: '2025-03-03',
    read: 4,
    title: 'Fifty lines to sort a thousand photos',
    excerpt: 'A small Node script that reads the date inside each file and puts a messy folder in order.',
    topics: ['tools'],
    language: 'en',
  },
  {
    date: '2024-10-15',
    read: 8,
    title: 'Ce que les audits automatiques ne voient pas',
    excerpt: 'Un score de 100, et pourtant un formulaire impossible à remplir au clavier.',
    topics: ['front', 'access'],
    language: 'fr',
  },
  {
    date: '2024-05-28',
    read: 10,
    title: 'Moving emails out of the request',
    excerpt: 'How we stopped sending emails during web requests, without losing a single one on the way.',
    topics: ['back'],
    language: 'en',
  },
  {
    date: '2024-02-12',
    read: 6,
    title: 'OKLCH for readable colours',
    excerpt: 'Why I build palettes in OKLCH now, and how it keeps contrast predictable from one shade to the next.',
    topics: ['design', 'front'],
    language: 'en',
  },
  {
    date: '2023-11-30',
    read: 5,
    title: 'My terminal, ten years later',
    excerpt: 'The few tools that stayed, the many that left, and the aliases I type a hundred times a day.',
    topics: ['tools'],
    language: 'en',
  },
  {
    date: '2023-08-07',
    read: 7,
    title: 'Des migrations sans trembler',
    excerpt: 'Quelques règles pour modifier une base de données en production sans couper le service.',
    topics: ['back'],
    language: 'fr',
  },
  {
    date: '2023-04-19',
    read: 6,
    title: 'What reduced motion should reduce, and what it should leave alone',
    excerpt: 'Turning every animation off is rarely the answer. What people who ask for less motion actually need.',
    topics: ['access', 'design'],
    language: 'en',
  },
  {
    date: '2022-12-05',
    read: 5,
    title: 'Forms that forgive typos',
    excerpt: 'Small changes to inputs and error messages that make a checkout easier to finish.',
    topics: ['front'],
    language: 'en',
  },
  {
    date: '2022-09-26',
    read: 8,
    title: 'Caching without lying to users',
    excerpt: 'What to cache, for how long, and how to tell people they’re looking at old data.',
    topics: ['back', 'tools'],
    language: 'en',
  },
]
