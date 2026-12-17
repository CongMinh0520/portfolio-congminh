// Hàm thuần dùng chung khi tạo HTML / RSS / sitemap: nhận dữ liệu, trả chuỗi. Không gọi mạng, không phụ thuộc Request.
// Dùng cho hàm Vercel (api/) và cho bước build trang tĩnh.
export const SITE_NAME = 'Công Minh'

// Giống src/router.js
export const slugify = (s = '') => String(s)
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'bai-viet'
export const postPath = p => `/blog/${slugify(p.slug || p.title)}-${p.id}`
export const projectPath = p => `/du-an/${slugify(p.slug || p.title)}-${p.id}`
export const bugPath = b => `/bug/${slugify(b.slug || b.title)}-${b.id}`
export const idFromSlug = s => Number((String(s).match(/(?:^|-)(\d+)$/) || [])[1]) || null

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** Chữ trên trang chủ cho thẻ chia sẻ: tiêu đề, giới thiệu, huy hiệu, ảnh đại diện theo ngôn ngữ mặc định. v = mã đổi khi nội dung đổi (ảnh chia sẻ không bị lưu đệm bản cũ) */
export function homeInfo(st, lang = st?.lang_default === 'en' ? 'en' : 'vi') {
  const hero = st?.hero && typeof st.hero === 'object' ? st.hero : {}
  const site = hero.site && typeof hero.site === 'object' ? hero.site : {}
  const en = lang === 'en' && hero.en && typeof hero.en === 'object' ? hero.en : {}
  const siteEn = lang === 'en' && site.en && typeof site.en === 'object' ? site.en : {}
  const pick = (x, y) => (typeof y === 'string' && y.trim() ? y : x)
  const t = hero.title || {}, et = en.title || {}
  const useEn = lang === 'en' && (et.before || et.highlight || et.after)
  const before = useEn ? et.before || '' : lang === 'en' ? 'I find ' : t.before ?? 'Mình tìm ra '
  const highlight = useEn ? et.highlight || '' : lang === 'en' ? 'bugs' : t.highlight ?? 'lỗi'
  const after = useEn ? et.after || '' : lang === 'en' ? ' before your users do' : t.after ?? ' trước khi người dùng thấy'
  const lead = pick(hero.lead || '', en.lead)
  const badge = pick(hero.badge?.text || 'OPEN TO QA OPPORTUNITIES', en.badge?.text)
  const avatar = hero.avatar?.image || ''
  const initials = hero.avatar?.text || 'CM'
  const siteName = pick(site.site_name || SITE_NAME, siteEn.site_name)
  const ownerName = pick(site.owner_name || siteName, siteEn.owner_name)
  const role = pick(site.role || 'Manual QA Tester', siteEn.role)
  const seoDesc = pick(site.seo_desc || '', siteEn.seo_desc)
  const ogImage = /^https?:\/\//i.test(site.og_image || '') ? site.og_image : ''
  const googleVerify = String(site.google_verify || '').replace(/[<>"'\s]/g, '').slice(0, 120)
  const noindex = Boolean(site.noindex)
  const title = `${before}${highlight}${after}`.replace(/\s+/g, ' ').trim()
  let v = 0; for (const ch of title + lead + badge + avatar + initials + siteName + role) v = (v * 31 + ch.charCodeAt(0)) >>> 0
  return { lang, before, highlight, after, title, lead, badge, avatar, initials, siteName, ownerName, role, seoDesc, ogImage, googleVerify, noindex, v: v.toString(36) }
}

/* Markdown → HTML cho RSS (cùng cú pháp với trang web: src/Detail.jsx). Chữ luôn được escape; link tương đối thành link đầy đủ. */
const absUrl = (u, origin) => (/^https?:\/\//i.test(u) || /^mailto:/i.test(u) ? u : /^\//.test(u) ? origin + u : '')
const unesc = t => t.replace(/\\([\\`*_{}[\]()#+\-.!>|~])/g, '$1')
// Tách từng đoạn đậm / nghiêng / code / link giống hàm inline() của trang web
function mdInline(text, origin) {
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g
  const plain = s => esc(unesc(s))
  let out = '', last = 0, m
  while ((m = re.exec(text))) {
    if (m.index > last) out += plain(text.slice(last, m.index))
    const t = m[0]
    if (t.startsWith('**')) out += `<strong>${plain(t.slice(2, -2))}</strong>`
    else if (t.startsWith('*')) out += `<em>${plain(t.slice(1, -1))}</em>`
    else if (t.startsWith('`')) out += `<code>${esc(t.slice(1, -1))}</code>`
    else { const [, label, u] = t.match(/\[([^\]]+)\]\(([^)]+)\)/); const a = absUrl(u, origin); out += a ? `<a href="${esc(a)}">${plain(label)}</a>` : plain(label) }
    last = re.lastIndex
  }
  return out + plain(text.slice(last))
}
export function mdToHtml(md = '', origin = '') {
  const lines = String(md).replace(/\r/g, '').split('\n'), out = []
  let i = 0
  while (i < lines.length) {
    const l = lines[i]
    if (!l.trim()) { i++; continue }
    if (l.startsWith('```')) { const code = []; i++; while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]); i++; out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`); continue }
    const h = l.match(/^(#{1,3}) (.+)/)
    if (h) { const n = h[1].length === 3 ? 3 : 2; out.push(`<h${n}>${mdInline(h[2], origin)}</h${n}>`); i++; continue }
    if (/^\s*[-*+] /.test(l)) { const it = []; while (i < lines.length && /^\s*[-*+] /.test(lines[i])) it.push(`<li>${mdInline(lines[i++].replace(/^\s*[-*+] /, ''), origin)}</li>`); out.push(`<ul>${it.join('')}</ul>`); continue }
    if (/^\s*\d+\. /.test(l)) { const it = []; while (i < lines.length && /^\s*\d+\. /.test(lines[i])) it.push(`<li>${mdInline(lines[i++].replace(/^\s*\d+\. /, ''), origin)}</li>`); out.push(`<ol>${it.join('')}</ol>`); continue }
    if (/^>\s?/.test(l)) { const q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote><p>${mdInline(q.join(' '), origin)}</p></blockquote>`); continue }
    const img = l.trim().match(/^!\[([^\]]*)\]\((https?:[^)\s]+)\)$/)
    if (img) { out.push(`<p><img src="${esc(img[2])}" alt="${esc(img[1])}"></p>`); i++; continue }
    // Dòng đầu luôn được nuốt (dù khớp mẫu khối như "![" không phải ảnh hợp lệ) để i luôn tiến, tránh lặp vô hạn
    const p = [lines[i++]]; while (i < lines.length && lines[i].trim() && !/^(#{1,3} |\s*[-*+] |\s*\d+\. |>|```|!\[)/.test(lines[i])) p.push(lines[i++])
    out.push(`<p>${mdInline(p.join(' '), origin)}</p>`)
  }
  return out.join('\n')
}
