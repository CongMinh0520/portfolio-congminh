// Thẻ SEO / chia sẻ cho từng loại trang và chèn chúng vào khung HTML (dist/app.html).
// Hàm thuần: nhận dữ liệu đã tải sẵn, trả meta hoặc chuỗi HTML.
import { SITE_NAME, esc, homeInfo, postPath, projectPath, bugPath } from './shared.js'
import { DEFAULT_LOCALE, LOCALES, localePath } from '../locale.js'

export function localizedMeta(build, row, origin, lang, keys) {
  const translated = { ...row }
  if (lang === 'en') for (const key of keys) {
    if (typeof row.en?.[key] === 'string' && row.en[key].trim()) translated[key] = row.en[key]
  }
  // The translated headline must not change the permalink.
  const meta = build(translated, origin)
  const original = build(row, origin)
  if (original.canonical.startsWith(origin + '/') && !(row.canonical_source && original.canonical === row.url)) {
    Object.assign(meta, pageUrls(origin, original.canonical.slice(origin.length), lang))
    if (meta.ld) meta.ld.mainEntityOfPage = meta.canonical
  } else {
    meta.lang = lang
    meta.locale = localeOf(lang)
  }
  return meta
}

const localeOf = lang => lang === 'en' ? 'en_US' : 'vi_VN'
const pageUrls = (origin, path, lang) => ({
  lang, locale: localeOf(lang), canonical: origin + localePath(lang, path),
  alternates: LOCALES.map(code => [code, origin + localePath(code, path)]),
})

