// Короткая ссылка на источник не меняется при правке заголовка или даты просмотра.
export function actAnchor(href) {
  const url = URL.parse(href);
  if (!url) return null;
  const base = url.searchParams.get('base');
  const number = url.searchParams.get('n');
  if (
    /(^|\.)consultant\.ru$/.test(url.hostname) &&
    base &&
    /^[a-z0-9_]+$/i.test(base) &&
    number &&
    /^\d+$/.test(number)
  )
    return 'doc-' + base.toLowerCase() + '-' + number;
  const publication = url.pathname.match(/^\/document\/(\d+)\/?$/i);
  if (url.hostname === 'publication.pravo.gov.ru' && publication) {
    return 'pravo-' + publication[1];
  }
  return null;
}

// Второй якорь внутри заголовка сохраняет прежние ссылки Astro и их нумерацию.
export function rehypeActAnchors() {
  return (tree, file) => {
    if (!file.path?.replaceAll('\\', '/').includes('/content/monitoring/')) return;
    const seen = new Set();
    function addAnchor(link, target = link) {
      const href = link.properties?.href;
      if (link.tagName !== 'a' || !/^https?:\/\//i.test(href)) return false;
      const id = actAnchor(href);
      if (!id || seen.has(id)) return false;
      seen.add(id);
      target.children.unshift({
        type: 'element',
        tagName: 'span',
        properties: { id, className: ['act-anchor'] },
        children: [],
      });
      return true;
    }
    // Первый проход сохраняет прежнее распределение якорей по абзацам и заголовкам.
    let heading;
    for (const node of tree.children) {
      if (node.type !== 'element') continue;
      if (/^h[1-6]$/.test(node.tagName)) heading = node.tagName === 'h3' ? node : undefined;
      if (node.tagName !== 'p') continue;
      for (const link of node.children) {
        if (addAnchor(link, heading ?? link)) heading = undefined;
      }
    }
    // Второй проход: ссылки в пунктах списков (на них ведёт страница «Ожидают вступления»).
    function visit(node, inItem = false) {
      if (/^h[1-6]$/.test(node.tagName ?? '')) return;
      if (inItem && node.tagName === 'a') {
        addAnchor(node);
        return;
      }
      for (const child of node.children ?? []) visit(child, inItem || node.tagName === 'li');
    }
    visit(tree);
  };
}
