// Admin → Cài đặt → Tài khoản & Hệ thống → Thông tin web & Phiên bản:
// Gom gọn trạng thái kết nối trực tiếp, thông tin cấu hình hiện tại của web, công nghệ sử dụng, tính năng và lịch sử phiên bản.
import { useEffect, useState } from 'react'
import { supabase, demoMode, configured } from './supabase.js'
import { loadSettings } from './useContent.js'
import { mergeSite, THEME_PRESETS } from './siteConfig.js'
import { brandOf } from './Brand.jsx'
import { useA, adminLocale, getAdminLang } from './adminLang.js'

/* global __APP_INFO__ */
const INFO = typeof __APP_INFO__ !== 'undefined' ? __APP_INFO__ : { version: '1.3.0', built: '', deps: {} }
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const TURNSTILE = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY)
const HASH = Boolean(import.meta.env.VITE_HASH_ROUTER)

const btn = 'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50'
const ghost = `${btn} border border-line text-[#c9cbd8] hover:border-[#3a3f5a] hover:bg-white/5 hover:text-white`

// Lịch sử phiên bản: mới nhất ở trên
const CHANGELOG = [
  { version: '1.3.0', date: '2026-11-30', items: [
    'Trung tâm Cài đặt tập trung (/admin/cai-dat): gom toàn bộ cấu hình về 8 danh mục trực quan, rút gọn menu trái từ 19 xuống 10 mục và tương thích ngược các đường dẫn cũ.',
    'SEO & Danh tính động: tùy chỉnh tên trang, họ tên, chức danh chính, mô tả Google, ảnh chia sẻ Open Graph riêng, mã Google Search Console và công tắc chặn lập chỉ mục (noindex).',
    'CV khổ A4 (/cv) & Hồ sơ PDF nâng cấp: chỉnh riêng họ tên/chức danh đầu tờ CV, thêm mục Học vấn riêng, đặt tên file PDF khi tải về và bật/tắt từng mục in trên tờ A4.',
    'Giao diện & Tiện ích mới: 6 bảng màu chủ đạo (Theme Accent) + tự chọn 2 màu, nút nổi liên hệ nhanh (Zalo / Gọi / Email), nút cuộn lên đầu trang, tùy chỉnh số bài Blog và tiêu đề các mục.',
    'Kho file tải lên (Supabase Storage · media): xem danh sách ảnh & PDF, tự động gắn nhãn "Đang dùng / Chưa gắn", sao chép link nhanh và dọn file thừa.',
    'Vận hành, Dữ liệu & Bảo trì: chế độ bảo trì trang công khai (Admin vẫn xem trang thật), quản lý/đặt lại bộ đếm lượt xem, nút Xuất bản trang tĩnh Vercel 1 chạm và GitHub Actions giữ kết nối Supabase Free định kỳ.',
    'Tài khoản & Hộp thư: xác thực 2 bước (2FA TOTP) kiểm tra cả phiên cũ, khung soạn trả lời tin nhắn mới có nút + Trích dẫn 1 chạm, phóng to khung soạn và kiểm thử bảo mật tự động 66/66 XSS PASS.',
  ] },
  { version: '1.2.0', date: '2026-10-14', items: [
    'Bug mẫu: danh sách bug kèm trang chi tiết (mức độ, ưu tiên, các bước tái hiện, bằng chứng), quản lý trong Admin.',
    'Trang Kiểm thử web (/kiem-thu): kết quả tự kiểm thử chính web này, có điểm Lighthouse làm bằng chứng.',
    'CV online (/cv) và RSS cho Blog (/rss.xml).',
    'Bố cục trang chủ: công tắc bật/tắt nút CV, dòng Kiểm thử và link RSS.',
    'Admin: tìm kiếm mọi thứ bằng Ctrl+K / ⌘K hoặc phím /, tìm tới cả từng phần trong trang, có bộ lọc và gõ tắt.',
    'Thông báo: chỉnh tên người gửi email (Resend).',
    'Trang chủ hiện ngay nhờ nhúng sẵn dữ liệu vào HTML; gộp request Supabase, cache tài nguyên, hiệu ứng nhẹ hơn.',
    'Đường dẫn không tồn tại hoặc trang đã tắt trả đúng mã 404; sitemap bỏ /blog khi tắt mục Blog.',
    'Tự tải lại trang khi file JS lỗi sau deploy mới thay vì để trống trang; sửa các lỗi tìm được khi kiểm thử.',
  ] },
  { version: '1.1.0', date: '2026-10-12', items: [
    'Nút Tải CV (PDF, có bản tiếng Anh) ở đầu trang và footer.',
    'Sao lưu toàn bộ nội dung về 1 file và khôi phục an toàn (không xóa gì).',
    'Thông báo đẩy tới điện thoại / máy tính kể cả khi đã đóng Admin.',
    'Ảnh xem trước riêng cho trang chủ khi chia sẻ link.',
    'Trang chủ nhẹ hơn: nội dung mẫu và bảng chữ English của Admin chỉ tải khi cần.',
    'Ngày đăng trong danh sách Blog của Admin hiện đúng kiểu English.',
  ] },
  { version: '1.0.0', date: '2026-10-12', items: [
    'Bản đầy đủ đầu tiên: trang chủ portfolio, Blog, trang chi tiết dự án, form Liên hệ có chống spam.',
    'Admin quản lý toàn bộ nội dung, giao diện, thương hiệu, hiệu ứng, hộp thư, thông báo và đăng bài tự động từ Easy AI.',
    'Song ngữ Việt / Anh cho trang chủ, bài blog và giao diện Admin.',
    'SEO: link đẹp, sitemap.xml, robots.txt, ảnh chia sẻ Facebook/Zalo, trang 404 riêng.',
    'Thống kê lượt xem ngay trong Tổng quan.',
  ] },
]

