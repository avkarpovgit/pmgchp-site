import { getCollection } from 'astro:content';

// Те же коллекции и граница публикации, что у HTML-страниц.
export async function publications() {
  return [
    ...(await getCollection('blog', ({ data }) => !data.draft)),
    ...(await getCollection('monitoring')),
    ...(await getCollection('news')),
  ].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

type Link = { title: string; href: string };

export async function draftBacklinks() {
  const links = new Map<string, Link[]>();
  for (const post of await publications()) {
    const ids = new Set<string>();
    for (const [, id] of (post.rendered?.html ?? '').matchAll(
      /<a\s[^>]*?href="(?:https:\/\/pmgchp\.ru)?\/monitoring\/drafts(?:\/archive)?\/?#([\w-]+)"/g,
    ))
      ids.add(id);
    for (const id of ids) {
      const entries = links.get(id) ?? [];
      entries.push({ title: post.data.title, href: `/${post.collection}/${post.id}/` });
      links.set(id, entries);
    }
  }
  return links;
}
