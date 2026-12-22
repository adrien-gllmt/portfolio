import type { LanguageCode } from '@portfolio/shared/languages'

import { block, doc, h2, p, ul } from './lexical'

type L<T = string> = Record<LanguageCode, T>
const t = (fr: string, en: string): L => ({ fr, en })

export const technologies: { name: string; slug: string; kind: 'language' | 'framework' | 'tool' | 'design' }[] = [
  { name: 'JS/TS', slug: 'jsts', kind: 'language' },
  { name: 'PHP', slug: 'php', kind: 'language' },
  { name: 'C#', slug: 'csharp', kind: 'language' },
  { name: 'Python', slug: 'python', kind: 'language' },
  { name: 'Go', slug: 'go', kind: 'language' },
  { name: 'HTML & CSS', slug: 'html-css', kind: 'language' },
  { name: 'Kotlin', slug: 'kotlin', kind: 'language' },
  { name: 'VB.NET', slug: 'vbnet', kind: 'language' },
  { name: 'React', slug: 'react', kind: 'framework' },
  { name: 'Vue', slug: 'vue', kind: 'framework' },
  { name: '.NET', slug: 'dotnet', kind: 'framework' },
  { name: 'Flask', slug: 'flask', kind: 'framework' },
  { name: 'Symfony', slug: 'symfony', kind: 'framework' },
  { name: 'Adonis', slug: 'adonis', kind: 'framework' },
  { name: 'Spring Boot', slug: 'spring-boot', kind: 'framework' },
  { name: 'Next.js', slug: 'nextjs', kind: 'framework' },
  { name: 'Claude', slug: 'claude', kind: 'tool' },
  { name: 'Git', slug: 'git', kind: 'tool' },
  { name: 'Docker', slug: 'docker', kind: 'tool' },
  { name: 'MySQL', slug: 'mysql', kind: 'tool' },
  { name: 'SQL Server', slug: 'sql-server', kind: 'tool' },
  { name: 'GitLab', slug: 'gitlab', kind: 'tool' },
  { name: 'Kubernetes', slug: 'kubernetes', kind: 'tool' },
  { name: 'Debian', slug: 'debian', kind: 'tool' },
  { name: 'Figma', slug: 'figma', kind: 'design' },
  { name: 'Claude Design', slug: 'claude-design', kind: 'design' },
  { name: 'Photoshop', slug: 'photoshop', kind: 'design' },
  { name: 'Illustrator', slug: 'illustrator', kind: 'design' },
  { name: 'Premiere Pro', slug: 'premiere-pro', kind: 'design' },
  { name: 'Blender', slug: 'blender', kind: 'design' },
]

export const topics: { slug: string; name: L }[] = [
  { slug: 'access', name: t('Accessibilité', 'Accessibility') },
  { slug: 'front', name: t('Front-end', 'Front-end') },
  { slug: 'back', name: t('Back-end', 'Back-end') },
  { slug: 'design', name: t('Design', 'Design') },
  { slug: 'tools', name: t('Outils', 'Tools') },
]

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