// Tính năng hiện có, chia theo nhóm (cập nhật theo bản 1.3.0)
const FEATURES = [
  ['Trang chủ & Giao diện', [
    'Đầu trang (Hero), Kỹ năng, Kinh nghiệm, Dự án, Bug mẫu, Blog, Liên hệ; ẩn/hiện & đổi tiêu đề từng mục',
    '6 bảng màu chủ đạo (Theme Accent) + tự chọn 2 màu, thanh tiến độ đọc, hiệu ứng con trỏ & hiệu ứng theo mùa',
    'Nút nổi liên hệ nhanh (Zalo / Gọi điện / Email) và nút cuộn nhanh lên đầu trang',
    'Song ngữ Việt / Anh toàn trang (VI | EN), chế độ bảo trì riêng cho khách và trang 404 kiểu Bug Report',
  ]],
  ['CV, Kiểm thử & Blog', [
    'Trang CV online khổ A4 (/cv) có mục Học vấn riêng, ẩn/hiện từng phần, in PDF gọn & nút Tải CV (đặt tên file riêng VI/EN)',
    'Bug mẫu chi tiết (mức độ, ưu tiên, bước tái hiện, bằng chứng) và trang Tự kiểm thử web (/kiem-thu, điểm Lighthouse)',
    'Blog Markdown có mục lục tự động, thời gian đọc, lọc thẻ, phân trang tùy chỉnh (6/9/12 bài) và khối CTA cuối bài',
    'Ba trạng thái bài viết (Bản nháp, Chờ duyệt, Đã đăng), song ngữ Việt / Anh và canonical cho bài đăng lại',
  ]],
  ['Quản trị & Vận hành (Admin)', [
    'Trung tâm Cài đặt tập trung 8 tab (/admin/cai-dat) kèm tìm kiếm toàn cục Ctrl+K / ⌘K / phím /',
    'Đăng nhập Supabase Auth kèm Xác thực 2 bước (2FA TOTP), quản lý hồ sơ và giao diện Admin Việt / Anh',
    'Hộp thư hội thoại: trả lời email trực tiếp, + Trích dẫn 1 chạm, mẫu trả lời nhanh, AI viết nháp, đính kèm file & chữ ký',
    'Thông báo âm thanh, hệ thống, số trên tab, Email Resend, Web Push (kể cả khi đóng Admin) & nhận bài tự động Easy AI',
    'Quản lý kho file Storage (media), thống kê lượt xem, sao lưu/khôi phục JSON an toàn & nút Xuất bản Vercel 1 chạm',
  ]],
  ['SEO, Hiệu năng & Bảo mật', [
    'Jamstack Prerender lúc build kết hợp hàm SSR dự phòng trên Vercel cho tốc độ mở trang tức thì',
    'Tùy chỉnh SEO & Danh tính động, Google Search Console, sitemap.xml, robots.txt, RSS (/rss.xml, /rss-en.xml) & JSON-LD',
    'Ảnh xem trước Open Graph tự động (/api/og) hoặc ảnh riêng cho Facebook, Zalo, LinkedIn',
    'Bảo mật nhiều lớp: RLS is_admin(), CSP nghiêm ngặt, Cloudflare Turnstile + honeypot, kiểm thử XSS tự động (66/66) & GitHub Actions giữ ấm DB',
  ]],
]

