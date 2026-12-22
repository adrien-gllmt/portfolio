/** The test stack's own addresses and secrets: nothing else uses them. */
export const ports = { site: 18080, siteGreen: 18081, cms: 13000, preview: 14322, mail: 18025 };

const at = (port: number) => `http://localhost:${port}`;
export const addresses = {
  site: at(ports.site),
  siteGreen: at(ports.siteGreen),
  cms: at(ports.cms),
  preview: `${at(ports.preview)}/preview/`,
  mail: at(ports.mail),
};

export const admin = { email: 'admin@example.com', password: 'only for the test stack' };
export const inbox = 'inbox@example.com';
export const previewSecret = 'only for the test stack, 32 letters or more';

/** What e2e/content.ts adds to the CMS's sample content. */
export const content = {
  withPicture: 'heliotropic-tower',
  picture: { fr: 'Le logo du site', en: 'The site’s logo' },
  renamed: { from: 'project-16', to: 'project-renamed' },
  draft: { slug: 'not-ready', title: 'Not ready yet' },
  redirect: { from: '/hire-me', to: '/#contact', code: 307 },
};
