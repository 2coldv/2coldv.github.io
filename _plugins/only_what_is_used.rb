# Each page loads only what it uses.
#
# The theme puts the same libraries on every page: MathJax (over 1 MB), Masonry, image zoom, code copying, citation
# badges and three icon fonts. No page here needed them, yet every visitor downloaded them, several from other sites and
# ahead of the text. This looks at the finished page and drops each one the page has no use for, so writing a formula or
# a code block, or listing a paper with a badge, brings its library back by itself.
module OnlyWhatIsUsed
  # Part of the tag's address => what on the page needs it.
  SCRIPTS = {
    "mathjax" => /\\\(|\\\[|\$[^$\n]+\$/,
    "masonry" => /class="(?:[^"]* )?grid[ "]/,
    "imagesloaded" => /class="(?:[^"]* )?grid[ "]/,
    "medium-zoom" => /data-zoomable/,
    "al_img_tools/js/zoom.js" => /data-zoomable/,
    "tooltips-setup" => /data-(?:bs-)?toggle="(?:tooltip|popover)"/,
    "copy_code" => /<pre\b/,
    "jupyter_new_tab" => /jupyter-notebook/,
    "d1bxh8uas1mnw7.cloudfront.net" => /altmetric-embed/,
    "badge.dimensions.ai" => /__dimensions_badge_embed__/
  }.freeze
  SHEETS = {
    "fontawesome" => /class="[^"]*\bfa-/,
    "academicons" => /class="ai /,
    "scholar-icons" => /class="si /,
    "jekyll-pygments" => /<pre\b|<code\b/
  }.freeze

  # The icons beside the name, drawn in the page so that they appear with the text.
  # CV: Academicons 1.9.5 (SIL OFL 1.1). Envelope and LinkedIn: Font Awesome Free 7.2.0 (CC BY 4.0).
  ICONS = {
    '<i class="ai ai-cv"></i>' => ["cv", "0 0 512 512",
                                   "m 249.17973,328.32402 c -9.78758,15.38441 -19.17851,30.4337 -40.22128,45.05521 -11.25687,7.89055 -37.16464,23.30604 -73.9908,23.30604 -70.258325,0 -126.9676516,-51.07979 -126.9676516,-140.88446 0,-78.48565 53.3447156,-140.48607 128.4662816,-140.48607 30.4337,0 57.47396,10.52167 77.38654,26.30447 18.41392,14.65033 27.03796,29.30348 34.56291,42.45573 l -52.58013,26.27338 c -3.76134,-8.62631 -8.28954,-17.64933 -19.91259,-27.40585 -12.78437,-10.15549 -25.53991,-13.15224 -36.45998,-13.15224 -42.821335,0 -65.364452,39.82459 -65.364452,84.14459 0,58.23852 29.700162,87.14305 65.364452,87.14305 34.5629,0 48.47976,-24.0418 57.47396,-39.42563 l 52.24332,26.67235 z M 433.37382,123.57317 H 504 L 411.96314,388.7947 H 344.36647 L 253.46212,123.57317 h 70.62446 l 54.84337,188.60017 z"],
    '<i class="fa-solid fa-envelope"></i>' => ["email", "0 0 512 512",
                                               "M48 64c-26.5 0-48 21.5-48 48 0 15.1 7.1 29.3 19.2 38.4l208 156c17.1 12.8 40.5 12.8 57.6 0l208-156c12.1-9.1 19.2-23.3 19.2-38.4 0-26.5-21.5-48-48-48L48 64zM0 196L0 384c0 35.3 28.7 64 64 64l384 0c35.3 0 64-28.7 64-64l0-188-198.4 148.8c-34.1 25.6-81.1 25.6-115.2 0L0 196z"],
    '<i class="fa-brands fa-linkedin"></i>' => ["linkedin", "0 0 448 512",
                                                "M416 32L31.9 32C14.3 32 0 46.5 0 64.3L0 447.7C0 465.5 14.3 480 31.9 480L416 480c17.6 0 32-14.5 32-32.3l0-383.4C448 46.5 433.6 32 416 32zM135.4 416l-66.4 0 0-213.8 66.5 0 0 213.8-.1 0zM102.2 96a38.5 38.5 0 1 1 0 77 38.5 38.5 0 1 1 0-77zM384.3 416l-66.4 0 0-104c0-24.8-.5-56.7-34.5-56.7-34.6 0-39.9 27-39.9 54.9l0 105.8-66.4 0 0-213.8 63.7 0 0 29.2 .9 0c8.9-16.8 30.6-34.5 62.9-34.5 67.2 0 79.7 44.3 79.7 101.9l0 117.2z"]
  }.freeze

  def self.call(html, base = "")
    ICONS.each do |tag, (name, box, path)|
      html = html.gsub(tag, %(<i class="ic ic-#{name}"><svg viewBox="#{box}" fill="currentColor" aria-hidden="true"><path d="#{path}"></path></svg></i>))
    end
    body = html.gsub(%r{<script\b.*?</script>|<style\b.*?</style>|<link\b[^>]*>}m, " ")
    text = body.gsub(/<[^>]+>/, " ")
    # A formula is looked for in the words of the page, everything else in its markup.
    unused = ->(list, tag) { list.any? { |name, need| tag.include?(name) && !(name == "mathjax" ? text : body).match?(need) } }
    html = html.gsub(%r{<script\b[^>]*\bsrc="[^"]*"[^>]*>\s*</script>\s*}m) { |tag| unused.call(SCRIPTS, tag) ? "" : tag }
    html = html.gsub(/<link\b[^>]*\brel="stylesheet"[^>]*>\s*/m) { |tag| unused.call(SHEETS, tag) ? "" : tag }
    # The button back to the top comes from this site: from the other one, a failed download was a script error.
    html = html.sub(%r{<script\b[^>]*vanilla-back-to-top[^>]*>\s*</script>\s*<script>\s*addBackToTop\(\);?\s*</script>}m,
                    %(<script defer src="#{base}/assets/js/back-to-top.js" onload="addBackToTop()"></script>))
    # A shared link shows its picture at full width.
    html.sub('<meta name="twitter:card" content="summary">', '<meta name="twitter:card" content="summary_large_image">')
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next unless doc.output_ext == ".html" && doc.output
  doc.output = OnlyWhatIsUsed.call(doc.output, doc.site.config["baseurl"].to_s)
end