// Công nghệ: [tên, gói npm để lấy phiên bản (nếu có), dùng để làm gì]
const STACK = [
  ['Giao diện (frontend)', [
    ['React', 'react', 'Thư viện dựng giao diện trang chủ, CV online và Admin'],
    ['Vite', 'vite', 'Công cụ đóng gói, tách chunk tối ưu và prerender trang tĩnh'],
    ['Tailwind CSS', 'tailwindcss', 'Hệ thống giao diện, biến màu chủ đạo động (--color-pink / --color-purple)'],
    ['TipTap', '@tiptap/react', 'Trình soạn thảo bài viết & dự án (Markdown, chèn ảnh)'],
    ['Web Audio, Notification & Push API', '', 'Âm thanh, thông báo góc màn hình và Web Push nền (public/sw.js)'],
  ]],
  ['Máy chủ, Dữ liệu & Triển khai', [
    ['Supabase', '@supabase/supabase-js', 'Postgres (RLS), Auth + 2FA TOTP, Kho file Storage (media) & Realtime'],
    ['Supabase Edge Functions (Deno)', '', 'Hàm gui-tin-nhan (Liên hệ, trả lời mail, Xuất bản) và nhan-bai (HMAC Easy AI)'],
    ['Vercel (CDN + Serverless)', '', 'Phân phối trang tĩnh Jamstack, hàm SSR động, sitemap, robots, RSS'],
    ['@vercel/og', '@vercel/og', 'Tự động vẽ ảnh xem trước Open Graph 1200×630 khi chia sẻ link'],
    ['GitHub Actions', '', 'Tự động giữ kết nối Supabase Free định kỳ mỗi 4 ngày'],
  ]],
  ['Dịch vụ tích hợp', [
    ['Cloudflare Turnstile', '', 'Xác minh chống spam ở form Liên hệ'],
    ['Resend', '', 'Gửi email thông báo và phản hồi trực tiếp từ hộp thư Admin'],
    ['MyMemory', '', 'Gợi ý dịch tự động Việt → Anh trong trình soạn thảo Admin'],
    ['Easy AI', '', 'Tự động đẩy bài viết mới sang Blog qua webhook ký HMAC'],
  ]],
]

