import { readFile } from 'node:fs/promises';
import { block } from '../apps/cms/src/firstContent/lexical.ts';
import { addresses, admin, content, inbox } from './settings.ts';

type Doc = { id: number };
type Story = { story: { root: { children: unknown[] } } };
const api = `${addresses.cms}/api`;

/**
 * Adds what the sample content lacks, through the CMS's API as its admin pages do: a picture (a cover, and twice in the
 * text, of which once out of the viewer), links, a page that changed address, a redirect, a draft, and an inbox for the
 * contact form.
 */
export async function addContent() {
  const headers: Record<string, string> = {};
  async function send<T>(method: string, path: string, body?: object): Promise<T> {
    const json = body && !(body instanceof FormData);
    const res = await fetch(`${api}${path}`, {
      method,
      headers: { ...headers, ...(json && { 'Content-Type': 'application/json' }) },
      body: json ? JSON.stringify(body) : (body as FormData | undefined),
    });
    if (!res.ok) throw new Error(`${method} ${path}: the CMS answered ${res.status} ${await res.text()}`);
    return (await res.json()) as T;
  }
  const project = async (slug: string) => {
    const { docs } = await send<{ docs: Doc[] }>('GET', `/projects?where[slug][equals]=${slug}&depth=0`);
    if (!docs[0]) throw new Error(`The sample content has no project ${slug}`);
    return `/projects/${docs[0].id}`;
  };

  const { token } = await send<{ token: string }>('POST', '/users/login', admin);
  headers.Authorization = `JWT ${token}`;

  const picture = new FormData();
  const file = await readFile(new URL('../apps/web/public/icon-512.png', import.meta.url));
  picture.set('file', new File([file], 'cover.png', { type: 'image/png' }));
  picture.set('_payload', JSON.stringify({ alt: content.picture.fr }));
  const { doc: cover } = await send<{ doc: Doc }>('POST', '/media?locale=fr', picture);
  await send('PATCH', `/media/${cover.id}?locale=en`, { alt: content.picture.en });
  const tower = await project(content.withPicture);
  const { story } = await send<Story>('GET', `${tower}?depth=0`);
  const figure = (inViewer: boolean) => block('figure', { image: cover.id, caption: '', inViewer });
  story.root.children.push(figure(false), figure(true));
  await send('PATCH', tower, {
    _status: 'published',
    cover: cover.id,
    url: 'https://example.com/',
    source: 'https://example.com/source',
    story,
  });

  await send('PATCH', await project(content.renamed.from), { _status: 'published', slug: content.renamed.to });
  const { from, to, code } = content.redirect;
  await send('POST', '/redirects', { from, to: { type: 'custom', url: to }, type: `${code}` });

  await send('POST', '/projects?draft=true', { ...content.draft, _status: 'draft', summary: 'A draft.' });
  await send('POST', '/globals/site', { contactInbox: inbox });
}