export const experience: {
  start: string
  end?: string
  title: L
  place: L
  text: L
  items: { text: L; technologies: string[] }[]
}[] = [
  {
    start: '2025-02-01',
    title: t('Développeur', 'Developer'),
    place: t('SPEDIDAM, Paris 7 (75)', 'SPEDIDAM, Paris 7 (75)'),
    text: t(
      'Au sein d’un service de six personnes, je m’occupe du maintien des outils legacy ainsi que du développement de notre nouvelle plateforme.',
      'In a six-person department, I look after our legacy tools and develop our new platform.',
    ),
    items: [
      {
        text: t('Intégration de maquettes', 'Implementing mock-ups'),
        technologies: ['jsts', 'nextjs', 'claude-design'],
      },
      {
        text: t('Développement d’applications', 'Developing applications'),
        technologies: ['kotlin', 'spring-boot', 'csharp'],
      },
      { text: t('Maintenance d’outils', 'Maintaining tools'), technologies: ['vbnet', 'csharp', 'sql-server'] },
      { text: t('CI/CD', 'CI/CD'), technologies: ['gitlab', 'kubernetes', 'docker'] },
    ],
  },
  {
    start: '2022-10-01',
    end: '2024-08-01',
    title: t('Développeur web en alternance', 'Web developer, work-study'),
    place: t('Atol les opticiens, Antony (92)', 'Atol les opticiens, Antony (92)'),
    text: t(
      'Développeur dans une équipe de cinq personnes, j’ai eu l’occasion de travailler sur des projets de tous types et technologies.',
      'As a developer in a five-person team, I had the chance to work on projects of all kinds and technologies.',
    ),
    items: [
      {
        text: t(
          'Conception, prototypage et intégration de maquettes',
          'Designing, prototyping and implementing mock-ups',
        ),
        technologies: ['jsts', 'react', 'dotnet', 'figma'],
      },
      {
        text: t('Développement et déploiement d’API', 'Developing and deploying APIs'),
        technologies: ['python', 'jsts', 'adonis'],
      },
      {
        text: t('Ajout et maintenance de fonctionnalités', 'Adding and maintaining features'),
        technologies: ['dotnet', 'jsts'],
      },
      { text: t('Dockerisation d’applications', 'Dockerizing applications'), technologies: ['python', 'jsts'] },
    ],
  },
  {
    start: '2021-09-01',
    end: '2024-08-01',
    title: t('BUT MMI, Métiers du multimédia et de l’internet', 'BUT MMI, Multimedia and Internet Careers'),
    place: t('IUT de Troyes, Troyes (10)', 'IUT de Troyes, Troyes (10)'),
    text: t('Parcours développement web et dispositifs interactifs.', 'Web development and interactive systems track.'),
    items: [
      t('Développement web et mobile', 'Web and mobile development'),
      t('Jeux VR/AR sous Unity', 'VR/AR games in Unity'),
      t('Administration système et déploiement', 'System administration and deployment'),
      t('Gestion de projet et marketing', 'Project management and marketing'),
      t('Design UX/UI', 'UX/UI design'),
      t('Communication', 'Communication'),
    ].map((text) => ({ text, technologies: [] })),
  },
]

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

export const site = {
  author: 'Adrien Guillemot',
  titleSuffix: 'Adrien GUILLEMOT',
  title: t('Accueil | Adrien GUILLEMOT', 'Home | Adrien GUILLEMOT'),
  description: t(
    'Portfolio d’Adrien Guillemot, développeur web et logiciel attaché à l’accessibilité.',
    'Portfolio of Adrien Guillemot, web and software developer who cares about accessibility.',
  ),
}

