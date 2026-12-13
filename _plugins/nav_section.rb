# Pages inside a menu's folder count as part of that menu.
#
# The theme marks a dropdown menu (Projects) as current only on the pages listed in it
# (/projects/research/, /projects/academic/). The project pages themselves (/projects/qfc/, ...)
# sit in the same folder but are not listed, so on them nothing in the top menu was marked.
# This marks the dropdown as current on every page whose address starts with the folder of one
# of its entries, the way a note page already counts under Notes. The link then gets the
# current-page color, and the line under the menu (assets/js/nav-menu.js) rests under it.
Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next unless doc.output_ext == ".html"
  next unless doc.output && doc.url

  base = doc.site.config['baseurl'].to_s
  doc.output = doc.output.gsub(%r{<li class="nav-item dropdown\s*">.*?</li>}m) do |item|
    # The folders this menu's entries live in, e.g. "/projects/".
    folders = item.scan(/class="dropdown-item[^"]*" href="([^"]+)"/).flatten
                  .map { |href| href.delete_prefix(base)[%r{\A/[^/]+/}] }.compact.uniq
    if folders.any? { |folder| doc.url.start_with?(folder) }
      item.sub(/\A<li class="nav-item dropdown\s*">/, '<li class="nav-item dropdown active">')
          .sub('</a>', '<span class="sr-only">(current)</span> </a>') # the first link is the menu's own label
    else
      item
    end
  end
end
