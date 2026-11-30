// Trung tâm Cài đặt tập trung (/admin/cai-dat?tab=...): gom toàn bộ cài đặt trang web, SEO, CV A4, Giao diện,
// Ngôn ngữ, Thông báo & Tích hợp, Dữ liệu / Kho file / Bảo trì, Tài khoản & Hệ thống vào 1 nơi duy nhất.
import { useEffect, useRef, useState } from 'react'
import { supabase, demoMode, configured, uploadPdf } from './supabase.js'
import { useSettingsRow, LoadError } from './settingsRow.jsx'
import { mergeHero, DEFAULT_HERO } from './HeroVisual.jsx'
import { ImageField } from './HeroAdmin.jsx'
import BrandAdmin from './BrandAdmin.jsx'
import SeasonAdmin from './SeasonAdmin.jsx'
import LangPage, { LangTabs, EnEditor, missingOf } from './LangAdmin.jsx'
import NotifyAdmin from './NotifyAdmin.jsx'
import AutoPostAdmin from './AutoPostAdmin.jsx'
import BackupAdmin from './BackupAdmin.jsx'
import AccountAdmin from './AccountAdmin.jsx'
import VersionAdmin from './VersionAdmin.jsx'
import MediaAdmin from './MediaAdmin.jsx'
import PublishButton from './PublishButton.jsx'
import { ADMIN_LANGS, setAdminLang, useAdminLang, useA } from './adminLang.js'
import { SETTINGS_TR, CTA_TR } from './i18n.js'
import {
  THEME_PRESETS, SITE_TR_FIELDS, CV_TR_FIELDS, SECTION_TR_FIELDS, MAINT_TR_FIELDS,
  mergeSite, applyThemeColors, safePdfName,
} from './siteConfig.js'

const grad = 'bg-gradient-to-r from-pink to-purple'
const input = 'w-full rounded-lg border border-line bg-[#0b0d16] px-3 py-2.5 text-sm outline-none transition focus:border-purple focus:ring-2 focus:ring-purple/25'
const btn = 'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition disabled:opacity-50'
const ghost = `${btn} border border-line text-[#c9cbd8] hover:border-[#3a3f5a] hover:bg-white/5 hover:text-white`

export const SETTINGS_TABS = [
  ['general', 'Chung & Liên hệ', 'sliders', 'Thông tin liên hệ, chân trang, mạng xã hội, menu footer & form liên hệ'],
  ['seo', 'SEO & Danh tính', 'globe', 'Tên trang, chức danh, mô tả Google, ảnh chia sẻ OG & chỉ mục tìm kiếm'],
  ['cv', 'CV & Hồ sơ PDF', 'doc', 'File PDF tải về, tên file, đầu trang /cv khổ A4, ẩn/hiện mục & Học vấn'],
  ['appearance', 'Giao diện & Hiệu ứng', 'image', 'Bảng màu chủ đạo, thương hiệu, bố cục, nút nổi, con trỏ & hiệu ứng mùa'],
  ['lang', 'Ngôn ngữ & Dịch', 'globe', 'Ngôn ngữ mặc định trang chủ, ngôn ngữ Admin, tiến độ dịch & MyMemory'],
  ['integrations', 'Thông báo & Tích hợp', 'bell', 'Âm thanh, Web Push, Email Resend, đăng bài Easy AI & Xuất bản Vercel'],
  ['data', 'Dữ liệu & Bảo trì', 'download', 'Sao lưu JSON, kho file upload, bộ đếm lượt xem & chế độ bảo trì'],
  ['system', 'Tài khoản & Hệ thống', 'badge', 'Hồ sơ Admin, mật khẩu, bảo mật 2 bước (2FA), trạng thái kết nối & phiên bản'],
]

function Toggle({ on, onClick, label, small }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick}
      className={`relative flex-none rounded-full transition ${small ? 'h-5 w-9' : 'h-6 w-11'} ${on ? grad : 'bg-[#2a2e45]'}`}>
      <i className={`absolute top-0.5 rounded-full bg-white shadow transition-all ${small ? 'size-4' : 'size-5'} ${on ? (small ? 'left-[18px]' : 'left-[22px]') : 'left-0.5'}`} />
    </button>
  )
}