export const home = {
  hero: {
    tagline: t('Développeur web & logiciel', 'Web & software developer'),
    intro: t(
      'J’ai à cœur un travail efficace, bien fait et accessible : le web doit être utilisable par tout le monde.',
      'I care about efficient, well-made work, and about accessibility: the web should be usable by everyone.',
    ),
    cvLabel: t('Mon CV', 'My CV'),
    contactLabel: t('Me contacter', 'Contact me'),
  },
  headings: {
    projects: t('Projets', 'Projects'),
    about: t('À propos', 'About'),
    experience: t('Expérience', 'Experience'),
    skills: t('Compétences', 'Skills'),
    blog: t('Blog', 'Blog'),
    contact: t('Contact', 'Contact'),
  },
  about: {
    text: {
      fr: doc(
        p(
          'Développeur polyvalent diplômé d’un BUT MMI, j’ai bénéficié d’une formation mêlant développement, design, communication et marketing. C’est au cours de mes études que je me découvre une volonté de livrer des interfaces soignées et accessibles.',
        ),
        p(
          'Ma première expérience professionnelle m’a appris à faire des compromis entre exigence et délai, ce qui a largement contribué à former ma vision du métier.',
        ),
        p(
          'Je suis désormais à un poste qui me permet de continuer à apprendre et surtout de m’épanouir au sein d’une équipe très humaine. Plus encore, je fais ce qui me motive : un travail qui a du sens et des conséquences. C’est peut-être pour moi l’un des critères essentiels pour être heureux.',
        ),
        p(
          'Aujourd’hui les pratiques ont évolué et je m’aide quotidiennement de Claude. Cela permet notamment de renforcer les quelques lacunes que je peux avoir afin de fournir un travail au plus proche de mes attentes.',
        ),
        p('Si le métier a changé depuis que j’ai commencé, ma vision, elle, est la même.'),
        p('La productivité ne se fait pas au détriment de la qualité.'),
      ),
      en: doc(
        p(
          'A versatile developer with a BUT MMI degree, I trained in a mix of development, design, communication and marketing. It was during my studies that I found my drive to deliver careful, accessible interfaces.',
        ),
        p(
          'My first job taught me to balance high standards against deadlines, which did much to shape how I see the work.',
        ),
        p(
          'I’m now in a role that lets me keep learning and, above all, thrive in a very human team. More than that, I do what drives me: work that has meaning and consequences. To me, that may be one of the keys to being happy.',
        ),
        p(
          'Practices have changed since, and I now use Claude every day. Among other things, it helps me make up for the few gaps I may have, so my work comes as close as possible to what I expect of it.',
        ),
        p('The job may have changed since I started, but my view of it hasn’t.'),
        p('Productivity doesn’t come at the expense of quality.'),
      ),
    },
  },
  skills: [
    {
      name: t('Langages', 'Languages'),
      shape: 'circle' as const,
      technologies: ['html-css', 'jsts', 'python', 'php', 'go', 'csharp', 'kotlin'],
    },
    {
      name: t('Frameworks', 'Frameworks'),
      shape: 'square' as const,
      technologies: ['react', 'vue', 'symfony', 'spring-boot', 'claude'],
    },
    { name: t('Outils', 'Tools'), shape: 'triangle' as const, technologies: ['git', 'docker', 'mysql', 'debian'] },
    {
      name: t('Design', 'Design'),
      shape: 'diamond' as const,
      technologies: ['figma', 'photoshop', 'illustrator', 'premiere-pro', 'blender'],
    },
  ],
  contact: {
    question: t(
      'Un projet en tête ? Une offre d’emploi ? Ou simplement une question ?',
      'A project in mind? A job offer? Or just a question?',
    ),
    sub: t(
      'Contactez-moi, je vous réponds au plus vite.',
      'Tell me about it, and I’ll get back to you as soon as possible.',
    ),
    nameLabel: t('Nom', 'Name'),
    emailLabel: t('E-mail', 'Email'),
    emailHint: t('Utilisé uniquement pour vous répondre.', 'Only used to reply to you.'),
    subjectLabel: t('Objet', 'Subject'),
    messageLabel: t('Message', 'Message'),
    submitLabel: t('Envoyer le message', 'Send message'),
    sent: t(
      'Message envoyé, merci ! Je reviens vers vous très vite.',
      'Message sent, thank you! I’ll get back to you soon.',
    ),
    failed: t('Une erreur est survenue. Réessayez dans un instant.', 'An error occurred. Try again in a moment.'),
  },
}

export const pages = {
  projects: {
    title: t('Projets', 'Projects'),
    lead: t(
      'Chaque projet est documenté autant que possible, afin de retranscrire ma pensée et garder une trace de mes choix.',
      'Each project is documented as fully as possible, to convey my thinking and keep a record of my choices.',
    ),
  },
  blog: {
    title: t('Blog', 'Blog'),
    lead: t(
      'Ce que j’apprends, ou tout simplement ce que je souhaite partager.',
      'What I learn, or simply what I want to share.',
    ),
  },
  project: { moreProjects: t('Autres projets', 'More projects') },
  post: { morePosts: t('Autres articles', 'More posts') },
  notFound: {
    title: t('Page introuvable', 'Page not found'),
    errorCode: t('Erreur 404.', 'Error 404.'),
    lead: t(
      'Cette adresse ne mène nulle part : la page a peut-être changé de place, ou n’a jamais existé.',
      'This address leads nowhere: the page may have moved, or never existed.',
    ),
    homeLink: t('Retour à l’accueil', 'Back to Home'),
    backLink: t('Page précédente', 'Previous page'),
  },
}

