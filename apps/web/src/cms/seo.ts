import type { Meta } from '@portfolio/cms/types';
import { type Img, image } from './client';

export interface Seo {
  title?: string;
  description?: string;
  image?: Img;
  noindex: boolean;
}

export const seoOf = (meta: Meta | null | undefined): Seo => ({
  title: meta?.title || undefined,
  description: meta?.description || undefined,
  image: image(meta?.image),
  noindex: Boolean(meta?.noindex),
});
