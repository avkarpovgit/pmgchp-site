import type { APIRoute } from 'astro';
import { publications } from '../../utils/publications';

export async function getStaticPaths() {
  return (await publications()).map(({ collection, id, data, body }) => ({
    params: { path: `${collection}/${id}` },
    props: { title: data.title, body },
  }));
}

export const GET: APIRoute = ({ params, props, site }) => {
  const original = new URL(`/${params.path}/`, site);
  const text = props.body
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(\]\(|src="|href=")\/(?!\/)/g, `$1${original.origin}/`);
  return new Response(`# ${props.title}\n\n[Оригинал](${original})\n\n${text.trim()}\n`, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
