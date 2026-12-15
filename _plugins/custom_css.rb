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

  # The space above the page: the theme's progress-bar script sets it to the top bar's real height, but only after the
  # page has finished loading, so every page's content moved a moment after it appeared (2 px down on a computer, where
  # the stylesheet reserves 57 px for a 59 px bar; up to 17 px up on a phone). This measures the bar the same way as
  # soon as it has been read, before the content below it is drawn, so the later script finds nothing left to change.
  early = %(<script>(function(){var n=document.getElementById("navbar");if(!n)return;var s=getComputedStyle(n),h=Math.round(n.getBoundingClientRect().height+(parseFloat(s.marginTop)||0)+(parseFloat(s.marginBottom)||0));if(h>0)document.body.style.paddingTop=h+"px"})();</script>)
  doc.output = doc.output.sub("</header>", "</header>#{early}")
end
