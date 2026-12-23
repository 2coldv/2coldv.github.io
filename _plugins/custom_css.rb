# Adds assets/css/custom.css to every page, after the theme's own styles,
# so site-specific colors and tweaks live in one small file, and the small script that goes with it.
Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next unless doc.output_ext == ".html"
  next unless doc.output && doc.output.include?("</head>")

  base = doc.site.config['baseurl']
  stamp = doc.site.time.to_i
  href = "#{base}/assets/css/custom.css?v=#{stamp}"
  # figzoom.js: on phones, tapping a figure opens it enlarged.
  src = "#{base}/assets/js/figzoom.js?v=#{stamp}"
  # notes.css: only on the note pages (front matter "note: true").
  notes = doc.data['note'] ? %(<link rel="stylesheet" href="#{base}/assets/css/notes.css?v=#{stamp}">\n) : ""
  # visits.js: the visitor counter, shown in the footer.
  visits = "#{base}/assets/js/visits.js?v=#{stamp}"
  # nav-menu.js: the thin blue line under the top menu, which glides to the link being pointed at,
  # and Projects opening under the mouse.
  ink = "#{base}/assets/js/nav-menu.js?v=#{stamp}"
  doc.output = doc.output.sub("</head>", %(<link rel="stylesheet" href="#{href}">\n#{notes}<script defer src="#{src}"></script>\n<script defer src="#{visits}"></script>\n<script defer src="#{ink}"></script>\n</head>))

  # The next page is fetched while the visitor is still pointing at its link (on a phone, as the finger touches it), so it
  # opens almost at once. Browsers with speculation rules do this by themselves; the script does it in the others, whose
  # own cache then has the page. Only pages of this site, no PDFs. Fetching does not run a page, so no visit is counted.
  ahead = <<~'HTML'
    <script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/assets/*"}},{"not":{"href_matches":"/*.pdf"}},{"not":{"href_matches":"/*.xml"}}]},"eagerness":"moderate"}]}</script>
    <script>(function(){var S=window.HTMLScriptElement;if(S&&S.supports&&S.supports("speculationrules")||!window.fetch)return;var seen={};function ahead(e){var a=e.target.closest&&e.target.closest("a[href]"),p=a&&a.pathname;if(!p||a.origin!==location.origin||p===location.pathname||p.slice(-1)!=="/"||seen[p])return;seen[p]=1;fetch(p).catch(function(){})}["mouseover","touchstart"].forEach(function(n){document.addEventListener(n,ahead,{passive:true})})})();</script>
  HTML
  doc.output = doc.output.sub("</head>") { "#{ahead}</head>" }

  # The space above the page: the theme's progress-bar script sets it to the top bar's real height, but only after the
  # page has finished loading, so every page's content moved a moment after it appeared (2 px down on a computer, where
  # the stylesheet reserves 57 px for a 59 px bar; up to 17 px up on a phone). This measures the bar the same way as
  # soon as it has been read, before the content below it is drawn, so the later script finds nothing left to change.
  # Roboto comes from this site (assets/fonts/roboto, with the @font-face rules in custom.css), not from Google Fonts.
  # The theme's Google stylesheet draws text in a fallback font and then swaps Roboto in, which showed as a change of
  # typeface on every load; its other two families (Roboto Slab, Material Icons) are not used on this site.
  # One file holds every weight, so bold text appears with the rest. It is fetched before anything else, so it is there
  # when the text is first drawn; the math and arrow characters' files are fetched early only on pages that contain them.
  doc.output = doc.output.sub(/<link[^>]*fonts\.googleapis\.com[^>]*>\s*/, "")
  faces = %w[latin]
  text = doc.output.gsub(/<script.*?<\/script>|<style.*?<\/style>|<[^>]+>/m, " ")
  faces << "math" if text.match?(/[Α-Ωα-ω⁰-ₜ∀-∑∓∔∖-⋿⟨⟩]/)
  faces << "symbols" if text.match?(/[←→↔-⇿]/)
  preload = faces.map { |f| %(<link rel="preload" href="#{base}/assets/fonts/roboto/roboto-#{f}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>) }.join("\n")
  doc.output = doc.output.sub('<link rel="stylesheet"', %(#{preload}\n<link rel="stylesheet"))

  # A long title: on a computer it breaks before the words given as title_break in the page's front matter, so the first
  # line carries a whole phrase. On narrower screens the browser breaks it into even lines (custom.css, .tl).
  if (rest = doc.data["title_break"])
    doc.output = doc.output.sub(%r{(<h1 class="post-title">)\s*(.*?)\s*(</h1>)}m) do |tag|
      open, title, close = $1, $2, $3
      at = title.rindex(rest)
      at ? %(#{open}<span class="tl">#{title[0...at].rstrip}</span> <span class="tl">#{title[at..]}</span>#{close}) : tag
    end
  end

  # Pictures: the build already makes WebP copies of everything in assets/img (NAME-480/-800/-1400.webp, never larger
  # than the original), several times smaller than the PNG or JPEG the pages name. Each such picture is offered to the
  # browser as WebP, with the original as the fallback for a browser that cannot read WebP. The list thumbnails
  # (230 px wide slots) get the two small copies; everything else gets the largest copy, which is the original's own
  # size up to 1400 px. A <picture> written by hand in a page is left as it is, and so is an <img> marked data-full.
  doc.output = doc.output.gsub(/<picture\b.*?<\/picture>|<img\b[^>]*>/m) do |tag|
    next tag if tag.start_with?("<picture") || tag.include?("data-full")
    m = tag.match(/\bsrc="([^"]*\/assets\/img\/)([^"\/]+)\.(png|jpe?g)"/)
    next tag unless m && File.exist?(File.join(doc.site.source, "assets/img", "#{m[2]}.#{m[3]}"))
    stem = "#{m[1]}#{m[2]}"
    set = if tag.match?(/\bclass="[^"]*\bpj-img\b/)
            %(srcset="#{stem}-480.webp 480w, #{stem}-800.webp 800w" sizes="(max-width: 576px) 140px, 320px")
          else
            %(srcset="#{stem}-1400.webp")
          end
    %(<picture class="wp"><source type="image/webp" #{set}>#{tag}</picture>)
  end

  early = %(<script>(function(){var n=document.getElementById("navbar");if(!n)return;var s=getComputedStyle(n),h=Math.round(n.getBoundingClientRect().height+(parseFloat(s.marginTop)||0)+(parseFloat(s.marginBottom)||0));if(h>0)document.body.style.paddingTop=h+"px"})();</script>)
  doc.output = doc.output.sub("</header>", "</header>#{early}")
end
