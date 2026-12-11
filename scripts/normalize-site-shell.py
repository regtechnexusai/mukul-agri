#!/usr/bin/env python3
"""Build-time, presentation-only MUKUL site shell normalization.

Copies the homepage header/footer into every published HTML page while leaving
all page bodies, forms, scripts, calculators, algorithms and data untouched.
"""
from pathlib import Path
import re
import sys

site = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
home_path = site / "index.html"
home = home_path.read_text(encoding="utf-8")

header_match = re.search(r'<header\b[^>]*class=["\'][^"\']*site-header[^"\']*["\'][^>]*>[\s\S]*?</header>', home, re.I)
footer_match = re.search(r'<footer\b[^>]*class=["\'][^"\']*site-footer[^"\']*["\'][^>]*>[\s\S]*?</footer>', home, re.I)
if not header_match or not footer_match:
    raise SystemExit("Homepage reference header/footer could not be located.")

header = header_match.group(0)
footer = footer_match.group(0)

# These anchors refer to homepage sections; make them work from every route.
header = header.replace('href="#top"', 'href="/"')
for anchor in ("mission", "platform", "market", "knowledge", "trade", "sources", "contact"):
    header = header.replace(f'href="#{anchor}"', f'href="/#{anchor}"')

css_tag = '<link rel="stylesheet" href="/shared-shell.css">'
translate_tag = '<script src="/assets/js/google-translate.js" defer></script>'
shell_tag = '<script src="/mukul-site-shell.js" defer></script>'

processed = []
for path in sorted(site.rglob("*.html")):
    if path == home_path:
        continue
    html = path.read_text(encoding="utf-8")
    if re.search(r'<header\b', html, re.I):
        html, count = re.subn(r'<header\b[^>]*>[\s\S]*?</header>', lambda _m: header, html, count=1, flags=re.I)
    else:
        html, count = re.subn(r'(<body\b[^>]*>)', lambda m: m.group(1) + "\n" + header, html, count=1, flags=re.I)
    if count != 1:
        raise SystemExit(f"Could not safely place shared header in {path.relative_to(site)}")

    if re.search(r'<footer\b', html, re.I):
        html, count = re.subn(r'<footer\b[^>]*>[\s\S]*?</footer>', lambda _m: footer, html, count=1, flags=re.I)
    else:
        html, count = re.subn(r'</body>', footer + "\n</body>", html, count=1, flags=re.I)
    if count != 1:
        raise SystemExit(f"Could not safely place shared footer in {path.relative_to(site)}")

    if not re.search(r'href=["\']/shared-shell\.css["\']', html, re.I):
        html = re.sub(r'</head>', css_tag + "\n</head>", html, count=1, flags=re.I)
    if not re.search(r'src=["\']/assets/js/google-translate\.js["\']', html, re.I):
        html = re.sub(r'</body>', translate_tag + "\n</body>", html, count=1, flags=re.I)
    if not re.search(r'src=["\']/mukul-site-shell\.js["\']', html, re.I):
        html = re.sub(r'</body>', shell_tag + "\n</body>", html, count=1, flags=re.I)

    path.write_text(html, encoding="utf-8")
    processed.append(path.relative_to(site).as_posix())

# Release guard: every built page, including the homepage, must expose both shells.
for path in site.rglob("*.html"):
    html = path.read_text(encoding="utf-8")
    if not re.search(r'<header\b[^>]*class=["\'][^"\']*site-header', html, re.I):
        raise SystemExit(f"Shared header missing from {path.relative_to(site)}")
    if not re.search(r'<footer\b[^>]*class=["\'][^"\']*site-footer', html, re.I):
        raise SystemExit(f"Shared footer missing from {path.relative_to(site)}")

print(f"Normalized shared homepage header/footer on {len(processed)} published pages.")
print("\n".join(processed))
