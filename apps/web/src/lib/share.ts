import type { Img } from '@/cms/client';
import { fileSrc } from '@/lib/pictures';

export const sharePicture = async (img: Img) =>
  img.share && { src: await fileSrc(img.share), width: img.share.width, height: img.share.height };

export async function articlePicture(img: Img): Promise<string | undefined> {
  const file = img.share ?? img.widths.at(-1) ?? img.original;
  return file && fileSrc(file);
}