export const emails = {
  notification: {
    senderName: t('Portfolio - Contact Form', 'Portfolio - Contact Form'),
    subject: t('Nouveau message de {name}', 'New message from {name}'),
    intro: t(
      'Nouveau message de {name}, envoyé depuis le formulaire de contact.',
      'New message from {name}, sent through the contact form.',
    ),
    replyHint: t(
      'Répondez à cet e-mail pour écrire directement à {name}.',
      'Reply to this email to write to {name} directly.',
    ),
  },
  confirmation: {
    senderName: t('Adrien Guillemot (réponse automatique)', 'Adrien Guillemot (automatic reply)'),
    subject: t('Votre demande de contact', 'Your contact request'),
    body: t(
      'Bonjour {name},\n\nMerci pour votre message, je reviens vers vous très vite.\n\nVous pouvez répondre directement à cet e-mail pour compléter votre demande.',
      'Hello {name},\n\nThank you for your message, I’ll get back to you soon.\n\nYou can reply to this email to add anything.',
    ),
    copyLabel: t('Votre message :', 'Your message:'),
    signature: t('Adrien GUILLEMOT', 'Adrien GUILLEMOT'),
  },
}

export const uiFr: Record<string, Record<string, string>> = {
  navigation: {
    skip: 'Aller au contenu',
    homeLabel: 'Adrien Guillemot, accueil',
    navMain: 'Principale',
    navFooter: 'Pied de page',
    navHome: 'Accueil',
    navProjects: 'Projets',
    navBlog: 'Blog',
    menu: 'Menu',
    language: 'Langue',
    themeToDay: 'Passer au thème clair',
    themeToNight: 'Passer au thème sombre',
    backToTop: 'Haut de page',
  },
  lists: {
    allProjects: 'Tous les projets',
    allPosts: 'Tous les articles',
    inProgress: 'En cours',
    clearFilters: 'Effacer les filtres',
    pages: 'Pages',
    page: 'Page',
    prevPage: 'Page précédente',
    nextPage: 'Page suivante',
    rssFeed: 'Flux RSS',
    writtenIn: 'Écrit en',
    anyLanguage: 'Toutes les langues',
    topics: 'Sujets',
    languages: 'Langages',
    frameworks: 'Frameworks',
    projectOne: 'projet',
    projectMany: 'projets',
    countOf: 'sur',
    noProjects: 'Aucun projet ne réunit ces critères.',
    projectsSoon: 'Les projets arrivent bientôt.',
    projectsSoonText: 'Je documente les premiers : comment ils ont été faits, et pourquoi.',
    postOne: 'article',
    postMany: 'articles',
    noPosts: 'Aucun article ne réunit ces critères.',
    postsSoon: 'Les articles arrivent bientôt.',
    postsSoonText: 'J’écris les premiers : suivez le flux RSS pour les lire dès leur sortie.',
    projectScreenshot: 'Capture du projet',
  },
  writeUps: {
    onThisPage: 'Sur cette page',
    stack: 'Technologies',
    visitSite: 'Voir le site',
    sourceCode: 'Code source',
    copy: 'Copier',
    copyCode: 'le code',
    copied: 'Copié',
    copyFailed: 'Copie impossible',
    minRead: 'min de lecture',
  },
  experience: {
    now: 'présent',
    monthsTo: 'à',
  },
  forms: {
    optional: 'facultatif',
    sending: 'Envoi…',
    closeNotice: 'Fermer',
    nameRequired: 'Indiquez votre nom.',
    nameTooLong: 'Votre nom doit faire moins de {max} caractères.',
    emailRequired: 'Indiquez votre adresse e-mail.',
    emailInvalid: 'Saisissez une adresse e-mail comme nom@exemple.fr.',
    subjectTooLong: 'Le sujet doit faire moins de {max} caractères.',
    messageRequired: 'Écrivez votre message.',
    messageTooLong: 'Votre message doit faire moins de {max} caractères.',
    tooManyMessages: 'Vous avez envoyé plusieurs messages à la suite. Réessayez dans quelques minutes.',
  },
}
