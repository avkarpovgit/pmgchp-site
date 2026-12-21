// @ts-check
import { defineConfig } from 'astro/config';
import { rehypeActAnchors } from './src/utils/act-anchors.mjs';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://pmgchp.ru',
  redirects: {
    // раздел переименован: bills → drafts («Проекты НПА»)
    '/monitoring/bills': '/monitoring/drafts',
  },
  markdown: { processor: unified({ rehypePlugins: [rehypeActAnchors] }) },
  integrations: [sitemap()],
});
