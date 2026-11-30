// Admin → Cài đặt → Kho file tải lên: xem danh sách ảnh, CV PDF và đính kèm trong bucket "media" của Supabase Storage.
// Tự đối chiếu với nội dung đang dùng (settings, posts, projects, bugs, messages) để gắn nhãn "Đang dùng" / "Chưa gắn".
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase, demoMode, uploadImage, uploadPdf } from './supabase.js'
import { loadTable, loadSettings } from './useContent.js'
import { useA, adminLocale } from './adminLang.js'

const grad = 'bg-gradient-to-r from-pink to-purple'
const btn = 'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition disabled:opacity-50'
const ghost = `${btn} border border-line text-[#c9cbd8] hover:border-[#3a3f5a] hover:bg-white/5 hover:text-white`
const input = 'w-full rounded-lg border border-line bg-[#0b0d16] px-3 py-2 text-sm outline-none transition focus:border-purple focus:ring-2 focus:ring-purple/25'

const FOLDERS = ['', 'hero', 'cv', 'attachments']
const FILTERS = [['all', 'Tất cả'], ['image', 'Ảnh'], ['pdf', 'File PDF'], ['unused', 'Chưa gắn vào bài']]

const fmtBytes = n => {
  const v = Number(n) || 0
  if (v < 1024) return `${v} B`
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`
  return `${(v / (1024 * 1024)).toFixed(2)} MB`
}

const collectUrls = (val, out = new Set()) => {
  if (!val) return out
  if (typeof val === 'string') {
    for (const m of val.matchAll(/https?:\/\/[^\s)"'<>]+/g)) out.add(m[0])
  } else if (Array.isArray(val)) val.forEach(x => collectUrls(x, out))
  else if (typeof val === 'object') Object.values(val).forEach(x => collectUrls(x, out))
  return out
}

export default function MediaAdmin({ toast }) {
  const a = useA()
  const [files, setFiles] = useState(null)
  const [used, setUsed] = useState(new Set())
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [pendingDel, setPendingDel] = useState('')
  const [busy, setBusy] = useState('')
  const imgRef = useRef(null), pdfRef = useRef(null)

  const load = async () => {
    if (demoMode || !supabase.storage) { setFiles([]); return }
    setErr('')
    try {
      const lists = await Promise.all(FOLDERS.map(async dir => {
        const { data, error } = await supabase.storage.from('media').list(dir, { limit: 300, sortBy: { column: 'created_at', order: 'desc' } })
        if (error) throw error
        return (data || [])
          .filter(f => f.id != null && f.name !== '.emptyFolderPlaceholder')
          .map(f => {
            const path = dir ? `${dir}/${f.name}` : f.name
            const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl
            const mime = f.metadata?.mimetype || (/\.pdf$/i.test(f.name) ? 'application/pdf' : /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(f.name) ? 'image/*' : '')
            return {
              path,
              name: f.name,
              folder: dir || 'root',
              url,
              size: f.metadata?.size || 0,
              mime,
              isPdf: mime === 'application/pdf' || /\.pdf$/i.test(f.name),
              isImg: mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(f.name),
              created_at: f.created_at || f.updated_at || '',
            }
          })
      }))
      const all = lists.flat().sort((x, y) => (Date.parse(y.created_at) || 0) - (Date.parse(x.created_at) || 0))
      setFiles(all)

      // Quét các bảng nội dung để biết file nào đang được tham chiếu
      const refs = new Set()
      const [st, posts, projects, bugs, msgs] = await Promise.all([
        loadSettings().catch(() => null),
        loadTable('posts').catch(() => []),
        loadTable('projects').catch(() => []),
        loadTable('bugs').catch(() => []),
        supabase.from('messages').select('attachments').then(r => r.data || [], () => []),
      ])
      ;[st, posts, projects, bugs, msgs].forEach(x => collectUrls(x, refs))
      const { data: u } = await supabase.auth.getUser().catch(() => ({ data: null }))
      collectUrls(u?.user?.user_metadata, refs)
      setUsed(refs)
    } catch (e) {
      setErr(e.message || String(e))
      setFiles([])
    }
  }

  useEffect(() => { load() }, [])

  const shown = useMemo(() => (files || []).filter(f => {
    const inUse = used.has(f.url)
    if (filter === 'image' && !f.isImg) return false
    if (filter === 'pdf' && !f.isPdf) return false
    if (filter === 'unused' && inUse) return false
    if (q && !`${f.name} ${f.folder}`.toLowerCase().includes(q.toLowerCase())) return false
    return true
  }), [files, used, filter, q])

  const totalSize = useMemo(() => (files || []).reduce((s, f) => s + (f.size || 0), 0), [files])

  const copy = async url => {
    try { await navigator.clipboard.writeText(url); toast(a('Đã sao chép link file')) }
    catch { toast(url) }
  }

  const remove = async f => {
    if (pendingDel !== f.path) return setPendingDel(f.path)
    setBusy(f.path); setPendingDel('')
    const { error } = await supabase.storage.from('media').remove([f.path])
    setBusy('')
    if (error) return toast(error.message, 'error')
    setFiles(list => (list || []).filter(x => x.path !== f.path))
    toast(a('Đã xóa file khỏi kho'))
  }

  const onUploadImg = async file => {
    if (!file) return
    setBusy('upload')
    try {
      const url = await uploadImage(file)
      await navigator.clipboard?.writeText(url).catch(() => {})
      toast(a('Đã tải ảnh lên và chép sẵn link'))
      await load()
    } catch (e) { toast(e.message, 'error') }
    setBusy('')
  }

  const onUploadPdf = async file => {
    if (!file) return
    setBusy('upload')
    try {
      const url = await uploadPdf(file)
      await navigator.clipboard?.writeText(url).catch(() => {})
      toast(a('Đã tải PDF lên và chép sẵn link'))
      await load()
    } catch (e) { toast(e.message, 'error') }
    setBusy('')
  }

  if (demoMode) return (
    <div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">
      <h2 className="mb-1 text-base font-semibold text-white">{a('Kho file tải lên')}</h2>
      <p>{a('Bản demo lưu ảnh trực tiếp trong trình duyệt (dạng data URL). Khi nối project Supabase, danh sách ảnh, CV PDF và file đính kèm trong bucket "media" sẽ hiện tại đây để bạn xem dung lượng, chép link và dọn file thừa.')}</p>
    </div>
  )

  return (
    <div className="space-y-4 pb-16">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card p-5">
        <div>
          <h2 className="font-semibold">{a('Kho file tải lên (Supabase Storage · media)')}</h2>
          <p className="text-xs text-muted">
            {files === null ? a('Đang quét kho file…') : a('{n} file · tổng dung lượng {size}. Các file đang gắn trong bài viết, dự án, thương hiệu hoặc CV được đánh dấu "Đang dùng".', { n: files.length, size: fmtBytes(totalSize) })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={imgRef} type="file" accept="image/*" hidden onChange={e => { onUploadImg(e.target.files?.[0]); e.target.value = '' }} />
          <input ref={pdfRef} type="file" accept="application/pdf,.pdf" hidden onChange={e => { onUploadPdf(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" disabled={busy === 'upload'} onClick={() => imgRef.current?.click()} className={`${btn} ${grad} text-xs`}>{busy === 'upload' ? a('Đang tải…') : a('+ Tải ảnh lên')}</button>
          <button type="button" disabled={busy === 'upload'} onClick={() => pdfRef.current?.click()} className={`${ghost} text-xs`}>{a('+ Tải PDF')}</button>
          <button type="button" onClick={load} className={`${ghost} text-xs`}>↻ {a('Làm mới')}</button>
        </div>
      </section>

      {err && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([k, lab]) => (
          <button key={k} type="button" onClick={() => setFilter(k)}
            className={`rounded-full border px-3 py-1.5 text-xs transition ${filter === k ? 'border-purple bg-purple/15 font-semibold text-white' : 'border-line text-muted hover:text-white'}`}>
            {a(lab)}
          </button>
        ))}
        <div className="ml-auto w-full sm:w-64">
          <input className={input} placeholder={a('Tìm theo tên file…')} value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>

      {files && !shown.length ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-muted">
          {q || filter !== 'all' ? a('Không có file nào khớp bộ lọc.') : a('Kho file hiện đang trống.')}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(shown || []).map(f => {
            const inUse = used.has(f.url)
            const dt = f.created_at ? new Date(f.created_at).toLocaleDateString(adminLocale()) : ''
            return (
              <div key={f.path} className="flex flex-col overflow-hidden rounded-xl border border-line bg-card">
                <a href={f.url} target="_blank" rel="noreferrer" className="relative grid aspect-[16/9] place-items-center overflow-hidden border-b border-line bg-[#07080f]">
                  {f.isImg ? (
                    <img src={f.url} alt={f.name} loading="lazy" className="size-full object-contain" />
                  ) : (
                    <span className="rounded-xl bg-pink/15 px-3 py-2 font-mono text-xs font-bold uppercase text-pink">{f.isPdf ? 'PDF' : f.name.split('.').pop() || 'FILE'}</span>
                  )}
                  <span className={`absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${inUse ? 'bg-emerald-500/20 text-emerald-300' : 'bg-black/70 text-muted'}`}>
                    {inUse ? a('Đang dùng') : a('Chưa gắn')}
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-[#c9cbd8]">{f.folder}</span>
                </a>
                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-white" title={f.path}>{f.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{fmtBytes(f.size)}{dt ? ` · ${dt}` : ''}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button type="button" onClick={() => copy(f.url)} className={`${ghost} flex-1 px-2.5 py-1 text-xs`}>{a('Chép link')}</button>
                    <a href={f.url} target="_blank" rel="noreferrer" className={`${ghost} px-2.5 py-1 text-xs`}>{a('Mở')} ↗</a>
                    {pendingDel === f.path ? (
                      <>
                        <button type="button" onClick={() => setPendingDel('')} className={`${ghost} px-2 py-1 text-xs`}>{a('Hủy')}</button>
                        <button type="button" disabled={busy === f.path} onClick={() => remove(f)} className={`${btn} bg-red-500 px-2.5 py-1 text-xs text-white hover:bg-red-600`}>{a('Xóa thật')}</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => remove(f)} title={inUse ? a('File này đang được dùng trên trang — cân nhắc trước khi xóa') : a('Xóa file')}
                        className={`${ghost} px-2.5 py-1 text-xs hover:border-red-500/40 hover:text-red-300`}>{a('Xóa')}</button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