function SubNav({ items, value, onChange }) {
  const a = useA()
  return (
    <div role="tablist" className="mb-5 flex flex-wrap gap-2 border-b border-line pb-3">
      {items.map(([k, label]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${value === k ? 'border-purple bg-purple/20 text-white' : 'border-line text-muted hover:border-[#3a3f5a] hover:text-white'}`}>
          {a(label)}
        </button>
      ))}
    </div>
  )
}

function StickySave({ dirty, busy, onSave, label = 'Lưu thay đổi' }) {
  const a = useA()
  return (
    <div className={`sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-[0_10px_40px_#00000080] backdrop-blur transition ${dirty ? 'border-purple/50 bg-[#141728]/95' : 'border-line bg-card/90'}`}>
      <span className="text-sm text-muted">{dirty ? a('Có thay đổi chưa lưu') : a('Mọi thay đổi đã được lưu')}</span>
      <button type={onSave ? 'button' : 'submit'} onClick={onSave} disabled={busy || !dirty} className={`${btn} ${grad}`}>{busy ? a('Đang lưu…') : a(label)}</button>
    </div>
  )
}

const cleanObj = (en, fields) => {
  const out = {}
  fields.forEach(([k]) => {
    const v = String(en?.[k] ?? '').trim()
    if (v) out[k] = v
  })
  return out
}

// Trích mã xác minh Google nếu người dùng dán cả thẻ <meta name="google-site-verification" content="..." />
const parseGoogleVerify = raw => {
  const s = String(raw || '').trim()
  const m = s.match(/content=["']([^"']+)["']/i)
  return (m ? m[1] : s).replace(/[<>"'\s]/g, '').slice(0, 120)
}

/* ==================== TAB 1: CHUNG & LIÊN HỆ ==================== */
const GENERAL_GROUPS = [
  ['Giới thiệu', 'Hiện ở cột đầu tiên của footer và phần thông tin chung.', [
    ['footer_tagline', 'Giới thiệu ngắn', 'textarea'],
    ['availability', 'Trạng thái (VD: QA Manual Tester · Easy AI)', 'text'],
  ]],
  ['Liên hệ', 'Email và SĐT dùng cho khối Liên hệ, chân trang và trang CV online.', [
    ['email', 'Email', 'text'], ['phone', 'Số điện thoại', 'text'],
    ['address', 'Địa chỉ / khu vực', 'text'], ['working_hours', 'Giờ làm việc', 'text'],
  ]],
  ['Cuối trang', 'Dòng nhỏ ở đáy trang.', [
    ['copyright', 'Dòng bản quyền', 'text'], ['footer_note', 'Ghi chú cuối trang', 'text'],
  ]],
]

const CONTACT_SEC_TR = [
  ['contact_title', 'Tiêu đề khối Liên hệ', 'text'],
  ['contact_text', 'Mô tả bên trái khối Liên hệ', 'textarea'],
  ['contact_done', 'Lời cảm ơn sau khi khách gửi tin nhắn', 'textarea'],
]

function GeneralTab({ toast, renderManager }) {
  const a = useA()
  const [sub, setSub] = useState('info')
  const [form, setForm] = useState(null)
  const [site, setSite] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formLang, setFormLang] = useState('vi')
  const { err, retry, save: saveRow } = useSettingsRow(toast, full => {
    setForm({ ...full, hidden: full.hidden || [] })
    setSite(mergeSite(full))
  })

  if (sub === 'socials') return <><SubNav items={[['info', 'Thông tin & Liên hệ'], ['socials', 'Mạng xã hội'], ['footer_links', 'Menu Footer']]} value={sub} onChange={setSub} />{renderManager('socials')}</>
  if (sub === 'footer_links') return <><SubNav items={[['info', 'Thông tin & Liên hệ'], ['socials', 'Mạng xã hội'], ['footer_links', 'Menu Footer']]} value={sub} onChange={setSub} />{renderManager('footer_links')}</>

  if (err) return <LoadError err={err} onRetry={retry} />
  if (!form || !site) return <p className="text-muted">{a('Đang tải…')}</p>

  const setF = patch => { setDirty(true); setForm(f => ({ ...f, ...patch })) }
  const setS = patch => { setDirty(true); setSite(s => ({ ...s, ...patch })) }

  const save = async e => {
    e.preventDefault(); setBusy(true)
    const nextSite = {
      ...site,
      en: {
        ...site.en,
        sections: { ...site.en.sections, ...cleanObj(site.en?.sections, CONTACT_SEC_TR) },
      },
    }
    const hero = {
      ...(form.hero || {}),
      site: nextSite,
      en: {
        ...(form.hero?.en || {}),
        post_cta: cleanObj(form.hero?.en?.post_cta, CTA_TR.map(([p, l, t]) => [p.split('.')[1], l, t])),
      },
    }
    const { error } = await saveRow({ ...form, en: cleanObj(form.en, SETTINGS_TR), hero })
    setBusy(false)
    if (error) return toast(error.message, 'error')
    setForm(f => ({ ...f, hero }))
    setDirty(false); toast(a('Đã lưu thông tin chung & liên hệ'))
  }

  const hh = mergeHero(form.hero)
  const miss = missingOf(SETTINGS_TR, form, form.en || {}) + missingOf(CTA_TR, hh, hh.en) + missingOf(CONTACT_SEC_TR, site.sections, site.en?.sections || {})

  return (
    <div>
      <SubNav items={[['info', 'Thông tin & Liên hệ'], ['socials', 'Mạng xã hội'], ['footer_links', 'Menu Footer']]} value={sub} onChange={setSub} />
      <form onSubmit={save} className="space-y-5 pb-24">
        <LangTabs value={formLang} onChange={setFormLang} missing={miss} />
        {formLang === 'en' ? (
          <>
            <section className="rounded-xl border border-line bg-card">
              <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Giới thiệu, liên hệ, cuối trang · English')}</h2><p className="text-xs text-muted">{a('Email, số điện thoại, link giữ nguyên nên không cần dịch.')}</p></header>
              <div className="p-5"><EnEditor idPrefix="en-s" fields={SETTINGS_TR} base={form} en={form.en || {}} toast={toast} onChange={en => setF({ en })} /></div>
            </section>
            <section className="rounded-xl border border-line bg-card">
              <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Khối Liên hệ trang chủ · English')}</h2></header>
              <div className="p-5"><EnEditor idPrefix="en-ctsec" fields={CONTACT_SEC_TR} base={site.sections} en={site.en?.sections || {}} toast={toast} onChange={secEn => setS({ en: { ...site.en, sections: { ...site.en.sections, ...secEn } } })} /></div>
            </section>
            <section className="rounded-xl border border-line bg-card">
              <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Khối kêu gọi cuối bài viết · English')}</h2></header>
              <div className="p-5"><EnEditor idPrefix="en-cta" fields={CTA_TR} base={hh} en={hh.en} toast={toast} onChange={en => setF({ hero: { ...(form.hero || {}), en } })} /></div>
            </section>
          </>
        ) : (
          <>
            {GENERAL_GROUPS.map(([title, hint, fields]) => (
              <section key={title} className="rounded-xl border border-line bg-card">
                <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a(title)}</h2><p className="text-xs text-muted">{a(hint)}</p></header>
                <div className="space-y-5 p-5">
                  {fields.map(([k, lab, type]) => {
                    const hidden = (form.hidden || []).includes(k)
                    const flip = () => { const h = new Set(form.hidden || []); hidden ? h.delete(k) : h.add(k); setF({ hidden: [...h] }) }
                    return (
                      <div key={k}>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          <label htmlFor={`s-${k}`} className={`text-xs font-medium ${hidden ? 'text-muted/60' : 'text-muted'}`}>{a(lab)}</label>
                          <span className="flex items-center gap-2 text-xs text-muted">{hidden ? a('Đang ẩn') : a('Hiển thị')}<Toggle small on={!hidden} label={a('Hiển thị {name}', { name: a(lab) })} onClick={flip} /></span>
                        </div>
                        <div className={hidden ? 'opacity-50' : ''}>
                          {type === 'textarea'
                            ? <textarea id={`s-${k}`} rows={3} className={input} value={form[k] ?? ''} onChange={e => setF({ [k]: e.target.value })} />
                            : <input id={`s-${k}`} className={input} value={form[k] ?? ''} onChange={e => setF({ [k]: e.target.value })} />}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}

            <section className="rounded-xl border border-line bg-card">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div><h2 className="font-semibold">{a('Khối Liên hệ trên trang chủ')}</h2><p className="text-xs text-muted">{a('Tùy chỉnh chữ bên trái khối Liên hệ và bật/tắt form gửi tin nhắn (để trống ô chữ = dùng câu mặc định).')}</p></div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span>{site.ui.contact_form !== false ? a('Đang bật Form tin nhắn') : a('Chỉ hiện thông tin liên hệ')}</span>
                  <Toggle small on={site.ui.contact_form !== false} label={a('Bật form gửi tin nhắn')} onClick={() => setS({ ui: { ...site.ui, contact_form: site.ui.contact_form === false } })} />
                </div>
              </header>
              <div className="space-y-4 p-5">
                <div>
                  <label htmlFor="s-ct-title" className="mb-1.5 block text-xs font-medium text-muted">{a('Tiêu đề khối Liên hệ')}</label>
                  <input id="s-ct-title" className={input} placeholder={a('Cần một tester cẩn thận cho sản phẩm của bạn?')} value={site.sections.contact_title || ''} onChange={e => setS({ sections: { ...site.sections, contact_title: e.target.value } })} />
                </div>
                <div>
                  <label htmlFor="s-ct-text" className="mb-1.5 block text-xs font-medium text-muted">{a('Đoạn dẫn bên trái')}</label>
                  <textarea id="s-ct-text" rows={2} className={input} placeholder={a('Gửi vài dòng mô tả là đủ, không cần tài liệu chỉn chu…')} value={site.sections.contact_text || ''} onChange={e => setS({ sections: { ...site.sections, contact_text: e.target.value } })} />
                </div>
                <div>
                  <label htmlFor="s-ct-done" className="mb-1.5 block text-xs font-medium text-muted">{a('Lời cảm ơn sau khi khách gửi form')}</label>
                  <input id="s-ct-done" className={input} placeholder={a('Cảm ơn bạn. Mình sẽ phản hồi qua email sớm nhất có thể.')} value={site.sections.contact_done || ''} onChange={e => setS({ sections: { ...site.sections, contact_done: e.target.value } })} />
                </div>
              </div>
            </section>

            {(() => {
              const c = hh.post_cta
              const setC = patch => setF({ hero: { ...(form.hero || {}), post_cta: { ...c, ...patch } } })
              return (
                <section className="rounded-xl border border-line bg-card">
                  <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                    <div><h2 className="font-semibold">{a('Khối kêu gọi cuối bài viết')}</h2><p className="text-xs text-muted">{a('Hiện ở cuối mỗi bài Blog, dẫn người đọc liên hệ với bạn.')}</p></div>
                    <Toggle small on={c.show !== false} label={a('Hiện khối kêu gọi')} onClick={() => setC({ show: c.show === false })} />
                  </header>
                  <div className={`space-y-4 p-5 ${c.show === false ? 'opacity-50' : ''}`}>
                    <div><label htmlFor="cta-title" className="mb-1.5 block text-xs font-medium text-muted">{a('Tiêu đề')}</label><input id="cta-title" className={input} value={c.title || ''} onChange={e => setC({ title: e.target.value })} /></div>
                    <div><label htmlFor="cta-text" className="mb-1.5 block text-xs font-medium text-muted">{a('Mô tả ngắn')}</label><textarea id="cta-text" rows={2} className={input} value={c.text || ''} onChange={e => setC({ text: e.target.value })} /></div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div><label htmlFor="cta-button" className="mb-1.5 block text-xs font-medium text-muted">{a('Chữ trên nút')}</label><input id="cta-button" className={input} value={c.button || ''} onChange={e => setC({ button: e.target.value })} /></div>
                      <div><label htmlFor="cta-link" className="mb-1.5 block text-xs font-medium text-muted">{a('Nút dẫn tới (VD /#contact, mailto:..., https://zalo.me/...)')}</label><input id="cta-link" className={input} value={c.link || ''} onChange={e => setC({ link: e.target.value })} /></div>
                    </div>
                    <button type="button" onClick={() => setC({ ...DEFAULT_HERO.post_cta })} className="text-xs text-muted hover:text-white">{a('Về mặc định')}</button>
                  </div>
                </section>
              )
            })()}
          </>
        )}
        <StickySave dirty={dirty} busy={busy} />
      </form>
    </div>
  )
}

/* ==================== TAB 2: SEO & DANH TÍNH ==================== */
function SeoTab({ toast }) {
  const a = useA()
  const [row, setRow] = useState(null)
  const [site, setSite] = useState(null)
  const [lang, setLang] = useState('vi')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const { err, retry, save: saveRow } = useSettingsRow(toast, full => { setRow(full); setSite(mergeSite(full)) })

  if (err) return <LoadError err={err} onRetry={retry} />
  if (!row || !site) return <p className="text-muted">{a('Đang tải…')}</p>

  const set = patch => { setDirty(true); setSite(s => ({ ...s, ...patch })) }
  const save = async e => {
    e.preventDefault(); setBusy(true)
    const nextSite = { ...site, google_verify: parseGoogleVerify(site.google_verify) }
    const hero = { ...(row.hero || {}), site: nextSite }
    const { error } = await saveRow({ hero })
    setBusy(false)
    if (error) return toast(error.message, 'error')
    setRow(r => ({ ...r, hero })); setSite(nextSite); setDirty(false)
    toast(a('Đã lưu cài đặt SEO & Danh tính'))
  }

  const hh = mergeHero(row.hero)
  const previewTitle = `${site.site_name || 'Công Minh'} — ${site.role || 'QA Manual Tester'}`
  const previewDesc = (site.seo_desc || hh.lead || row.footer_tagline || '').slice(0, 160)
  const origin = typeof location !== 'undefined' ? location.origin : 'https://congminh-qa.vercel.app'

  return (
    <form onSubmit={save} className="space-y-5 pb-24">
      <LangTabs value={lang} onChange={setLang} missing={missingOf(SITE_TR_FIELDS, site, site.en || {})} />

      {lang === 'en' ? (
        <section className="rounded-xl border border-line bg-card">
          <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Danh tính & Mô tả SEO · English')}</h2></header>
          <div className="p-5"><EnEditor idPrefix="en-seo" fields={SITE_TR_FIELDS} base={site} en={site.en || {}} toast={toast} onChange={en => set({ en: { ...site.en, ...en } })} /></div>
        </section>
      ) : (
        <>
          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4">
              <h2 className="font-semibold">{a('Danh tính trang & Tiêu đề SEO')}</h2>
              <p className="text-xs text-muted">{a('Dùng trên tiêu đề tab trình duyệt, thẻ chia sẻ mạng xã hội (Facebook, Zalo, LinkedIn) và dữ liệu cấu trúc Google JSON-LD.')}</p>
            </header>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <label htmlFor="seo-site-name" className="mb-1.5 block text-xs font-medium text-muted">{a('Tên trang ngắn (hiện sau dấu — ở mọi tab)')}</label>
                <input id="seo-site-name" className={input} value={site.site_name} placeholder="Công Minh" onChange={e => set({ site_name: e.target.value })} />
              </div>
              <div>
                <label htmlFor="seo-owner" className="mb-1.5 block text-xs font-medium text-muted">{a('Họ và tên đầy đủ (tác giả & Schema Person)')}</label>
                <input id="seo-owner" className={input} value={site.owner_name} placeholder="Nguyễn Hà Công Minh" onChange={e => set({ owner_name: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="seo-role" className="mb-1.5 block text-xs font-medium text-muted">{a('Chức danh chính (tiêu đề trang chủ: Tên trang — Chức danh)')}</label>
                <input id="seo-role" className={input} value={site.role} placeholder="QA Manual Tester & Project Coordinator" onChange={e => set({ role: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="seo-desc" className="mb-1.5 block text-xs font-medium text-muted">{a('Mô tả SEO mặc định của trang chủ (tối đa ~160 ký tự; để trống = tự lấy đoạn giới thiệu ở Đầu trang)')}</label>
                <textarea id="seo-desc" rows={3} className={input} maxLength={220} value={site.seo_desc} placeholder={hh.lead} onChange={e => set({ seo_desc: e.target.value })} />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4">
              <h2 className="font-semibold">{a('Ảnh chia sẻ Open Graph & Google Search')}</h2>
              <p className="text-xs text-muted">{a('Mặc định trang tự động vẽ ảnh chia sẻ đẹp theo nội dung (/api/og). Chỉ tải ảnh ở dưới nếu bạn muốn dùng một tấm ảnh cố định riêng cho trang chủ.')}</p>
            </header>
            <div className="space-y-5 p-5">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted">{a('Ảnh chia sẻ trang chủ tùy chỉnh (1200×630 px, để trống = dùng ảnh tự tạo)')}</p>
                <ImageField id="seo-og" wide value={site.og_image} onChange={v => set({ og_image: v })} toast={toast} />
              </div>
              <div>
                <label htmlFor="seo-gsc" className="mb-1.5 block text-xs font-medium text-muted">{a('Mã xác minh Google Search Console (google-site-verification — dán mã hoặc cả thẻ meta đều được)')}</label>
                <input id="seo-gsc" className={`${input} font-mono`} value={site.google_verify} placeholder="VD: dQw4w9WgXcQ..." onChange={e => set({ google_verify: e.target.value })} />
              </div>
              <div className={`flex items-center justify-between gap-4 rounded-xl border p-4 ${site.noindex ? 'border-[#f8d27c]/50 bg-[#f8d27c]/10' : 'border-line'}`}>
                <div>
                  <p className="text-sm font-medium">{a('Chặn công cụ tìm kiếm lập chỉ mục toàn trang (noindex)')}</p>
                  <p className="text-xs text-muted">{site.noindex ? a('Đang bật: Google sẽ KHÔNG hiển thị trang của bạn trên kết quả tìm kiếm.') : a('Đang tắt (khuyên dùng): cho phép Google lập chỉ mục trang chủ, dự án và blog.')}</p>
                </div>
                <Toggle on={site.noindex} label={a('Chặn Google lập chỉ mục')} onClick={() => set({ noindex: !site.noindex })} />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card p-5">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[1.5px] text-muted">{a('Xem trước trên Google')}</p>
            <div className="max-w-[600px] rounded-xl border border-line bg-[#0b0d16] p-4">
              <p className="truncate text-xs text-[#9aa0a6]">{origin}</p>
              <p className="mt-1 truncate text-lg font-medium text-[#8ab4f8]">{previewTitle}</p>
              <p className="mt-1 line-clamp-2 text-sm leading-snug text-[#bdc1c6]">{previewDesc}</p>
            </div>
          </section>
        </>
      )}
      <StickySave dirty={dirty} busy={busy} />
    </form>
  )
}

/* ==================== TAB 3: CV & HỒ SƠ PDF ==================== */
function PdfUploader({ id, label, fileUrl, fileName, downloadName, onFile, onDownloadName, toast }) {
  const a = useA()
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [linkMode, setLinkMode] = useState(false)
  const take = async f => {
    if (!f) return
    setBusy(true)
    try { onFile(await uploadPdf(f), f.name); toast(a('Đã tải file PDF lên, nhớ bấm Lưu thay đổi')) } catch (e) { toast(e.message, 'error') }
    setBusy(false); if (ref.current) ref.current.value = ''
  }
  return (
    <div className="space-y-2 rounded-xl border border-line bg-[#0b0d16]/60 p-4">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-9 flex-none place-items-center rounded-lg bg-pink/15 font-mono text-[10px] font-bold text-pink">PDF</span>
        <span className="min-w-0 flex-1 truncate text-xs text-[#dfe0ea]">{fileUrl ? (fileName || fileUrl) : <span className="text-muted">{a('Chưa tải file')}</span>}</span>
        <input ref={ref} id={id} type="file" accept="application/pdf,.pdf" hidden onChange={e => take(e.target.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className={`${btn} ${grad} px-3 py-1.5 text-xs`}>{busy ? a('Đang tải…') : fileUrl ? a('Đổi file') : a('Tải PDF lên')}</button>
        <button type="button" onClick={() => setLinkMode(v => !v)} className={`${ghost} px-2.5 py-1.5 text-xs`}>{a('Dùng link')}</button>
        {fileUrl && <a href={fileUrl} target="_blank" rel="noopener" className={`${ghost} px-2.5 py-1.5 text-xs`}>{a('Xem')} ↗</a>}
        {fileUrl && <button type="button" onClick={() => onFile('', '')} className={`${ghost} px-2.5 py-1.5 text-xs hover:text-red-300`}>{a('Gỡ')}</button>}
      </div>
      {linkMode && <input className={`${input} text-xs`} placeholder="https://drive.google.com/..." value={fileUrl && !fileUrl.startsWith('data:') ? fileUrl : ''} onChange={e => onFile(e.target.value.trim(), '')} />}
      <div className="pt-1">
        <label htmlFor={`${id}-dl`} className="mb-1 block text-[11px] text-muted">{a('Tên file khi nhà tuyển dụng bấm tải về (.pdf)')}</label>
        <input id={`${id}-dl`} className={`${input} py-1.5 font-mono text-xs`} value={downloadName} placeholder="NguyenHaCongMinh-CV.pdf" onChange={e => onDownloadName(e.target.value)} />
      </div>
    </div>
  )
}

function CvTab({ toast }) {
  const a = useA()
  const [row, setRow] = useState(null)
  const [site, setSite] = useState(null)
  const [heroCv, setHeroCv] = useState({ file: '', name: '', file_en: '', name_en: '' })
  const [lang, setLang] = useState('vi')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const { err, retry, save: saveRow } = useSettingsRow(toast, full => {
    setRow(full)
    setSite(mergeSite(full))
    setHeroCv(mergeHero(full.hero).cv)
  })

  if (err) return <LoadError err={err} onRetry={retry} />
  if (!row || !site) return <p className="text-muted">{a('Đang tải…')}</p>

  const cvCfg = site.cv
  const setCv = patch => { setDirty(true); setSite(s => ({ ...s, cv: { ...s.cv, ...patch } })) }
  const setHCv = patch => { setDirty(true); setHeroCv(c => ({ ...c, ...patch })) }
  const setEdu = (i, patch) => setCv({ education: cvCfg.education.map((ed, j) => (j === i ? { ...ed, ...patch } : ed)) })
  const addEdu = () => setCv({ education: [...cvCfg.education, { school: '', degree: '', period: '', note: '', school_en: '', degree_en: '', period_en: '', note_en: '' }] })
  const delEdu = i => setCv({ education: cvCfg.education.filter((_, j) => j !== i) })

  const save = async e => {
    e.preventDefault(); setBusy(true)
    const cleanSite = {
      ...site,
      cv: {
        ...cvCfg,
        download_name: safePdfName(cvCfg.download_name, 'NguyenHaCongMinh-CV.pdf'),
        download_name_en: safePdfName(cvCfg.download_name_en, 'NguyenHaCongMinh-CV-EN.pdf'),
      },
    }
    const hero = { ...(row.hero || {}), cv: heroCv, site: cleanSite }
    const { error } = await saveRow({ hero })
    setBusy(false)
    if (error) return toast(error.message, 'error')
    setRow(r => ({ ...r, hero })); setSite(cleanSite); setDirty(false)
    toast(a('Đã lưu cài đặt CV & Hồ sơ PDF'))
  }

  const CV_TOGGLES = [
    ['show_avatar', 'Ảnh đại diện tròn ở góc trái đầu CV'],
    ['show_about', 'Mục Giới thiệu bản thân & trạng thái nhận việc'],
    ['show_education', 'Mục Học vấn & Ngoại ngữ (khối riêng trên CV)'],
    ['show_skills', 'Mục Kỹ năng'],
    ['show_exp', 'Mục Kinh nghiệm làm việc'],
    ['show_projects', 'Mục Dự án đã tham gia'],
    ['show_bugs', 'Mục Bug report mẫu'],
  ]

  return (
    <form onSubmit={save} className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LangTabs value={lang} onChange={setLang} missing={missingOf(CV_TR_FIELDS, cvCfg, site.en?.cv || {})} />
        <a href="/cv" target="_blank" rel="noreferrer" className={ghost}>{a('Mở xem trang /cv')} ↗</a>
      </div>

      {lang === 'en' ? (
        <>
          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Tiêu đề tờ CV online (/cv) · English')}</h2></header>
            <div className="p-5"><EnEditor idPrefix="en-cv" fields={CV_TR_FIELDS} base={cvCfg} en={site.en?.cv || {}} toast={toast} onChange={enCv => { setDirty(true); setSite(s => ({ ...s, en: { ...s.en, cv: { ...s.en.cv, ...enCv } } })) }} /></div>
          </section>
          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Học vấn trên /cv · English')}</h2></header>
            <div className="space-y-4 p-5">
              {cvCfg.education.map((ed, i) => (
                <div key={i} className="grid gap-3 rounded-xl border border-line bg-[#0b0d16]/60 p-4 sm:grid-cols-2">
                  <div><label className="mb-1 block text-xs text-muted">{a('Trường (English)')}</label><input className={input} placeholder={ed.school} value={ed.school_en || ''} onChange={e => setEdu(i, { school_en: e.target.value })} /></div>
                  <div><label className="mb-1 block text-xs text-muted">{a('Thời gian')}</label><input className={input} placeholder={ed.period} value={ed.period_en || ''} onChange={e => setEdu(i, { period_en: e.target.value })} /></div>
                  <div><label className="mb-1 block text-xs text-muted">{a('Ngành / Bằng cấp (English)')}</label><input className={input} placeholder={ed.degree} value={ed.degree_en || ''} onChange={e => setEdu(i, { degree_en: e.target.value })} /></div>
                  <div><label className="mb-1 block text-xs text-muted">{a('Ghi chú thêm (English)')}</label><input className={input} placeholder={ed.note} value={ed.note_en || ''} onChange={e => setEdu(i, { note_en: e.target.value })} /></div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4">
              <h2 className="font-semibold">{a('File PDF cho nút “Tải CV”')}</h2>
              <p className="text-xs text-muted">{a('Dùng chung cho nút Tải CV ở đầu trang chủ, chân trang và đầu trang /cv. Bản English để trống sẽ tự dùng file Tiếng Việt.')}</p>
            </header>
            <div className="grid gap-4 p-5 lg:grid-cols-2">
              <PdfUploader id="cv-pdf-vi" label={a('Bản Tiếng Việt (mặc định)')} fileUrl={heroCv.file} fileName={heroCv.name} downloadName={cvCfg.download_name}
                onFile={(file, name) => setHCv({ file, name })} onDownloadName={v => setCv({ download_name: v })} toast={toast} />
              <PdfUploader id="cv-pdf-en" label={a('Bản English (khi khách xem EN)')} fileUrl={heroCv.file_en} fileName={heroCv.name_en} downloadName={cvCfg.download_name_en}
                onFile={(file_en, name_en) => setHCv({ file_en, name_en })} onDownloadName={v => setCv({ download_name_en: v })} toast={toast} />
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4">
              <h2 className="font-semibold">{a('Thông tin đầu tờ CV online (/cv khổ A4)')}</h2>
              <p className="text-xs text-muted">{a('Hiển thị nổi bật trên đầu trang /cv khi xem online hoặc bấm In / Lưu PDF.')}</p>
            </header>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <label htmlFor="cv-fullname" className="mb-1.5 block text-xs font-medium text-muted">{a('Họ và tên đầy đủ trên CV')}</label>
                <input id="cv-fullname" className={input} value={cvCfg.full_name} placeholder="Nguyễn Hà Công Minh" onChange={e => setCv({ full_name: e.target.value })} />
              </div>
              <div>
                <label htmlFor="cv-role" className="mb-1.5 block text-xs font-medium text-muted">{a('Chức danh trên CV')}</label>
                <input id="cv-role" className={input} value={cvCfg.role} placeholder="QA Manual Tester & Project Coordinator" onChange={e => setCv({ role: e.target.value })} />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div><h2 className="font-semibold">{a('Mục Học vấn trên tờ /cv')}</h2><p className="text-xs text-muted">{a('Hiển thị khối Học vấn chuẩn CV A4 (đổi sang tab English ở trên để nhập bản tiếng Anh).')}</p></div>
              <button type="button" onClick={addEdu} className={`${ghost} px-3 py-1.5 text-xs`}>{a('+ Thêm dòng học vấn')}</button>
            </header>
            <div className="space-y-4 p-5">
              {!cvCfg.education.length && <p className="text-sm text-muted">{a('Chưa có mục học vấn nào.')}</p>}
              {cvCfg.education.map((ed, i) => (
                <div key={i} className="space-y-3 rounded-xl border border-line bg-[#0b0d16]/60 p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                    <div><label className="mb-1 block text-xs text-muted">{a('Trường / Tổ chức đào tạo')}</label><input className={input} value={ed.school} placeholder="Trường Đại học Công nghiệp TP.HCM (IUH)" onChange={e => setEdu(i, { school: e.target.value })} /></div>
                    <div><label className="mb-1 block text-xs text-muted">{a('Thời gian')}</label><input className={input} value={ed.period} placeholder="10/2020 – 09/2025" onChange={e => setEdu(i, { period: e.target.value })} /></div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label className="mb-1 block text-xs text-muted">{a('Ngành học / Bằng cấp')}</label><input className={input} value={ed.degree} placeholder="Cử nhân ngành Hệ thống Thông tin" onChange={e => setEdu(i, { degree: e.target.value })} /></div>
                    <div><label className="mb-1 block text-xs text-muted">{a('Ghi chú thêm (GPA, TOEIC, giải thưởng…)')}</label><input className={input} value={ed.note} placeholder="Tiếng Anh: TOEIC 500" onChange={e => setEdu(i, { note: e.target.value })} /></div>
                  </div>
                  <div className="flex justify-end">
                    <button type="button" onClick={() => delEdu(i)} className="text-xs text-muted hover:text-red-300">{a('Xóa dòng này')}</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Các phần hiển thị trên tờ /cv')}</h2><p className="text-xs text-muted">{a('Tắt bớt các phần không muốn in ra trên tờ CV A4 (không ảnh hưởng tới trang chủ).')}</p></header>
            <ul>
              {CV_TOGGLES.map(([k, lab]) => (
                <li key={k} className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5 last:border-0">
                  <span className="text-sm">{a(lab)}</span>
                  <Toggle on={cvCfg[k] !== false} label={a(lab)} onClick={() => setCv({ [k]: cvCfg[k] === false })} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <StickySave dirty={dirty} busy={busy} />
    </form>
  )
}

/* ==================== TAB 4: GIAO DIỆN & HIỆU ỨNG ==================== */
const HOME_SEC_TR = SECTION_TR_FIELDS.filter(([k]) => !k.startsWith('contact_'))

function ThemeAndUiPanel({ toast, go }) {
  const a = useA()
  const [row, setRow] = useState(null)
  const [site, setSite] = useState(null)
  const [lang, setLang] = useState('vi')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const { err, retry, save: saveRow } = useSettingsRow(toast, full => { setRow(full); setSite(mergeSite(full)) })

  if (err) return <LoadError err={err} onRetry={retry} />
  if (!row || !site) return <p className="text-muted">{a('Đang tải…')}</p>

  const ui = site.ui
  const setUi = patch => {
    setDirty(true)
    setSite(s => {
      const nextUi = { ...s.ui, ...patch }
      const p = THEME_PRESETS.find(x => x[0] === nextUi.theme)
      if (p && p[0] !== 'custom') { nextUi.pink = p[2]; nextUi.purple = p[3] }
      applyThemeColors(nextUi)
      return { ...s, ui: nextUi }
    })
  }
  const setSec = patch => { setDirty(true); setSite(s => ({ ...s, sections: { ...s.sections, ...patch } })) }

  const save = async e => {
    e.preventDefault(); setBusy(true)
    const hero = { ...(row.hero || {}), site }
    const { error } = await saveRow({ hero })
    setBusy(false)
    if (error) return toast(error.message, 'error')
    setRow(r => ({ ...r, hero })); setDirty(false)
    toast(a('Đã lưu cài đặt giao diện'))
  }

  return (
    <form onSubmit={save} className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LangTabs value={lang} onChange={setLang} missing={missingOf(HOME_SEC_TR, site.sections, site.en?.sections || {})} />
        <button type="button" onClick={() => go('hero')} className={ghost}>{a('Chỉnh Đầu trang (Hero)')} →</button>
      </div>

      {lang === 'en' ? (
        <section className="rounded-xl border border-line bg-card">
          <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Tiêu đề các mục & Nút liên hệ nhanh · English')}</h2></header>
          <div className="space-y-5 p-5">
            <div>
              <label htmlFor="en-qc-label" className="mb-1.5 block text-xs font-medium text-muted">{a('Nhãn nút liên hệ nhanh nổi góc màn hình · English')}</label>
              <input id="en-qc-label" className={input} placeholder={ui.quick_contact.label || 'Chat on Zalo'} value={ui.quick_contact.label_en || ''} onChange={e => setUi({ quick_contact: { ...ui.quick_contact, label_en: e.target.value } })} />
            </div>
            <EnEditor idPrefix="en-hsec" fields={HOME_SEC_TR} base={site.sections} en={site.en?.sections || {}} toast={toast} onChange={secEn => { setDirty(true); setSite(s => ({ ...s, en: { ...s.en, sections: { ...s.en.sections, ...secEn } } })) }} />
          </div>
        </section>
      ) : (
        <>
          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4">
              <h2 className="font-semibold">{a('Bảng màu chủ đạo (Theme Accent)')}</h2>
              <p className="text-xs text-muted">{a('Đổi màu gradient nút bấm, nhãn mục, viền sáng và ánh nền của toàn bộ trang web. Bấm vào để xem thử ngay.')}</p>
            </header>
            <div className="space-y-4 p-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {THEME_PRESETS.map(([k, name, c1, c2]) => {
                  const on = ui.theme === k
                  const p1 = c1 || ui.pink, p2 = c2 || ui.purple
                  return (
                    <button key={k} type="button" onClick={() => setUi({ theme: k })} aria-pressed={on}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${on ? 'border-purple bg-purple/15 shadow-[0_0_0_2px_#6650ff44]' : 'border-line bg-[#0b0d16]/50 hover:border-[#3a3f5a]'}`}>
                      <span className="size-9 flex-none rounded-lg shadow-inner" style={{ background: `linear-gradient(135deg, ${p1}, ${p2})` }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{a(name)}</span>
                        <span className="block font-mono text-[11px] text-muted">{p1} → {p2}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
              {ui.theme === 'custom' && (
                <div className="grid gap-4 rounded-xl border border-line bg-[#0b0d16] p-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="th-pink" className="mb-1.5 block text-xs font-medium text-muted">{a('Màu nhấn 1 (Hồng / Sáng)')}</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={ui.pink} onChange={e => setUi({ pink: e.target.value })} className="h-10 w-12 cursor-pointer rounded border border-line bg-transparent p-1" />
                      <input id="th-pink" className={`${input} font-mono uppercase`} maxLength={7} value={ui.pink} onChange={e => setUi({ pink: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="th-purple" className="mb-1.5 block text-xs font-medium text-muted">{a('Màu nhấn 2 (Tím / Đậm)')}</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={ui.purple} onChange={e => setUi({ purple: e.target.value })} className="h-10 w-12 cursor-pointer rounded border border-line bg-transparent p-1" />
                      <input id="th-purple" className={`${input} font-mono uppercase`} maxLength={7} value={ui.purple} onChange={e => setUi({ purple: e.target.value })} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Thanh tiện ích & Nút nổi góc màn hình')}</h2></header>
            <div className="divide-y divide-line">
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div><p className="text-sm font-medium">{a('Thanh tiến độ đọc ở mép dưới menu')}</p><p className="text-xs text-muted">{a('Vạch màu chạy dọc thanh menu theo vị trí cuộn trang.')}</p></div>
                <Toggle on={ui.scroll_progress !== false} label={a('Thanh tiến độ đọc')} onClick={() => setUi({ scroll_progress: ui.scroll_progress === false })} />
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div><p className="text-sm font-medium">{a('Nút cuộn nhanh lên đầu trang (Back to top)')}</p><p className="text-xs text-muted">{a('Tự hiện ở góc phải dưới khi khách cuộn xuống sâu.')}</p></div>
                <Toggle on={ui.back_to_top !== false} label={a('Nút lên đầu trang')} onClick={() => setUi({ back_to_top: ui.back_to_top === false })} />
              </div>
              <div className="space-y-3 px-5 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div><p className="text-sm font-medium">{a('Nút liên hệ nhanh nổi góc phải dưới (Zalo / Gọi điện / Email)')}</p><p className="text-xs text-muted">{a('Giúp nhà tuyển dụng nhắn Zalo hoặc gọi ngay chỉ bằng 1 chạm trên điện thoại.')}</p></div>
                  <Toggle on={!!ui.quick_contact.show} label={a('Nút liên hệ nhanh')} onClick={() => setUi({ quick_contact: { ...ui.quick_contact, show: !ui.quick_contact.show } })} />
                </div>
                {ui.quick_contact.show && (
                  <div className="grid gap-3 pt-1 sm:grid-cols-2">
                    <div>
                      <label htmlFor="qc-label" className="mb-1 block text-xs text-muted">{a('Nhãn trên nút (VD: Nhắn Zalo)')}</label>
                      <input id="qc-label" className={input} value={ui.quick_contact.label} placeholder="Nhắn Zalo" onChange={e => setUi({ quick_contact: { ...ui.quick_contact, label: e.target.value } })} />
                    </div>
                    <div>
                      <label htmlFor="qc-url" className="mb-1 block text-xs text-muted">{a('Đường dẫn (https://zalo.me/..., tel:038..., mailto:...)')}</label>
                      <input id="qc-url" className={input} value={ui.quick_contact.url} placeholder="https://zalo.me/0383635430" onChange={e => setUi({ quick_contact: { ...ui.quick_contact, url: e.target.value } })} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4"><h2 className="font-semibold">{a('Hiển thị bài viết Blog')}</h2></header>
            <div className="grid gap-5 p-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-medium text-muted">{a('Số bài Blog hiện trên trang chủ')}</p>
                <div className="flex gap-2">
                  {[3, 6, 9].map(n => (
                    <button key={n} type="button" onClick={() => setUi({ blog_home_count: n })}
                      className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${ui.blog_home_count === n ? 'border-purple bg-purple/20 text-white' : 'border-line text-muted hover:text-white'}`}>{n} {a('bài')}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-muted">{a('Số bài mỗi trang ở /blog')}</p>
                <div className="flex gap-2">
                  {[6, 9, 12].map(n => (
                    <button key={n} type="button" onClick={() => setUi({ blog_per_page: n })}
                      className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${ui.blog_per_page === n ? 'border-purple bg-purple/20 text-white' : 'border-line text-muted hover:text-white'}`}>{n} {a('bài / trang')}</button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <header className="border-b border-line px-5 py-4">
              <h2 className="font-semibold">{a('Tùy chỉnh tiêu đề & câu dẫn các mục trang chủ')}</h2>
              <p className="text-xs text-muted">{a('Để trống sẽ dùng tiêu đề chuẩn mặc định. Nhập chữ vào nếu muốn đổi theo phong cách riêng.')}</p>
            </header>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              {[
                ['skills_title', 'Mục Kỹ năng: Tiêu đề', 'Bộ kỹ năng kiểm thử'],
                ['skills_intro', 'Mục Kỹ năng: Câu dẫn', 'Từ đọc hiểu yêu cầu, viết test case đến báo bug…'],
                ['exp_title', 'Mục Kinh nghiệm: Tiêu đề', 'Kinh nghiệm làm việc'],
                ['exp_intro', 'Mục Kinh nghiệm: Câu dẫn (tùy chọn)', ''],
                ['work_title', 'Mục Dự án: Tiêu đề', 'Dự án đã tham gia'],
                ['work_intro', 'Mục Dự án: Câu dẫn (tùy chọn)', ''],
                ['bugs_title', 'Mục Bug mẫu: Tiêu đề', 'Bug mình đã tìm ra'],
                ['bugs_intro', 'Mục Bug mẫu: Câu dẫn', 'Bug report mẫu viết như khi làm thật…'],
                ['blog_title', 'Mục Blog: Tiêu đề', 'Chia sẻ về QA'],
                ['blog_intro', 'Mục Blog: Câu dẫn (tùy chọn)', ''],
              ].map(([k, lab, ph]) => (
                <div key={k}>
                  <label htmlFor={`sec-${k}`} className="mb-1 block text-xs text-muted">{a(lab)}</label>
                  <input id={`sec-${k}`} className={input} placeholder={a(ph)} value={site.sections[k] || ''} onChange={e => setSec({ [k]: e.target.value })} />
                </div>
              ))}
            </div>
          </section>
        </>
      )}
      <StickySave dirty={dirty} busy={busy} />
    </form>
  )
}

function AppearanceTab({ toast, go, setBrand, LayoutForm, CursorPage, initialSub }) {
  const [sub, setSub] = useState(initialSub || 'theme')
  useEffect(() => { if (initialSub) setSub(initialSub) }, [initialSub])
  const items = [
    ['theme', 'Bảng màu & Hiển thị'],
    ['brand', 'Thương hiệu (Logo / Icon)'],
    ['layout', 'Bố cục ẩn/hiện'],
    ['cursor', 'Hiệu ứng chuột'],
    ['season', 'Hiệu ứng theo mùa'],
  ]
  return (
    <div>
      <SubNav items={items} value={sub} onChange={setSub} />
      {sub === 'theme' && <ThemeAndUiPanel toast={toast} go={go} />}
      {sub === 'brand' && <BrandAdmin toast={toast} onSaved={setBrand} />}
      {sub === 'layout' && <LayoutForm toast={toast} />}
      {sub === 'cursor' && <CursorPage toast={toast} />}
      {sub === 'season' && <SeasonAdmin toast={toast} />}
    </div>
  )
}

/* ==================== TAB 5: NGÔN NGỮ & DỊCH ==================== */
function LangTab({ toast, go }) {
  const a = useA()
  const adminLang = useAdminLang()
  const chooseAdminLang = async l => {
    if (l === adminLang) return
    setAdminLang(l)
    const { error } = await supabase.auth.updateUser({ data: { admin_lang: l } })
    if (error) toast(error.message, 'error')
  }
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-card">
        <header className="border-b border-line px-5 py-4">
          <h2 className="font-semibold">{a('Ngôn ngữ giao diện Admin')}</h2>
          <p className="text-xs text-muted">{a('Đổi ngôn ngữ menu và các nút trong trang quản trị này (lưu theo tài khoản của bạn).')}</p>
        </header>
        <div className="flex flex-wrap gap-2 p-5" role="radiogroup" aria-label={a('Ngôn ngữ trang Admin')}>
          {ADMIN_LANGS.map(([k, label]) => (
            <button key={k} type="button" role="radio" aria-checked={adminLang === k} onClick={() => chooseAdminLang(k)}
              className={`rounded-lg border px-4 py-2 text-sm transition ${adminLang === k ? 'border-purple bg-purple/15 font-semibold text-white' : 'border-line text-muted hover:text-white'}`}>{label}</button>
          ))}
        </div>
      </section>
      <LangPage toast={toast} go={go} />
    </div>
  )
}

/* ==================== TAB 6: THÔNG BÁO & TÍCH HỢP ==================== */
function PublishCard({ toast }) {
  const a = useA()
  const [st, setSt] = useState(null)
  useEffect(() => {
    if (demoMode) return
    supabase.from('publish_state').select('changed_at, published_at').eq('id', 1).maybeSingle()
      .then(({ data }) => setSt(data || null), () => {})
  }, [])
  return (
    <div className="space-y-4 pb-16">
      <section className="rounded-xl border border-line bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">{a('Xuất bản trang tĩnh (Vercel Deploy Hook)')}</h2>
            <p className="mt-1 text-xs text-muted">{a('Mỗi khi sửa nội dung trong Admin, bấm nút Xuất bản để Vercel dựng lại HTML tĩnh mới nhất cho SEO và tốc độ tải tức thì.')}</p>
          </div>
          <PublishButton toast={toast} />
        </div>
        {st ? (
          <dl className="mt-4 grid gap-3 rounded-lg border border-line bg-[#0b0d16] p-4 text-xs sm:grid-cols-2">
            <div><dt className="text-muted">{a('Thay đổi nội dung gần nhất')}</dt><dd className="mt-1 font-mono text-white">{st.changed_at ? new Date(st.changed_at).toLocaleString() : '—'}</dd></div>
            <div><dt className="text-muted">{a('Lần xuất bản gần nhất')}</dt><dd className="mt-1 font-mono text-white">{st.published_at ? new Date(st.published_at).toLocaleString() : '—'}</dd></div>
          </dl>
        ) : (
          <p className="mt-4 rounded-lg border border-line bg-[#0b0d16] p-3 text-xs text-muted">
            {demoMode ? a('Bản demo không dùng Vercel Deploy Hook.') : a('Nếu chưa thấy nút Xuất bản hoạt động, hãy kiểm tra file supabase/migration-xuat-ban.sql và biến VERCEL_DEPLOY_HOOK trong hàm gui-tin-nhan.')}
          </p>
        )}
      </section>
    </div>
  )
}

function IntegrationsTab({ toast, go, live, setNotify, initialSub }) {
  const [sub, setSub] = useState(initialSub || 'notify')
  useEffect(() => { if (initialSub) setSub(initialSub) }, [initialSub])
  return (
    <div>
      <SubNav items={[['notify', 'Thông báo, Email & Push'], ['autopost', 'Đăng bài tự động (Easy AI)'], ['publish', 'Xuất bản Vercel']]} value={sub} onChange={setSub} />
      {sub === 'notify' && <NotifyAdmin toast={toast} onSaved={setNotify} />}
      {sub === 'autopost' && <AutoPostAdmin toast={toast} go={go} live={live} />}
      {sub === 'publish' && <PublishCard toast={toast} />}
    </div>
  )
}

/* ==================== TAB 7: DỮ LIỆU, KHO FILE & BẢO TRÌ ==================== */
const NO_TRACK = 'cm-no-track'
const getNoTrack = () => { try { return localStorage.getItem(NO_TRACK) === '1' } catch { return false } }

function MaintenanceAndStatsPanel({ toast }) {
  const a = useA()
  const [row, setRow] = useState(null)
  const [site, setSite] = useState(null)
  const [lang, setLang] = useState('vi')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [noTrack, setNoTrack] = useState(getNoTrack)
  const [viewTotal, setViewTotal] = useState(null)
  const [confirmClear, setConfirmClear] = useState('')
  const { err, retry, save: saveRow } = useSettingsRow(toast, full => { setRow(full); setSite(mergeSite(full)) })

  const countViews = () => {
    if (demoMode) { setViewTotal(0); return }
    supabase.from('page_views').select('id', { count: 'exact', head: true })
      .then(({ count }) => setViewTotal(count ?? 0), () => setViewTotal(null))
  }
  useEffect(() => { countViews() }, [])

  const toggleNoTrack = () => {
    const next = !noTrack
    try { next ? localStorage.setItem(NO_TRACK, '1') : localStorage.removeItem(NO_TRACK) } catch {}
    setNoTrack(next)
    toast(next ? a('Trình duyệt này sẽ không được tính vào lượt xem') : a('Đã bật lại đếm lượt xem trên trình duyệt này'))
  }

  const clearViews = async mode => {
    if (confirmClear !== mode) return setConfirmClear(mode)
    setConfirmClear(''); setBusy(true)
    const cutoff = mode === 'old' ? new Date(Date.now() - 90 * 864e5).toISOString() : new Date(Date.now() + 864e5).toISOString()
    const q = demoMode ? supabase.from('page_views').delete() : supabase.from('page_views').delete().lt('created_at', cutoff)
    const { error } = await q
    setBusy(false)
    if (error) return toast(error.message, 'error')
    countViews()
    toast(mode === 'old' ? a('Đã xóa lượt xem cũ hơn 90 ngày') : a('Đã đặt lại toàn bộ bộ đếm lượt xem'))
  }

  if (err) return <LoadError err={err} onRetry={retry} />
  if (!row || !site) return <p className="text-muted">{a('Đang tải…')}</p>

  const m = site.maintenance
  const setM = patch => { setDirty(true); setSite(s => ({ ...s, maintenance: { ...s.maintenance, ...patch } })) }

  const save = async e => {
    e.preventDefault(); setBusy(true)
    const hero = { ...(row.hero || {}), site }
    const { error } = await saveRow({ hero })
    setBusy(false)
    if (error) return toast(error.message, 'error')
    setRow(r => ({ ...r, hero })); setDirty(false)
    toast(a('Đã lưu cài đặt bảo trì'))
  }

  return (
    <div className="space-y-6 pb-24">
      <section className="rounded-xl border border-line bg-card">
        <header className="border-b border-line px-5 py-4">
          <h2 className="font-semibold">{a('Quản lý dữ liệu Thống kê lượt xem')}</h2>
          <p className="text-xs text-muted">{a('Kiểm soát việc đếm lượt xem trên máy của bạn và dọn dữ liệu bảng page_views.')}</p>
        </header>
        <div className="divide-y divide-line">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-sm font-medium">{a('Bỏ qua lượt xem từ trình duyệt này')}</p>
              <p className="text-xs text-muted">{a('Tự động bật khi bạn đăng nhập Admin để tránh tự cộng lượt xem của chính mình.')}</p>
            </div>
            <Toggle on={noTrack} label={a('Bỏ qua trình duyệt này')} onClick={toggleNoTrack} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-sm font-medium">{a('Dọn lịch sử lượt xem')}</p>
              <p className="text-xs text-muted">{viewTotal == null ? a('Bảng page_views trên Supabase.') : a('Hiện đang lưu {n} dòng lượt xem.', { n: viewTotal })}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {confirmClear ? (
                <>
                  <span className="text-xs text-[#f8d27c]">{confirmClear === 'old' ? a('Xóa lượt xem > 90 ngày?') : a('Xóa TOÀN BỘ lượt xem?')}</span>
                  <button type="button" disabled={busy} onClick={() => clearViews(confirmClear)} className={`${btn} bg-red-500 px-3 py-1.5 text-xs text-white hover:bg-red-600`}>{a('Xác nhận xóa')}</button>
                  <button type="button" onClick={() => setConfirmClear('')} className={`${ghost} px-3 py-1.5 text-xs`}>{a('Hủy')}</button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => clearViews('old')} className={`${ghost} text-xs`}>{a('Xóa cũ hơn 90 ngày')}</button>
                  <button type="button" onClick={() => clearViews('all')} className={`${ghost} text-xs hover:border-red-500/40 hover:text-red-300`}>{a('Đặt lại về 0')}</button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={save} className="space-y-5">
        <section className={`rounded-xl border bg-card ${m.enabled ? 'border-[#f8d27c]/60' : 'border-line'}`}>
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 className="font-semibold">{a('Chế độ bảo trì trang công khai')}</h2>
              <p className="text-xs text-muted">{a('Khi bật, khách ghé web sẽ thấy thông báo đang nâng cấp kèm email/SĐT liên hệ. Trình duyệt của bạn (đã vào Admin) vẫn xem trang thật bình thường.')}</p>
            </div>
            <Toggle on={!!m.enabled} label={a('Bật chế độ bảo trì')} onClick={() => setM({ enabled: !m.enabled })} />
          </header>
          <div className="space-y-4 p-5">
            <LangTabs value={lang} onChange={setLang} missing={missingOf(MAINT_TR_FIELDS, m, site.en?.maintenance || {})} />
            {lang === 'en' ? (
              <EnEditor idPrefix="en-maint" fields={MAINT_TR_FIELDS} base={m} en={site.en?.maintenance || {}} toast={toast} onChange={enM => { setDirty(true); setSite(s => ({ ...s, en: { ...s.en, maintenance: { ...s.en.maintenance, ...enM } } })) }} />
            ) : (
              <>
                <div><label htmlFor="maint-title" className="mb-1.5 block text-xs font-medium text-muted">{a('Tiêu đề thông báo')}</label><input id="maint-title" className={input} value={m.title} onChange={e => setM({ title: e.target.value })} /></div>
                <div><label htmlFor="maint-msg" className="mb-1.5 block text-xs font-medium text-muted">{a('Nội dung thông báo')}</label><textarea id="maint-msg" rows={3} className={input} value={m.message} onChange={e => setM({ message: e.target.value })} /></div>
              </>
            )}
          </div>
        </section>
        <StickySave dirty={dirty} busy={busy} label="Lưu cài đặt bảo trì" />
      </form>
    </div>
  )
}

function DataTab({ toast, onChanged, initialSub }) {
  const [sub, setSub] = useState(initialSub || 'backup')
  useEffect(() => { if (initialSub) setSub(initialSub) }, [initialSub])
  return (
    <div>
      <SubNav items={[['backup', 'Sao lưu & Khôi phục'], ['media', 'Kho file tải lên'], ['maint', 'Thống kê & Bảo trì']]} value={sub} onChange={setSub} />
      {sub === 'backup' && <BackupAdmin toast={toast} onChanged={onChanged} />}
      {sub === 'media' && <MediaAdmin toast={toast} />}
      {sub === 'maint' && <MaintenanceAndStatsPanel toast={toast} />}
    </div>
  )
}

/* ==================== TAB 8: TÀI KHOẢN & HỆ THỐNG ==================== */
function HealthCheckCard() {
  const a = useA()
  const [checks, setChecks] = useState(null)
  const runCheck = async () => {
    setChecks('loading')
    if (demoMode) {
      setChecks([
        ['Supabase Database', 'warn', a('Đang chạy chế độ Demo trong trình duyệt')],
        ['Kho file Storage (media)', 'warn', a('Bản demo lưu bằng data URL')],
        ['Cloudflare Turnstile', import.meta.env.VITE_TURNSTILE_SITE_KEY ? 'ok' : 'warn', import.meta.env.VITE_TURNSTILE_SITE_KEY ? a('Đã gắn Site Key') : a('Chưa cấu hình VITE_TURNSTILE_SITE_KEY')],
      ])
      return
    }
    const t0 = performance.now()
    const db = await supabase.from('settings').select('id').eq('id', 1).maybeSingle().then(r => (r.error ? ['err', r.error.message] : ['ok', `${Math.round(performance.now() - t0)} ms`]), e => ['err', e.message])
    const st = await supabase.storage.from('media').list('', { limit: 1 }).then(r => (r.error ? ['err', r.error.message] : ['ok', a('Đọc/ghi tốt')]), e => ['err', e.message])
    const pub = await supabase.from('publish_state').select('id').eq('id', 1).maybeSingle().then(r => (r.error ? ['warn', a('Chưa chạy migration-xuat-ban.sql')] : ['ok', a('Sẵn sàng')]), () => ['warn', a('Chưa bật')])
    setChecks([
      ['Supabase Database (settings)', db[0], db[1]],
      ['Kho ảnh & PDF (Storage · media)', st[0], st[1]],
      ['Trạng thái Xuất bản (publish_state)', pub[0], pub[1]],
      ['Chống spam Cloudflare Turnstile', import.meta.env.VITE_TURNSTILE_SITE_KEY ? 'ok' : 'warn', import.meta.env.VITE_TURNSTILE_SITE_KEY ? a('Đã gắn Site Key') : a('Đang dùng ô xác nhận dự phòng (chưa đặt VITE_TURNSTILE_SITE_KEY)')],
      ['Cấu hình môi trường', configured ? 'ok' : 'warn', configured ? a('Đầy đủ URL & Anon Key') : a('Thiếu biến môi trường')],
    ])
  }
  useEffect(() => { runCheck() }, [])
  const badge = st => st === 'ok' ? 'bg-emerald-500/15 text-emerald-300' : st === 'err' ? 'bg-red-500/15 text-red-300' : 'bg-[#f8d27c]/15 text-[#f8d27c]'
  const dot = st => st === 'ok' ? 'OK' : st === 'err' ? 'LỖI' : 'LƯU Ý'

  return (
    <section className="mx-auto mb-6 max-w-[920px] rounded-xl border border-line bg-card">
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div><h2 className="font-semibold">{a('Kiểm tra sức khỏe hệ thống')}</h2><p className="text-xs text-muted">{a('Kiểm tra trực tiếp kết nối từ trình duyệt tới Database và kho lưu trữ.')}</p></div>
        <button type="button" onClick={runCheck} className={`${ghost} px-3 py-1.5 text-xs`}>↻ {a('Kiểm tra lại')}</button>
      </header>
      <div className="divide-y divide-line px-5">
        {checks === 'loading' || !checks ? (
          <p className="py-5 text-sm text-muted">{a('Đang kiểm tra kết nối…')}</p>
        ) : checks.map(([name, st, detail]) => (
          <div key={name} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span className="font-medium">{a(name)}</span>
            <span className="flex items-center gap-2">
              <span className="text-xs text-muted">{detail}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge(st)}`}>{a(dot(st))}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

function SystemTab({ session, toast, initialSub }) {
  const [sub, setSub] = useState(initialSub || 'account')
  useEffect(() => { if (initialSub) setSub(initialSub) }, [initialSub])
  return (
    <div>
      <SubNav items={[['account', 'Tài khoản & Bảo mật 2 bước'], ['version', 'Trạng thái hệ thống & Phiên bản']]} value={sub} onChange={setSub} />
      {sub === 'account' && <AccountAdmin session={session} toast={toast} />}
      {sub === 'version' && <><HealthCheckCard /><VersionAdmin /></>}
    </div>
  )
}

/* ==================== KHUNG CHÍNH TRUNG TÂM CÀI ĐẶT ==================== */
export default function SettingsHub({
  tab = 'general', subTab = '', onPickTab, toast, go, session, live,
  setBrand, setNotify, onBackupChanged, LayoutForm, CursorPage, renderManager, Icon,
}) {
  const a = useA()
  const cur = SETTINGS_TABS.find(t => t[0] === tab) || SETTINGS_TABS[0]

  return (
    <div className="grid gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
      {/* Thanh chọn nhóm Cài đặt: cuộn ngang trên mobile/tablet, cột dính bên trái trên màn lớn */}
      <nav aria-label={a('Danh mục cài đặt')} className="xl:sticky xl:top-24 xl:self-start">
        <ul className="flex gap-1.5 overflow-x-auto rounded-xl border border-line bg-card p-1.5 xl:flex-col xl:overflow-visible">
          {SETTINGS_TABS.map(([k, label, icon]) => {
            const active = cur[0] === k
            return (
              <li key={k} className="flex-none xl:w-full">
                <button type="button" onClick={() => onPickTab(k)}
                  className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-left text-sm transition ${active ? 'bg-purple/20 font-semibold text-white shadow-[inset_3px_0_0_var(--color-pink)]' : 'text-[#a3a6bd] hover:bg-white/5 hover:text-white'}`}>
                  <span className={active ? 'text-[#c9bfff]' : 'text-muted'}><Icon name={icon} className="size-4" /></span>
                  <span className="truncate">{a(label)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="min-w-0">
        <div className="mb-5 rounded-xl border border-line bg-gradient-to-r from-purple/10 via-card to-pink/5 px-5 py-4">
          <h2 className="text-lg font-bold">{a(cur[1])}</h2>
          <p className="mt-0.5 text-xs text-muted">{a(cur[3])}</p>
        </div>

        {cur[0] === 'general' && <GeneralTab toast={toast} renderManager={renderManager} />}
        {cur[0] === 'seo' && <SeoTab toast={toast} />}
        {cur[0] === 'cv' && <CvTab toast={toast} />}
        {cur[0] === 'appearance' && <AppearanceTab toast={toast} go={go} setBrand={setBrand} LayoutForm={LayoutForm} CursorPage={CursorPage} initialSub={subTab} />}
        {cur[0] === 'lang' && <LangTab toast={toast} go={go} />}
        {cur[0] === 'integrations' && <IntegrationsTab toast={toast} go={go} live={live} setNotify={setNotify} initialSub={subTab} />}
        {cur[0] === 'data' && <DataTab toast={toast} onChanged={onBackupChanged} initialSub={subTab} />}
        {cur[0] === 'system' && <SystemTab session={session} toast={toast} initialSub={subTab} />}
      </div>
    </div>
  )
}