export const plain = (s, n = 160) => { const t = String(s || '').replace(/[#*_`>\[\]()!]/g, '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t }
const ogImage = (origin, img, title, kind, date) => /^https?:\/\//i.test(img || '') ? img
  : `${origin}/api/og?${new URLSearchParams({ title, kind, ...(date ? { date } : {}) })}`

// Trang tĩnh: đường dẫn, tiêu đề, mô tả, chữ nhỏ trên ảnh chia sẻ
export const STATIC = {
  cv: { path: '/cv', off: 'sec_page_cv', title: 'CV', kind: 'Manual QA Tester', desc: 'CV online của Công Minh, Manual QA Tester: kỹ năng, kinh nghiệm và dự án. In hoặc lưu PDF ngay trên trình duyệt.' },
  'kiem-thu': { path: '/kiem-thu', off: 'sec_page_selftest', title: 'Mình đã test chính trang web này', kind: 'QA', desc: 'Kết quả tự kiểm thử trang web portfolio: điểm Lighthouse, trình duyệt đã test, checklist trợ năng và các bug đã tìm ra.' },
  blog: { path: '/blog', title: 'Blog', kind: 'Blog', desc: 'Bài viết về kiểm thử phần mềm, tự động hóa và chất lượng sản phẩm.' },
}

/** Trang chủ: tiêu đề, mô tả, ảnh chia sẻ lấy từ phần Đầu trang & Cài đặt SEO (Admin) */
export function homeMeta(st, socials, origin, lang = DEFAULT_LOCALE) {
  const home = homeInfo(st, lang)
  const sName = home.siteName || SITE_NAME
  const role = home.role || 'Manual QA Tester'
  return { title: `${sName} — ${role}`, ogTitle: home.title || `${sName} — ${role}`, desc: plain(home.seoDesc || home.lead || st?.footer_tagline || ''), type: 'website',
    siteName: sName, googleVerify: home.googleVerify, noindex: home.noindex,
    ...pageUrls(origin, '/', lang),
    image: home.ogImage || `${origin}/api/og?${new URLSearchParams({ home: '1', lang, v: home.v })}`,
    ld: { '@context': 'https://schema.org', '@type': 'Person', name: home.ownerName || sName, jobTitle: role, url: origin + localePath(lang),
      ...(/^https?:\/\//i.test(home.avatar) ? { image: home.avatar } : {}), ...(socials.length ? { sameAs: socials.map(x => x.url).filter(u => /^https?:\/\//i.test(u)) } : {}) } }
}

export function postMeta(p, origin) {
  const desc = plain(p.excerpt || p.content)
  return { title: `${p.title} — ${SITE_NAME}`, ogTitle: p.title, desc, type: 'article', image: ogImage(origin, p.image, p.title, 'Blog', p.published_at),
    canonical: p.canonical_source && /^https?:\/\//i.test(p.url || '') ? p.url : origin + postPath(p), published: p.published_at,
    ld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: desc, datePublished: p.published_at, author: { '@type': 'Person', name: SITE_NAME }, mainEntityOfPage: origin + postPath(p) } }
}

export const projectMeta = (p, origin) =>
  ({ title: `${p.title} — ${SITE_NAME}`, ogTitle: p.title, desc: plain(p.description), type: 'website', image: ogImage(origin, p.image, p.title, p.category || 'Dự án'), canonical: origin + projectPath(p) })

export const bugMeta = (b, origin) =>
  ({ title: `${b.title} — ${SITE_NAME}`, ogTitle: b.title, desc: plain([b.product, b.actual].filter(Boolean).join(' — ')), type: 'article', image: ogImage(origin, b.image, b.title, 'Bug report'), canonical: origin + bugPath(b) })

/** /cv, /kiem-thu, /blog (có thể kèm ?the=…&trang=…). settings dùng lấy ảnh đại diện cho /cv */
const STATIC_EN = {
  cv: { desc: 'Cong Minh’s online CV, including QA skills, work experience, and projects. Print or save as PDF.' },
  'kiem-thu': { title: 'How I tested this website', desc: 'Portfolio QA results, including Lighthouse scores, browser coverage, accessibility checks, and bug reports.' },
  blog: { desc: 'Articles about software testing, automation, and product quality.' },
}

export function staticMeta(page, { tag = '', n = 1, settings, lang = DEFAULT_LOCALE } = {}, origin) {
  const sp = lang === 'en' ? { ...STATIC[page], ...STATIC_EN[page] } : STATIC[page]
  let title = sp.title, path = sp.path, image = ''
  if (page === 'blog') {
    title = `${tag ? `Blog #${tag}` : 'Blog'}${n > 1 ? ` — ${lang === 'en' ? 'Page' : 'Trang'} ${n}` : ''}`
    path = '/blog' + ([tag && `the=${encodeURIComponent(tag)}`, n > 1 && `trang=${n}`].filter(Boolean).join('&').replace(/^./, '?$&'))
  }
  if (page === 'cv') { const av = homeInfo(settings).avatar; if (/^https?:\/\//i.test(av)) image = av }
  return { ...pageUrls(origin, path, lang), title: `${title} — ${SITE_NAME}`, ogTitle: title, desc: sp.desc, type: 'website', image: image || ogImage(origin, '', title, sp.kind) }
}

const minsOf = t => Math.max(1, Math.round(String(t || '').split(/\s+/).filter(Boolean).length / 200))
const omitKeys = (obj, keys) => {
  if (!obj || typeof obj !== 'object') return obj
  const out = { ...obj }
  for (const k of keys) delete out[k]
  return out
}

/** Rút gọn dữ liệu nhúng vào HTML: bỏ nội dung markdown dài của các mục không phải trang đang xem để giảm dung lượng HTML. */
export function slimHomeData(data, { keepPostId, keepProjectId, keepBugId } = {}) {
  if (!data || typeof data !== 'object') return data
  const out = { ...data, _slim: true }
  if (Array.isArray(data.posts)) {
    out.posts = data.posts.map(p => {
      if (keepPostId != null && String(p.id) === String(keepPostId)) return p
      const { content, ...rest } = p
      const en = p.en ? omitKeys(p.en, ['content']) : p.en
      if (en && p.en?.content) en.read_mins = minsOf(p.en.content)
      return { ...rest, read_mins: minsOf(content || p.excerpt), ...(en !== undefined ? { en } : {}) }
    })
  }
  if (Array.isArray(data.projects)) {
    out.projects = data.projects.map(p => {
      if (keepProjectId != null && String(p.id) === String(keepProjectId)) return p
      const { content, ...rest } = p
      return { ...rest, ...(p.en ? { en: omitKeys(p.en, ['content']) } : {}) }
    })
  }
  if (Array.isArray(data.bugs)) {
    out.bugs = data.bugs.map(b => {
      if (keepBugId != null && String(b.id) === String(keepBugId)) return b
      const { content, steps, expected, actual, ...rest } = b
      return { ...rest, ...(b.en ? { en: omitKeys(b.en, ['content', 'steps', 'expected', 'actual']) } : {}) }
    })
  }
  return out
}

/** Chèn thẻ meta, noindex (404) và dữ liệu trang chủ (src/useContent.js đọc thẻ cm-data) vào khung HTML */
export function renderPage(shell, { meta, status = 200, data, keep }) {
  let html = shell
  if (meta) {
    if (meta.lang) html = html.replace(/(<html\b[^>]*\blang=")[^"]*"/i, (_, start) => start + esc(meta.lang) + '"')
    // Bỏ các thẻ mặc định trong index.html rồi chèn thẻ riêng của trang
    if (meta.desc) html = html.replace(/<meta name="description"[^>]*>\s*/i, '').replace(/<meta property="og:description"[^>]*>\s*/i, '')
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(meta.title)}</title>`)
      .replace(/<meta property="og:(type|title|locale)"[^>]*>\s*/gi, '')
    const tags = [
      meta.desc && `<meta name="description" content="${esc(meta.desc)}">`,
      `<meta property="og:type" content="${meta.type}">`,
      `<meta property="og:title" content="${esc(meta.ogTitle)}">`,
      meta.desc && `<meta property="og:description" content="${esc(meta.desc)}">`,
      `<meta property="og:url" content="${esc(meta.canonical)}">`,
      `<meta property="og:site_name" content="${esc(meta.siteName || SITE_NAME)}">`,
      `<meta property="og:locale" content="${meta.locale || 'vi_VN'}">`,
      `<meta property="og:image" content="${esc(meta.image)}">`,
      `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${esc(meta.ogTitle)}">`,
      meta.desc && `<meta name="twitter:description" content="${esc(meta.desc)}">`,
      `<meta name="twitter:image" content="${esc(meta.image)}">`,
      meta.published && `<meta property="article:published_time" content="${esc(meta.published)}">`,
      meta.googleVerify && `<meta name="google-site-verification" content="${esc(meta.googleVerify)}">`,
      `<link rel="canonical" href="${esc(meta.canonical)}">`,
      ...(meta.alternates || []).map(([lang, url]) => `<link rel="alternate" hreflang="${esc(lang)}" href="${esc(url)}">`),
      meta.ld && `<script type="application/ld+json" id="seo-ld">${JSON.stringify(meta.ld).replace(/</g, '\\u003c')}</script>`,
    ].filter(Boolean).join('\n')
    html = html.replace(/<\/head>/i, `${tags}\n</head>`)
  }
  // Trang không tồn tại hoặc bật chặn lập chỉ mục toàn trang: báo Google đừng lập chỉ mục
  if (status === 404 || meta?.noindex) html = html.replace(/<\/head>/i, '<meta name="robots" content="noindex">\n</head>')
  if (data) html = html.replace(/<\/body>/i, `<script id="cm-data" type="application/json">${JSON.stringify(slimHomeData(data, keep)).replace(/</g, '\\u003c')}</script>\n</body>`)
  return html
}