const Badge = ({ tone = 'ok', children }) => {
  const cls = tone === 'ok' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
    : tone === 'err' ? 'bg-red-500/15 text-red-300 border-red-500/30'
    : 'bg-[#f8d27c]/15 text-[#f8d27c] border-[#f8d27c]/30'
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${cls}`}>{children}</span>
}

function Card({ title, hint, action, children }) {
  return (
    <section className="rounded-xl border border-line bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div><h2 className="font-semibold">{title}</h2>{hint && <p className="text-xs text-muted">{hint}</p>}</div>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  )
}

export default function VersionAdmin() {
  const a = useA()
  const [live, setLive] = useState(null)

  const inspect = async () => {
    setLive(prev => prev ? { ...prev, checking: true } : null)
    const t0 = performance.now()
    const [stRes, mediaRes, pubRes, mfaRes] = await Promise.all([
      loadSettings().then(d => ({ ok: true, data: d, ms: Math.round(performance.now() - t0) }), e => ({ ok: false, err: e.message })),
      demoMode || !supabase.storage
        ? Promise.resolve({ ok: false, demo: true })
        : supabase.storage.from('media').list('', { limit: 1 }).then(r => ({ ok: !r.error, err: r.error?.message }), e => ({ ok: false, err: e.message })),
      demoMode
        ? Promise.resolve({ ok: false, demo: true })
        : supabase.from('publish_state').select('changed_at, published_at').eq('id', 1).maybeSingle().then(r => ({ ok: !r.error && !!r.data, data: r.data }), () => ({ ok: false })),
      supabase.auth.mfa.listFactors().then(r => (r.data?.totp || []).some(f => f.status === 'verified'), () => false),
    ])
    setLive({
      checking: false,
      dbOk: stRes.ok,
      dbMs: stRes.ms,
      dbErr: stRes.err,
      settings: stRes.data || null,
      mediaOk: mediaRes.ok,
      mediaErr: mediaRes.err,
      pubOk: pubRes.ok,
      pubData: pubRes.data || null,
      mfaOn: Boolean(mfaRes),
    })
  }

  useEffect(() => { inspect() }, [])

  const date = iso => { if (!iso) return '–'; const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso); return isNaN(d) ? iso : d.toLocaleDateString(adminLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) }
  const time = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString(adminLocale(), { hour: '2-digit', minute: '2-digit' }) }
  const dateTime = iso => { if (!iso) return '—'; const d = new Date(iso); return isNaN(d) ? '—' : d.toLocaleString(adminLocale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }

  const host = SUPABASE_URL.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  const site = mergeSite(live?.settings)
  const brand = brandOf(live?.settings)
  const presetName = THEME_PRESETS.find(p => p[0] === site.ui.theme)?.[1] || 'Tự chọn 2 màu'
  const defLang = live?.settings?.lang_default === 'en' ? 'English (EN)' : 'Tiếng Việt (VI)'
  const langSwitchOn = live?.settings?.lang_switch !== false

  const rows = [
    [a('Phiên bản & bản dựng'), (
      <span key="v" className="flex flex-wrap items-center gap-2">
        <b className="font-mono text-white">v{INFO.version}</b>
        <span className="text-muted">· {INFO.built ? `${date(INFO.built)} · ${time(INFO.built)}` : '–'}</span>
      </span>
    )],
    [a('Danh tính & Chức danh'), (
      <span key="id" className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <b className="text-white">{site.owner_name}</b>
        <span className="text-muted">({site.site_name}) · {site.role}</span>
      </span>
    )],
    [a('Địa chỉ web & Đường dẫn'), (
      <span key="url" className="flex flex-wrap items-center gap-2">
        <code className="break-all font-mono text-[13px] text-[#c9bfff]">{location.origin}</code>
        <span className="text-xs text-muted">· {HASH ? a('Dạng #/blog/… (bản 1 file)') : a('Link thật /blog/… (Jamstack + SSR)')}</span>
      </span>
    )],
    [a('Cơ sở dữ liệu (Supabase)'), demoMode
      ? <span key="db" className="flex flex-wrap items-center gap-2"><span className="text-[#f8d27c]">{a('Bản demo trong trình duyệt')}</span><Badge tone="warn">DEMO</Badge></span>
      : (
        <span key="db" className="flex flex-wrap items-center gap-2">
          <code className="font-mono text-[13px]">{host}</code>
          {live ? (live.dbOk ? <Badge tone="ok">OK · {live.dbMs} ms</Badge> : <Badge tone="err">{live.dbErr || a('Lỗi kết nối')}</Badge>) : <span className="text-xs text-muted">{a('Đang kiểm tra…')}</span>}
        </span>
      )],
    [a('Kho lưu trữ file (media)'), demoMode
      ? <span key="st" className="text-muted">{a('Lưu bằng data URL trong trình duyệt')}</span>
      : (
        <span key="st" className="flex flex-wrap items-center gap-2">
          <span>Supabase Storage · <code className="font-mono text-xs">media</code></span>
          {live ? (live.mediaOk ? <Badge tone="ok">{a('Đọc/ghi tốt')}</Badge> : <Badge tone="err">{live.mediaErr || a('Chưa sẵn sàng')}</Badge>) : null}
        </span>
      )],
    [a('Xuất bản trang tĩnh (Vercel)'), demoMode
      ? <span key="pub" className="text-muted">—</span>
      : (
        <span key="pub" className="flex flex-wrap items-center gap-2">
          {live?.pubOk ? (
            <>
              <span>{a('Lần xuất bản gần nhất:')} <b className="font-mono text-xs text-white">{dateTime(live.pubData?.published_at)}</b></span>
              <Badge tone="ok">{a('Sẵn sàng')}</Badge>
            </>
          ) : <span className="text-xs text-muted">{a('Tự động khi git push lên main (Deploy Hook tùy chọn)')}</span>}
        </span>
      )],
    [a('Bảo mật & Chống spam'), (
      <span key="sec" className="flex flex-wrap items-center gap-2">
        <span>Turnstile:</span>
        <Badge tone={TURNSTILE ? 'ok' : 'warn'}>{TURNSTILE ? a('Đã gắn Site Key') : a('Dự phòng')}</Badge>
        <span className="text-muted">·</span>
        <span>2FA Admin:</span>
        {live ? <Badge tone={live.mfaOn ? 'ok' : 'warn'}>{live.mfaOn ? a('Đang bật') : a('Đang tắt')}</Badge> : null}
        {site.maintenance.enabled && <Badge tone="warn">{a('Đang bật Bảo trì')}</Badge>}
        {site.noindex && <Badge tone="warn">noindex</Badge>}
      </span>
    )],
    [a('Giao diện & Ngôn ngữ'), (
      <span key="ui" className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5">
          <i className="size-3 rounded-full" style={{ background: `linear-gradient(135deg, ${site.ui.pink}, ${site.ui.purple})` }} />
          <span>{a(presetName)}</span>
        </span>
        <span className="text-muted">·</span>
        <span>{a('Trang chủ:')} <b>{defLang}</b> {langSwitchOn ? a('(có nút VI|EN)') : a('(cố định)')}</span>
        <span className="text-muted">·</span>
        <span>Admin: <b>{getAdminLang() === 'en' ? 'English' : 'Tiếng Việt'}</b></span>
      </span>
    )],
  ]

  return (
    <div className="mx-auto max-w-[920px] space-y-5 pb-16">
      <section className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-gradient-to-r from-pink/15 via-card to-purple/15 p-5">
        <span className="grid size-14 flex-none place-items-center rounded-2xl bg-gradient-to-br from-pink to-purple font-mono text-sm font-bold text-white shadow-lg">v{INFO.version.split('.').slice(0, 2).join('.')}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">{brand.logo_text || 'Cong.Minh'} Portfolio <span className="font-mono text-[#c9bfff]">v{INFO.version}</span></h2>
          <p className="text-sm text-muted">{a('{owner} — {role}. Build ngày {date}.', { owner: site.owner_name, role: site.role, date: date(INFO.built) })}</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${demoMode ? 'border-[#f8d27c]/40 bg-[#f8d27c]/10 text-[#f8d27c]' : configured ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-line text-muted'}`}>
          {demoMode ? a('Bản demo') : a('Đang chạy thật')}
        </span>
      </section>

      <Card
        title={a('Thông tin web & Trạng thái hệ thống')}
        hint={a('Tổng hợp cấu hình hiện tại của trang và kết quả kiểm tra kết nối trực tiếp.')}
        action={<button type="button" disabled={live?.checking} onClick={inspect} className={ghost}>↻ {live?.checking ? a('Đang kiểm tra…') : a('Kiểm tra lại')}</button>}
      >
        <dl className="divide-y divide-line/70 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[220px_1fr] sm:items-center sm:gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 text-[#dfe0ea]">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title={a('Công nghệ sử dụng')} hint={a('Phiên bản lấy tự động theo thư viện đang cài lúc build.')}>
        <div className="space-y-6">
          {STACK.map(([group, items]) => (
            <div key={group}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted">{a(group)}</h3>
              <ul className="divide-y divide-line/70 rounded-lg border border-line">
                {items.map(([name, pkg, use]) => (
                  <li key={name} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[240px_90px_1fr] sm:items-baseline sm:gap-4">
                    <span className="font-semibold text-white">{name}</span>
                    <span className="font-mono text-[12.5px] text-[#c9bfff]">{pkg && INFO.deps[pkg] ? `v${INFO.deps[pkg]}` : '—'}</span>
                    <span className="text-[#c9cbd8]">{a(use)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card title={a('Tính năng hiện có')} hint={a('Cập nhật đầy đủ theo phiên bản v{v}.', { v: INFO.version })}>
        <div className="grid gap-5 sm:grid-cols-2">
          {FEATURES.map(([group, items]) => (
            <div key={group} className="rounded-lg border border-line/70 bg-[#0b0d16]/40 p-4">
              <h3 className="mb-2.5 font-semibold text-white">{a(group)}</h3>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#c9cbd8] marker:text-pink">{items.map(t => <li key={t}>{a(t)}</li>)}</ul>
            </div>
          ))}
        </div>
      </Card>

      <Card title={a('Lịch sử phiên bản')} hint={a('Mỗi lần nâng cấp lớn sẽ thêm một mục ở đây.')}>
        <ol className="space-y-5">
          {CHANGELOG.map(v => (
            <li key={v.version} className="relative border-l border-line pl-5">
              <i aria-hidden="true" className="absolute -left-[5px] top-1.5 size-2.5 rounded-full bg-gradient-to-br from-pink to-purple" />
              <p className="flex flex-wrap items-baseline gap-x-3"><b className="font-mono text-white">v{v.version}</b><span className="text-xs text-muted">{date(v.date)}</span></p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#c9cbd8] marker:text-muted">{v.items.map(t => <li key={t}>{a(t)}</li>)}</ul>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
