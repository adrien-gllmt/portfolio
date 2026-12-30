import type { LanguageCode } from '@portfolio/shared/languages'

import { doc, p } from './lexical'

export type L<T = string> = Record<LanguageCode, T>
export const t = (fr: string, en: string): L => ({ fr, en })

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
  { name: 'Astro', slug: 'astro', kind: 'framework' },
  { name: 'Payload', slug: 'payload', kind: 'framework' },
  { name: 'Claude', slug: 'claude', kind: 'tool' },
  { name: 'Git', slug: 'git', kind: 'tool' },
  { name: 'Docker', slug: 'docker', kind: 'tool' },
  { name: 'MySQL', slug: 'mysql', kind: 'tool' },
  { name: 'SQL Server', slug: 'sql-server', kind: 'tool' },
  { name: 'PostgreSQL', slug: 'postgresql', kind: 'tool' },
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
      {
        text: t('Maintenance d’outils legacy', 'Maintaining legacy tools'),
        technologies: ['vbnet', 'csharp', 'sql-server'],
      },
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

export const site = {
  author: 'Adrien Guillemot',
  titleSuffix: 'Adrien GUILLEMOT',
  socials: [{ platform: 'github' as const, url: 'https://github.com/adrien-gllmt' }],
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
    short: {
      fr: doc(
        p(
          'Développeur polyvalent diplômé d’un BUT MMI, je me suis découvert pendant mes études une volonté de livrer des interfaces soignées et accessibles.',
        ),
        p(
          'Ma première expérience m’a appris à faire des compromis entre exigence et délai, ce qui a largement formé ma vision du métier.',
        ),
        p(
          'Mon poste actuel me permet de continuer à apprendre et surtout de m’épanouir au sein d’une équipe très humaine. Plus encore, je fais ce qui me motive : un travail qui a du sens et des conséquences.',
        ),
        p(
          'Aujourd’hui, je m’aide régulièrement de Claude, notamment pour combler les quelques lacunes que je peux avoir. Si le métier a changé, ma vision, elle, est la même.',
        ),
        p('La productivité ne se fait pas au détriment de la qualité.'),
      ),
      en: doc(
        p(
          'I’m a versatile developer with a BUT MMI degree. It was during my studies that I found my drive to deliver careful, accessible interfaces.',
        ),
        p(
          'My first job taught me to balance high standards against deadlines, which did much to shape how I see the work.',
        ),
        p(
          'My current role lets me keep learning and, above all, thrive in a very human team. More than that, I do what drives me: work that has meaning and consequences.',
        ),
        p(
          'I now use Claude regularly, among other things to make up for the few gaps I may have. The job may have changed, but my view of it hasn’t.',
        ),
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
  viewer: {
    pictures: 'Images',
    picture: 'Image',
    enlarge: 'Agrandir',
    prevPicture: 'Image précédente',
    nextPicture: 'Image suivante',
    download: 'Télécharger',
    shareLink: 'Partager le lien',
    linkCopied: 'Lien copié',
    zoomIn: 'Zoomer',
    zoomOut: 'Dézoomer',
    zoomFit: 'Ajuster à l’écran',
    closeViewer: 'Fermer',
  },
  experience: {
    since: 'depuis',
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
