import type { LanguageCode } from '@portfolio/shared/languages'

import { block, doc, h2, p } from './lexical'
import { type L, t } from './texts'

export const project = {
  slug: 'portfolio',
  year: 2026,
  technologies: ['astro', 'payload', 'postgresql'],
  title: t('Portfolio', 'Portfolio'),
  summary: t(
    'Le site que vous visitez : pourquoi je l’ai redessiné, et comment il est construit.',
    'The site you’re visiting: why I redesigned it, and how it’s built.',
  ),
}

export type Picture = { file: string; alt?: L }

export const pictures = {
  cover: { file: 'portfolio-cover.webp' },
  designs: {
    file: 'portfolio-old-new.webp',
    alt: t(
      'Quatre pages du portfolio côte à côte, l’ancienne version à gauche de la nouvelle : l’accueil, les projets, un projet et l’accueil sur téléphone.',
      'Four pages of the portfolio side by side, the old version to the left of the new one: the home page, the projects, a project, and the home page on a phone.',
    ),
  },
  palette: {
    file: 'portfolio-palette-fonts.webp',
    alt: t(
      'Les couleurs du site avec leurs codes, en thème sombre puis en thème clair, et ses deux polices : Atkinson Hyperlegible Next et Atkinson Hyperlegible Mono.',
      'The site’s colours with their codes, in the dark theme then the light one, and its two fonts: Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono.',
    ),
  },
  server: {
    file: 'portfolio-server.webp',
    alt: t(
      'Schéma du serveur : les visiteurs arrivent par NGINX, GitHub Actions et moi par le VPN. Derrière, la production, le staging et le dev, chacun avec le site, le CMS et sa base, et l’aperçu ; à côté, Alloy, Loki, Prometheus et Grafana.',
      'Diagram of the server: visitors come in through NGINX, GitHub Actions and I through the VPN. Behind them, production, staging and dev, each with the site, the CMS and its database, and the preview; next to them, Alloy, Loki, Prometheus and Grafana.',
    ),
  },
} satisfies Record<string, Picture>

export type PictureIds = Record<keyof typeof pictures, number>

const figure = (image: number) => block('figure', { image, caption: '' })

export function story(language: LanguageCode, { designs, palette, server }: PictureIds) {
  const stories = {
    fr: [
      h2('Design'),
      p(
        'La première version de ce portfolio (V1) remonte maintenant à la fin de mes études. Le développement a commencé lors de ma recherche d’emploi mais n’a jamais été terminé. La version précédemment en place sur ce site, un template hideux et sans âme, est donc restée bien trop longtemps et ne correspondait pas à l’image que je voulais donner.',
      ),
      p(
        'Après une période sans projets personnels, j’ai décidé que la refonte de mon portfolio serait le meilleur moyen de m’y remettre. J’ai donc gardé ce que j’aimais : les couleurs et une partie de la direction. Le mot d’ordre : moderne, esthétique, mais surtout qui garde du caractère.',
      ),
      figure(designs),
      p(
        'Tout d’abord, les couleurs ont été définies pour de bon. Sans particulièrement penser à leur signification (et oui, je ne suis pas graphiste !), je veux absolument donner une impression de calme et de sérieux. Pour cela, des couleurs pastel me semblent la marche à suivre. De la première version du design, je retiens donc le code couleur et l’adapte à mon nouveau besoin, y ajoutant par ailleurs un thème clair.',
      ),
      p(
        'Côté police, je me tourne vers Atkinson Hyperlegible, créée par le Braille Institute pour les personnes malvoyantes. Elle s’inscrit dans ma démarche d’un web accessible à tous.',
      ),
      figure(palette),
      p(
        'Même si le site a fait peau neuve, la construction est très proche de celle de la V1. Certains éléments, comme la frise des expériences, en sont même repris puis adaptés au nouveau design system.',
      ),
      h2('Choix techniques'),
      p('L’objectif est d’avoir un site rapide, respectant les bonnes pratiques du web, et du contenu dynamique.'),
      p(
        'Pour moi, la solution est une évidence : Astro. Premièrement, car il est inutile de sortir l’artillerie lourde (coucou Next.js) pour si peu ; il faut que ce soit proportionnel au besoin. Ensuite, car cela me permet de travailler dans un cadre auquel je suis habitué (composants, architecture) tout en générant un site statique en sortie.',
      ),
      p(
        'Le choix du CMS était plus délicat. Payload s’est imposé comme une solution pratique et à moindre coût, couvrant les besoins du moment. Bien sûr, quelques ajustements ont été effectués pour coller à mes besoins (preview, régénération automatique) mais le gros avantage est qu’il n’y a pas besoin de toucher au code source puisque tout se fait via des hooks.',
      ),
      p(
        'Côté serveur, mise en place d’une infrastructure Docker/NGINX, d’une stack d’observation et d’un VPN pour accéder aux environnements de dev. Le tout automatisé avec Ansible.',
      ),
      figure(server),
    ],
    en: [
      h2('Design'),
      p(
        'The first version of this portfolio (V1) now dates back to the end of my studies. Development started while I was looking for a job, but was never finished. So the version this site had until now, a hideous and soulless template, stayed up far too long and didn’t match the image I wanted to give.',
      ),
      p(
        'After a stretch without personal projects, I decided that redesigning my portfolio would be the best way to get back into them. So I kept what I liked: the colours and part of the direction. The brief: modern, aesthetic, but above all, it had to keep some character.',
      ),
      figure(designs),
      p(
        'First of all, the colours were settled for good. Without thinking much about what they mean (that’s right, I’m no graphic designer!), I absolutely want to give an impression of calm and seriousness. For that, pastel colours seem to me like the way to go. So from the first version of the design, I keep the colour scheme and adapt it to my new needs, adding a light theme along the way.',
      ),
      p(
        'For the font, I turn to Atkinson Hyperlegible, created by the Braille Institute for people with low vision. It fits with my commitment to a web that’s accessible to everyone.',
      ),
      figure(palette),
      p(
        'Even though the site has had a makeover, its structure is very close to V1’s. Some elements, like the experience timeline, are even carried over from it, then adapted to the new design system.',
      ),
      h2('Technical choices'),
      p('The goal is a fast site that follows the web’s best practices, with dynamic content.'),
      p(
        'For me, the solution is obvious: Astro. First, because there’s no need to bring out the heavy artillery (hi, Next.js) for so little; it has to be in proportion to the need. Second, because it lets me work in a setting I’m used to (components, architecture) while still generating a static site as output.',
      ),
      p(
        'Choosing the CMS was trickier. Payload stood out as a practical, low-cost solution that covers the needs of the moment. Of course, a few adjustments were made to fit mine (preview, automatic rebuilds), but the big advantage is that there’s no need to touch the source code, since everything is done through hooks.',
      ),
      p(
        'On the server side: a Docker/NGINX infrastructure, an observability stack, and a VPN to access the dev environments. All of it automated with Ansible.',
      ),
      figure(server),
    ],
  } satisfies L<unknown[]>
  return doc(...stories[language])
}
