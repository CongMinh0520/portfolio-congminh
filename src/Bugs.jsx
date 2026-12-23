// Bug mẫu: trang chi tiết /bug/ten-bug-3 trình bày như một bug report thật.
import { href, safeUrl, bugPath } from './router.js'
import { useT } from './i18n.js'
import { Markdown } from './Detail.jsx'
import { fmtDate, tagsOf, BugBadges, BugCard, SEVERITIES, PRIORITIES, STATUSES } from './PostCard.jsx'

export { BugBadges, BugCard, SEVERITIES, PRIORITIES, STATUSES }

const grad = 'bg-gradient-to-r from-pink to-purple'
const wrap = 'mx-auto w-[min(860px,100%-32px)] sm:w-[min(860px,100%-48px)]'

const SEV = { critical: 'bg-[#ff4d6d]/15 text-[#ff8fa3]', major: 'bg-[#ff9a54]/15 text-[#ffb27f]', minor: 'bg-[#f8d27c]/15 text-[#f8d27c]', trivial: 'bg-white/8 text-[#c9cbd8]' }
const STATUS = { reported: 'bg-purple/15 text-[#b5aaff]', fixed: 'bg-[#3ddc97]/12 text-[#5fe3a9]', wontfix: 'bg-white/8 text-muted' }
const chip = 'inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold'

/** Phần thân bug report (dùng cả ở trang chi tiết và khung xem trước trong Admin) */
export function BugReport({ b }) {
  const { t, lang } = useT()
  const sev = SEV[b.severity] ? b.severity : 'major', st = STATUS[b.status] ? b.status : 'reported'
  const facts = [
    [t('bug.status'), <span className={`${chip} ${STATUS[st]}`}>{t(`st.${st}`)}</span>],
    [t('bug.found'), b.found_at && fmtDate(b.found_at, lang)],
    [t('bug.product'), b.product],
    [t('bug.env'), b.environment],
  ].filter(([, v]) => v)
  const ext = /^https?:\/\//i.test(b.product_url || '')
  return (
    <div className="space-y-8">
      <dl className="grid gap-x-8 gap-y-5 rounded-2xl border border-line bg-card p-6 sm:grid-cols-2">
        {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}
      </dl>
      {b.steps && <section><h2 className="mb-4 text-xl font-bold">{t('bug.steps')}</h2><Markdown text={b.steps} /></section>}
      {(b.expected || b.actual) && (
        <div className="grid gap-4 md:grid-cols-2">
          {b.expected && <section className="rounded-2xl border border-[#3ddc97]/30 bg-[#3ddc97]/[0.05] p-5"><h2 className="mb-3 text-sm font-bold tracking-wide text-[#5fe3a9]">✓ {t('bug.expected')}</h2><Markdown text={b.expected} /></section>}
          {b.actual && <section className={`rounded-2xl border p-5 ${sev === 'trivial' ? 'border-line bg-white/[0.03]' : 'border-pink/35 bg-pink/[0.05]'}`}><h2 className="mb-3 text-sm font-bold tracking-wide text-pink">✗ {t('bug.actual')}</h2><Markdown text={b.actual} /></section>}
        </div>
      )}
      {b.image && <section><h2 className="mb-4 text-xl font-bold">{t('bug.evidence')}</h2><img src={b.image} alt={t('bug.evidence')} loading="lazy" decoding="async" className="w-full rounded-xl border border-line bg-[#0b0d16]" /></section>}
      {b.content && <section><Markdown text={b.content} /></section>}
      {(tagsOf(b).length > 0 || ext) && (
        <div className="flex flex-wrap items-center gap-3">
          {tagsOf(b).map(x => <span key={x} className="rounded-full border border-line bg-white/5 px-3 py-1 text-xs text-[#c9cbd8]">#{x}</span>)}
          {ext && <a href={safeUrl(b.product_url)} target="_blank" rel="noreferrer nofollow" className="ml-auto inline-flex items-center gap-2 rounded-xl border border-purple bg-purple/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-purple/25">{t('bug.visit')}</a>}
        </div>
      )}
    </div>
  )
}

export function BugDetail({ id, bugs, selfTest = true, loading = false }) {
  const { t } = useT()
  const index = bugs.findIndex(b => String(b.id) === String(id)), b = bugs[index]
  if (!b) return null
  const prev = bugs[index - 1], next = bugs[index + 1]
  const card = 'group flex min-w-0 flex-1 flex-col gap-1 rounded-xl border border-line bg-card p-4 transition hover:border-purple/60'
  const waiting = loading && !b.steps && !b.expected && !b.actual && !b.content
  return (
    <article className="py-12 sm:py-16">
      <div className={wrap}>
        <a href={href('/#bugs')} className="text-sm text-muted transition hover:text-white">{t('bugs.back')}</a>
        <p className="mt-8 text-[11px] font-bold tracking-[2px] text-pink">{t('bugs.label')}</p>
        <h1 className="mb-5 mt-3 text-[clamp(28px,4.6vw,44px)] font-bold leading-[1.15] tracking-tight [text-wrap:balance]">{b.title}</h1>
        <BugBadges b={b} />
        <div className="mt-8">{waiting ? <p className="text-muted" aria-busy="true">…</p> : <BugReport b={b} />}</div>
        {(prev || next) && (
          <nav className="mt-12 flex flex-col gap-3 sm:flex-row">
            {prev ? <a href={href(bugPath(prev))} className={card}><span className="text-xs text-muted">{t('pager.prev', { x: t('bugs.unit') })}</span><span className="truncate font-semibold group-hover:text-pink">{prev.title}</span></a> : <span className="hidden flex-1 sm:block" />}
            {next ? <a href={href(bugPath(next))} className={`${card} sm:text-right`}><span className="text-xs text-muted">{t('pager.next', { x: t('bugs.unit') })}</span><span className="truncate font-semibold group-hover:text-pink">{next.title}</span></a> : <span className="hidden flex-1 sm:block" />}
          </nav>
        )}
        {selfTest && <a href={href('/kiem-thu')} className={`${grad} mt-10 block rounded-2xl p-[1px]`}>
          <span className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card px-6 py-5 text-sm">
            <span className="text-[#dfe0ea]">{t('bugs.self')}</span><span className="font-semibold text-white">{t('bugs.selfLink')}</span>
          </span>
        </a>}
      </div>
    </article>
  )
}
