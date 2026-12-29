"""Builds the site's HTML pages from _build/pages + _build/partials.

Run from anywhere:  python _build/build.py
Each page starts with one line:  <!--meta title="..." desc="..." nav="about" -->
Inside a page, {{studio}}, {{tview}} and {{ghana}} pull in the Roof Studio, the tracker and the Ghana map.
Edit the files in _build, then run this. Don't edit the generated *.html in the site root by hand.
"""
import html
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "_build"
part = lambda n: (SRC / "partials" / f"{n}.html").read_text(encoding="utf-8")

head, header, footer = part("head"), part("header"), part("footer")
blocks = {"studio": part("studio"), "tview": part("tview"), "ghana": part("ghana")}

for page in sorted((SRC / "pages").glob("*.html")):
    text = page.read_text(encoding="utf-8")
    first, body = text.split("\n", 1)
    meta = dict(re.findall(r'(\w+)="([^"]*)"', first))
    for k, v in blocks.items():
        body = body.replace("{{%s}}" % k, v)
    nav = meta.get("nav", "")
    hdr = header.replace(f'data-nav="{nav}"', f'data-nav="{nav}" aria-current="page"') if nav else header
    out = (head.replace("{{title}}", html.escape(meta["title"]))
               .replace("{{desc}}", html.escape(meta["desc"]))
               .replace("{{nav}}", nav or "home")
           + hdr + body + footer)
    (ROOT / page.name).write_text(out, encoding="utf-8")
    print("built", page.name)
