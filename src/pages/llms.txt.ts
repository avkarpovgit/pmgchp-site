import type { APIRoute } from 'astro';
import { publications } from '../utils/publications';

export const GET: APIRoute = async ({ site }) => {
  const all = await publications();
  const lines = ['# Правовой мониторинг ГЧП', '', `[Сайт](${site})`];
  const groups = { monitoring: 'Мониторинг', news: 'Новости', blog: 'Блог' };
  for (const [section, name] of Object.entries(groups)) {
    lines.push('', `## ${name}`, '');
    for (const post of all.filter((p) => p.collection === section)) {
      const url = new URL(`/markdown/${section}/${post.id}.md`, site);
      lines.push(`- [${post.data.title}](${url})`);
    }
  }
  return new Response(lines.join('\n') + '\n');
};
