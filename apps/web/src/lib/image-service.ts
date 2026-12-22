import type { LocalImageService } from 'astro';
import sharp, { type SharpImageServiceConfig } from 'astro/assets/services/sharp';

interface Config extends SharpImageServiceConfig {
  copy?: string[];
}

const service: LocalImageService<Config> = {
  ...sharp,
  async transform(input, options, config, logger) {
    const { src } = options;
    const copied =
      typeof src === 'string' && (config.service.config.copy ?? []).some((origin) => src.startsWith(`${origin}/`));
    if (copied) return { data: input, format: options.format };
    return sharp.transform(input, options, config, logger);
  },
};

export default service;
