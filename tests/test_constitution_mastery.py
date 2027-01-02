"""Validate the static Constitution Mastery project and its practice engine."""
import json
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "constitution-mastery"


class Document(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.assets = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag in ("script", "link"):
            path = attrs.get("src", attrs.get("href", ""))
            if path:
                self.assets.append(path)


class ConstitutionMasteryTest(unittest.TestCase):
    def test_static_assets_and_unique_controls(self):
        document = Document()
        document.feed((APP / "index.html").read_text(encoding="utf-8"))
        self.assertEqual(len(document.ids), len(set(document.ids)))
        for asset in document.assets:
            parsed = urlparse(asset)
            self.assertFalse(parsed.scheme or parsed.netloc, asset)
            self.assertTrue((APP / asset).is_file(), asset)
        self.assertSetEqual(
            {"dashboard", "learn", "memory", "connections", "reconstruct",
             "timeline", "exam", "analytics", "settings"},
            set(document.ids) & {"dashboard", "learn", "memory", "connections",
                                 "reconstruct", "timeline", "exam", "analytics", "settings"},
        )
        manifest = json.loads((APP / "manifest.webmanifest").read_text())
        self.assertEqual(manifest["scope"], "./")
        self.assertEqual(manifest["start_url"], "./")
        self.assertTrue((APP / "sw.js").is_file())

    def test_project_card(self):
        projects = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))
        records = [p for p in projects if p["title"] == "Constitution Mastery"]
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["url"], "constitution-mastery/")
        self.assertEqual(records[0]["category"], "live-product")

    def test_javascript(self):
        for module in [*sorted((APP / "js").glob("*.mjs")), APP / "sw.js"]:
            subprocess.run(["node", "--check", str(module)], check=True)
        subprocess.run(["node", "--test", str(APP / "tests/engine.test.mjs")], check=True)


if __name__ == "__main__":
    unittest.main()
