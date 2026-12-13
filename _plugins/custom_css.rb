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
  # wave-lines.js: only on pages with "wave_lines: true" (Home). The divider under the introduction moves like a plucked string.
  wave = doc.data['wave_lines'] ? %(<script defer src="#{base}/assets/js/wave-lines.js?v=#{stamp}"></script>\n) : ""
  doc.output = doc.output.sub("</head>", %(<link rel="stylesheet" href="#{href}">\n#{notes}<script defer src="#{src}"></script>\n<script defer src="#{visits}"></script>\n#{wave}</head>))
end
