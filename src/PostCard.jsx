// Thành phần nhẹ hiển thị thẻ trên trang chủ (tách khỏi Detail.jsx / Bugs.jsx để trang chủ không phải tải Markdown + ProjectReport).
import { coverOf } from './autoArt.js'
import { href, postPath, tagPath, bugPath, bugCode } from './router.js'
import { useT } from './i18n.js'
import { warmPost } from './prefetch.js'

export const fmtDate = (d, lang = 'vi') => { if (!d) return ''; const t = new Date(d); return isNaN(t) ? d : t.toLocaleDateString(lang === 'en' ? 'en-US' : 'vi-VN', { day: 'numeric', month: 'long', year: 'numeric' }) }
export const readMins = t => Math.max(1, Math.round(String(t || '').split(/\s+/).filter(Boolean).length / 200))
export const tagsOf = p => (Array.isArray(p?.tags) ? p.tags : String(p?.tags || '').split(',')).map(s => String(s).trim()).filter(Boolean)

export const Tag = ({ t, small }) => (
  <a href={href(tagPath(t))} className={`inline-flex min-h-6 items-center rounded-full border border-line bg-white/5 text-[#c9cbd8] transition hover:border-purple hover:text-white ${small ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'}`}>#{t}</a>
)

/** Thẻ bài viết dùng chung: trang chủ, trang Blog, bài liên quan */
export function BlogCard({ po, compact }) {
  const { t, lang } = useT()
  const link = href(postPath(po)), tags = tagsOf(po), cover = coverOf(po, 'post')
  const mins = po.read_mins || readMins(po.content || po.excerpt)
  return (
    <div data-cursor-label={t('cursor.read')} {...warmPost(po, cover)} className="group h-full overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-[#171a2c] to-card transition duration-300 hover:-translate-y-1.5 hover:border-purple/60 hover:shadow-[0_20px_50px_#6650ff22]">
      <a href={link} className="block aspect-[1200/630] overflow-hidden bg-[#0b0d16]" tabIndex={-1} aria-hidden>
        <img src={cover} alt="" width="1200" height="630" loading="lazy" decoding="async" className="size-full object-cover transition duration-700 group-hover:scale-[1.06]" />
      </a>
      <div className={compact ? 'p-5' : 'p-7'}>
        <p className="mb-2 flex flex-wrap gap-x-2 text-xs text-muted">
          {po.published_at && <span>{fmtDate(po.published_at, lang)}</span>}{po.published_at && <span aria-hidden>·</span>}<span>{t('post.mins', { n: mins })}</span>
        </p>
        <h3 className={`mb-2 font-semibold ${compact ? 'text-[17px]' : 'text-[19px]'}`}><a href={link} className="block transition hover:text-pink">{po.title}</a></h3>
        {!compact && po.excerpt && <p className="text-[14.5px] text-muted">{po.excerpt}</p>}
        {tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{tags.slice(0, 3).map(t => <Tag key={t} t={t} small />)}</div>}
        {!compact && <a href={link} className="mt-3.5 inline-flex min-h-6 items-center gap-1.5 text-[13px] font-semibold">{t('post.read')} <span className="transition group-hover:translate-x-1.5">→</span></a>}
      </div>
    </div>
  )
}

const PAGE = 9
/** Danh sách bài sau khi lọc thẻ + tổng số trang (dùng chung cho trang Blog và thẻ SEO) */
export function blogPages(posts, tag, perPage = PAGE) {
  const n = Math.max(1, Number(perPage) || PAGE)
  const list = tag ? posts.filter(p => tagsOf(p).some(t => t.toLowerCase() === tag.toLowerCase())) : posts
  return { list, total: Math.max(1, Math.ceil(list.length / n)), perPage: n }
}

const SEV = { critical: 'bg-[#ff4d6d]/15 text-[#ff8fa3]', major: 'bg-[#ff9a54]/15 text-[#ffb27f]', minor: 'bg-[#f8d27c]/15 text-[#f8d27c]', trivial: 'bg-white/8 text-[#c9cbd8]' }
const PRI = { high: 'border-[#ff8fa3]/40 text-[#ff8fa3]', medium: 'border-[#f8d27c]/40 text-[#f8d27c]', low: 'border-line text-[#c9cbd8]' }
export const SEVERITIES = ['critical', 'major', 'minor', 'trivial']
export const PRIORITIES = ['high', 'medium', 'low']
export const STATUSES = ['reported', 'fixed', 'wontfix']
const chip = 'inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold'

export function BugBadges({ b }) {
  const { t } = useT()
  const sev = SEV[b.severity] ? b.severity : 'major', pri = PRI[b.priority] ? b.priority : 'medium'
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="rounded-md bg-pink/15 px-2 py-1 font-mono text-xs font-semibold text-pink">{bugCode(b)}</span>
      <span className={`${chip} ${SEV[sev]}`}>{t('bug.sev')}: {t(`sev.${sev}`)}</span>
      <span className={`${chip} border ${PRI[pri]}`}>{t('bug.pri')}: {t(`pri.${pri}`)}</span>
    </span>
  )
}

/** Thẻ bug trên trang chủ */
export function BugCard({ b }) {
  const { t } = useT()
  const link = href(bugPath(b))
  return (
    <article data-cursor-label={t('cursor.view')} className="group flex h-full flex-col rounded-2xl border border-line bg-gradient-to-b from-[#171a2c] to-card p-6 transition duration-300 hover:-translate-y-1.5 hover:border-purple/60 hover:shadow-[0_20px_50px_#6650ff22]">
      <BugBadges b={b} />
      <h3 className="mb-2 mt-4 text-[19px] font-semibold leading-snug"><a href={link} className="block transition hover:text-pink">{b.title}</a></h3>
      {b.product && <p className="text-[14px] text-muted">{b.product}</p>}
      <a href={link} className="mt-auto inline-flex min-h-6 items-center gap-1.5 pt-4 text-[13px] font-semibold">{t('bugs.open')} <span className="transition group-hover:translate-x-1.5">→</span></a>
    </article>
  )
}
