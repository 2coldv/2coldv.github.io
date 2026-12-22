# chanseunglee.com

Personal site of Chanseung Lee, built with Jekyll and the [al-folio](https://github.com/alshedivat/al-folio) template (MIT license, see LICENSE).

- Pages are in `_pages/`. The menu order is set by `nav_order` at the top of each file.
- Images are in `assets/img/`. The PDFs in the top folder keep their old addresses.
- The source is on the `source` branch. Pushing to it builds the site and publishes the result on `main`, the branch GitHub Pages serves at chanseunglee.com.
- `old-site` keeps the site as it was before December 2026.
- `_plugins/only_what_is_used.rb` drops the theme's libraries (math, code, badges, icon fonts) from pages that do not use them.
- The covers on Home and Research projects move with `assets/js/covers.js`, which draws over `assets/img/project-*-stage.webp`.
- The drawing on Publications uses [Hairline](https://github.com/lucasmarkes/hairline) (MIT license).
