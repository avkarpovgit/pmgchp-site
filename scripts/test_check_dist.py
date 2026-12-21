"""Проверка ссылок на фрагменты без изменения сборки."""
import unittest
from pathlib import Path
from check_dist import Page, check_exports, check_links


class FragmentTests(unittest.TestCase):
    def test_local_and_cross_page(self):
        directory = Path(__file__).resolve().parent
        pages = {
            directory / "check_dist.py": Page(
                '<a id="я" href="#%D1%8F"></a><a href="/test_check_dist.py?x=1#ok"></a>'
                '<a href="https://example.com/#ignore"></a>'
            ),
            directory / "test_check_dist.py": Page('<h3 id="ok">Текст</h3>'),
        }
        self.assertEqual(check_links(directory, pages), ([], 2, 2))

    def test_article_without_export(self):
        dist = Path(__file__).parent / "empty-fixture"
        pages = {dist / "blog/custom-slug/index.html": Page(
            '<meta property="og:type" content="article">'
        )}
        self.assertEqual(check_exports(dist, pages), ["нет Markdown: blog/custom-slug"])

    def test_missing_and_duplicate(self):
        directory = Path(__file__).resolve().parent
        pages = {
            directory / "check_dist.py": Page(
                '<a href="#bad"></a><a href="#twice"></a><i id="twice"></i><i id="twice"></i>'
            )
        }
        errors, _, _ = check_links(directory, pages)
        self.assertEqual(len(errors), 2)
        self.assertIn("нет якоря", errors[0])
        self.assertIn("неоднозначный", errors[1])


if __name__ == "__main__":
    unittest.main()
