import type { Field, GlobalConfig } from 'payload'

import { anyone, signedIn } from '../access'

export const strings: Record<string, Record<string, string>> = {
  navigation: {
    skip: 'Skip to content',
    homeLabel: 'Adrien Guillemot, home',
    navMain: 'Main',
    navFooter: 'Footer',
    navHome: 'Home',
    navProjects: 'Projects',
    navBlog: 'Blog',
    menu: 'Menu',
    language: 'Language',
    themeToDay: 'Switch to light theme',
    themeToNight: 'Switch to dark theme',
    backToTop: 'Back to top',
  },
  lists: {
    allProjects: 'All projects',
    allPosts: 'All posts',
    inProgress: 'In progress',
    clearFilters: 'Clear filters',
    pages: 'Pages',
    page: 'Page',
    prevPage: 'Previous page',
    nextPage: 'Next page',
    rssFeed: 'RSS feed',
    writtenIn: 'Written in',
    anyLanguage: 'Any language',
    topics: 'Topics',
    languages: 'Languages',
    frameworks: 'Frameworks',
    projectOne: 'project',
    projectMany: 'projects',
    countOf: 'of',
    noProjects: 'No project matches these filters.',
    projectsSoon: 'Projects are on their way.',
    projectsSoonText: 'I’m documenting the first ones: how they were made, and why.',
    postOne: 'post',
    postMany: 'posts',
    noPosts: 'No post matches these filters.',
    postsSoon: 'Posts are on their way.',
    postsSoonText: 'I’m writing the first ones: follow the RSS feed to read them as soon as they’re out.',
    projectScreenshot: 'Project screenshot',
  },
  writeUps: {
    onThisPage: 'On this page',
    stack: 'Stack',
    visitSite: 'Visit the site',
    sourceCode: 'Source code',
    copy: 'Copy',
    copyCode: 'code',
    copied: 'Copied',
    copyFailed: 'Couldn’t copy',
    minRead: 'min read',
  },
  viewer: {
    pictures: 'Pictures',
    picture: 'Picture',
    enlarge: 'Enlarge',
    prevPicture: 'Previous picture',
    nextPicture: 'Next picture',
    download: 'Download',
    shareLink: 'Share the link',
    linkCopied: 'Link copied',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomFit: 'Fit to the screen',
    closeViewer: 'Close',
  },
  experience: {
    since: 'since',
    monthsTo: 'to',
  },
  forms: {
    optional: 'optional',
    sending: 'Sending…',
    closeNotice: 'Close',
    nameRequired: 'Enter your name.',
    nameTooLong: 'Keep your name under {max} characters.',
    emailRequired: 'Enter your email address.',
    emailInvalid: 'Enter an email address like name@example.com.',
    subjectTooLong: 'Keep the subject under {max} characters.',
    messageRequired: 'Write your message.',
    messageTooLong: 'Keep your message under {max} characters.',
    tooManyMessages: 'You’ve sent several messages in a row. Try again in a few minutes.',
  },
}

const groupLabels: Record<string, string> = {
  navigation: 'Navigation and header',
  lists: 'Lists and filters',
  writeUps: 'Projects and posts',
  viewer: 'Picture viewer',
  experience: 'Experience dates (“Since 2025”, “Oct to Aug”)',
  forms: 'Forms',
}

const fields: Field[] = Object.entries(strings).map(([group, entries]) => ({
  name: group,
  label: groupLabels[group],
  type: 'group',
  fields: Object.entries(entries).map(([name, en]) => ({
    name,
    type: 'text',
    required: true,
    localized: true,
    admin: {
      placeholder: en,
      description: en.includes('{max}')
        ? '{max} becomes the field’s limit, written the language’s way (5 000, 5,000).'
        : undefined,
    },
  })),
}))

export const UI: GlobalConfig = {
  slug: 'ui',
  label: 'Interface text',
  admin: { group: 'Site' },
  access: { read: anyone, update: signedIn },
  fields,
}
