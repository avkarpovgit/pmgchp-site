#!/usr/bin/env python3
"""Smoke-проверка собранного сайта в dist/: ключевые файлы и внутренние ссылки.

Запуск после `npm run build`: python3 scripts/check_dist.py
Падает (код 1), если отсутствует ключевой файл или внутренняя ссылка ведёт в никуда.
"""
import re
import sys
import pathlib
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit

DIST = pathlib.Path(__file__).parent.parent / "dist"

REQUIRED = [
    "index.html",
    "monitoring/index.html",
    "news/index.html",
    "blog/index.html",
    "experience/index.html",
    "search/index.html",
    "terms/index.html",
    "404.html",
    "rss.xml",
    "llms.txt",
    "monitoring/drafts/index.html",
    "monitoring/drafts/archive/index.html",
    "monitoring/pending/index.html",
    "robots.txt",
    "sitemap-index.xml",
    "pagefind/pagefind-ui.js",
    "pagefind/pagefind-ui.css",
    ".nojekyll",
]


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids = set()
        self.duplicates = set()
        self.links = []
        self.article = False
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("property") == "og:type" and attrs.get("content") == "article":
            self.article = True
        anchor = attrs.get("id")
        if anchor:
            if anchor in self.ids:
                self.duplicates.add(anchor)
            self.ids.add(anchor)
        for name in ("href", "src"):
            if attrs.get(name):
                self.links.append(attrs[name])


def check_links(dist, pages):
    errors = []
    checked = fragments = 0
    for file, page in pages.items():
        path = file.relative_to(dist).as_posix()
        for href in page.links:
            url = urlsplit(urljoin("https://pmgchp.ru/" + path, href))
            if url.hostname != "pmgchp.ru":
                continue
            checked += 1
            target = dist / unquote(url.path).lstrip("/")
            if target.is_dir():
                target = target / "index.html"
            if not target.is_file():
                errors.append(f"битая внутренняя ссылка: {href} (в {path})")
            elif url.fragment and target in pages:
                fragments += 1
                if unquote(url.fragment) in pages[target].duplicates:
                    errors.append(f"неоднозначный якорь: {href} (в {path})")
                elif unquote(url.fragment) not in pages[target].ids:
                    errors.append(f"нет якоря: {href} (в {path})")
    return errors, checked, fragments


def check_exports(dist, pages):
    # Astro может переопределять адрес через slug. Источник пути — собранная страница.
    articles = {f.parent.relative_to(dist).as_posix() for f, page in pages.items()
                if page.article}
    exports = {f.relative_to(dist / "markdown").with_suffix("").as_posix()
               for f in (dist / "markdown").rglob("*.md")}
    index = dist / "llms.txt"
    text = index.read_text(encoding="utf-8") if index.is_file() else ""
    listed = set(re.findall(r"https://pmgchp\.ru/markdown/([^\s)]+)\.md", text))
    errors = []
    for key in sorted(listed ^ exports):
        errors.append(f"расхождение llms.txt и Markdown: {key}")
    for key in sorted(exports - articles):
        errors.append(f"Markdown без публичной страницы: {key}")
    for key in sorted(articles - exports):
        errors.append(f"нет Markdown: {key}")
    # В коллекциях выпусков нет черновиков. Проверяем также потерю при загрузке.
    for section in ("monitoring", "news"):
        expected = len(list((dist.parent / "src/content" / section).rglob("*.md")))
        actual = sum(key.startswith(section + "/") for key in articles)
        if expected != actual:
            errors.append(f"{section}: исходников {expected}, выпусков {actual}")
    return errors


def main():
    pages = {f: Page(f.read_text(encoding="utf-8")) for f in DIST.rglob("*.html")}
    errors, checked, fragments = check_links(DIST, pages)
    errors.extend(check_exports(DIST, pages))
    for rel in REQUIRED:
        if not (DIST / rel).is_file():
            errors.append(f"отсутствует обязательный файл: {rel}")

    if errors:
        print("ОШИБКИ SMOKE-ПРОВЕРКИ:")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: обязательные файлы на месте, внутренних ссылок проверено: {checked}, с якорями: {fragments}, битых нет")
    return 0


if __name__ == "__main__":
    sys.exit(main())
