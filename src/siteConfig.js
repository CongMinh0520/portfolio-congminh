// Cấu hình mở rộng toàn trang lưu gọn trong settings.hero.site (JSONB sẵn có của bảng settings — không cần chạy thêm SQL).
// Gồm: SEO & Danh tính, Trang /cv khổ A4 + Học vấn + Tên file PDF, Bảng màu chủ đạo, Nút nổi, Tiêu đề mục & Bảo trì.
import { useEffect } from 'react'

export const THEME_PRESETS = [
  ['neon', 'Hồng – Tím (Mặc định)', '#e94b9e', '#6650ff'],
  ['indigo', 'Tím – Lam hiện đại', '#8b5cf6', '#2563eb'],
  ['ocean', 'Xanh Ngọc – Lam', '#06b6d4', '#3b82f6'],
  ['emerald', 'Lục Bảo – Lam', '#10b981', '#0ea5e9'],
  ['amber', 'Cam – Hổ phách', '#f97316', '#eab308'],
  ['rose', 'Đỏ Hồng – Tím', '#f43f5e', '#9333ea'],
  ['custom', 'Tự chọn 2 màu', '', ''],
]

export const DEFAULT_EDU = [
  {
    school: 'Trường Đại học Công nghiệp TP. Hồ Chí Minh (IUH)',
    degree: 'Cử nhân ngành Hệ thống Thông tin',
    period: '10/2020 – 09/2025',
    note: 'Tiếng Anh: TOEIC 500 (Đọc hiểu tài liệu kỹ thuật/API và viết báo cáo lỗi rõ ràng)',
    school_en: 'Industrial University of Ho Chi Minh City (IUH)',
    degree_en: 'Bachelor of Information Systems',
    period_en: '10/2020 – 09/2025',
    note_en: 'English: TOEIC 500 (Proficient in reading technical/API docs and writing clear bug reports)',
  },
]

export const DEFAULT_SITE = {
  // 1. SEO & Danh tính
  site_name: 'Công Minh',
  owner_name: 'Nguyễn Hà Công Minh',
  role: 'QA Manual Tester',
  seo_desc: '',
  og_image: '',
  google_verify: '',
  noindex: false,
  // 2. Trang CV (/cv) & File PDF tải về
  cv: {
    full_name: 'Nguyễn Hà Công Minh',
    role: 'QA Manual Tester & Project Coordinator',
    download_name: 'NguyenHaCongMinh-CV.pdf',
    download_name_en: 'NguyenHaCongMinh-CV-EN.pdf',
    show_avatar: true,
    show_about: true,
    show_education: true,
    show_skills: true,
    show_exp: true,
    show_projects: true,
    show_bugs: true,
    education: DEFAULT_EDU,
  },
  // 3. Giao diện, Bố cục mở rộng & Nút nổi
  ui: {
    theme: 'neon',
    pink: '#e94b9e',
    purple: '#6650ff',
    scroll_progress: true,
    back_to_top: true,
    quick_contact: { show: false, label: 'Nhắn Zalo', label_en: 'Chat on Zalo', url: '' },
    blog_home_count: 3,
    blog_per_page: 9,
    contact_form: true,
  },
  // 4. Ghi đè tiêu đề / câu dẫn các mục (để trống = dùng chữ chuẩn theo ngôn ngữ)
  sections: {
    skills_title: '', skills_intro: '',
    exp_title: '', exp_intro: '',
    work_title: '', work_intro: '',
    bugs_title: '', bugs_intro: '',
    blog_title: '', blog_intro: '',
    contact_title: '', contact_text: '', contact_done: '',
  },
  // 5. Chế độ bảo trì
  maintenance: {
    enabled: false,
    title: 'Trang web đang được cập nhật',
    message: 'Mình đang cập nhật thêm dự án và nội dung mới. Bạn vui lòng quay lại sau ít phút hoặc liên hệ trực tiếp qua email / điện thoại bên dưới nhé!',
  },
  // Bản dịch English cho các trường chữ trên
  en: {
    site_name: 'Cong Minh',
    owner_name: 'Nguyen Ha Cong Minh',
    role: 'QA Manual Tester',
    seo_desc: '',
    cv: {
      full_name: 'Nguyen Ha Cong Minh',
      role: 'QA Manual Tester & Project Coordinator',
    },
    sections: {
      skills_title: '', skills_intro: '',
      exp_title: '', exp_intro: '',
      work_title: '', work_intro: '',
      bugs_title: '', bugs_intro: '',
      blog_title: '', blog_intro: '',
      contact_title: '', contact_text: '', contact_done: '',
    },
    maintenance: {
      title: 'Website under maintenance',
      message: 'I am updating new projects and content. Please check back shortly or reach out directly via email or phone below!',
    },
  },
}

export const SITE_TR_FIELDS = [
  ['site_name', 'Tên trang ngắn (trên tab trình duyệt)', 'text'],
  ['owner_name', 'Họ và tên đầy đủ', 'text'],
  ['role', 'Chức danh chính (SEO & tiêu đề)', 'text'],
  ['seo_desc', 'Mô tả SEO mặc định', 'textarea'],
]

export const CV_TR_FIELDS = [
  ['full_name', 'Họ và tên trên tờ CV', 'text'],
  ['role', 'Chức danh trên tờ CV', 'text'],
]

export const SECTION_TR_FIELDS = [
  ['skills_title', 'Mục Kỹ năng: Tiêu đề', 'text'],
  ['skills_intro', 'Mục Kỹ năng: Câu dẫn', 'textarea'],
  ['exp_title', 'Mục Kinh nghiệm: Tiêu đề', 'text'],
  ['exp_intro', 'Mục Kinh nghiệm: Câu dẫn', 'textarea'],
  ['work_title', 'Mục Dự án: Tiêu đề', 'text'],
  ['work_intro', 'Mục Dự án: Câu dẫn', 'textarea'],
  ['bugs_title', 'Mục Bug mẫu: Tiêu đề', 'text'],
  ['bugs_intro', 'Mục Bug mẫu: Câu dẫn', 'textarea'],
  ['blog_title', 'Mục Blog: Tiêu đề', 'text'],
  ['blog_intro', 'Mục Blog: Câu dẫn', 'textarea'],
  ['contact_title', 'Khối Liên hệ: Tiêu đề', 'text'],
  ['contact_text', 'Khối Liên hệ: Mô tả bên trái', 'textarea'],
  ['contact_done', 'Khối Liên hệ: Lời cảm ơn sau khi gửi', 'textarea'],
]

export const MAINT_TR_FIELDS = [
  ['title', 'Tiêu đề bảo trì', 'text'],
  ['message', 'Lời nhắn bảo trì', 'textarea'],
]

const HEX_RE = /^#[0-9a-f]{6}$/i
const pick = (vi, en) => (typeof en === 'string' && en.trim() ? en : vi)

/** Gộp cấu hình đã lưu trong settings.hero.site với mặc định */
export function mergeSite(settings) {
  const raw = settings?.hero?.site
  const s = raw && typeof raw === 'object' ? raw : {}
  const cv = {
    ...DEFAULT_SITE.cv,
    ...(s.cv && typeof s.cv === 'object' ? s.cv : {}),
    education: Array.isArray(s.cv?.education) ? s.cv.education : DEFAULT_EDU,
  }
  const uiRaw = s.ui && typeof s.ui === 'object' ? s.ui : {}
  const ui = {
    ...DEFAULT_SITE.ui,
    ...uiRaw,
    quick_contact: { ...DEFAULT_SITE.ui.quick_contact, ...(uiRaw.quick_contact && typeof uiRaw.quick_contact === 'object' ? uiRaw.quick_contact : {}) },
    blog_home_count: [3, 6, 9].includes(Number(uiRaw.blog_home_count)) ? Number(uiRaw.blog_home_count) : 3,
    blog_per_page: [6, 9, 12].includes(Number(uiRaw.blog_per_page)) ? Number(uiRaw.blog_per_page) : 9,
  }
  const preset = THEME_PRESETS.find(p => p[0] === ui.theme)
  if (preset && preset[0] !== 'custom') { ui.pink = preset[2]; ui.purple = preset[3] }
  else {
    ui.pink = HEX_RE.test(ui.pink) ? ui.pink : '#e94b9e'
    ui.purple = HEX_RE.test(ui.purple) ? ui.purple : '#6650ff'
  }
  const sections = { ...DEFAULT_SITE.sections, ...(s.sections && typeof s.sections === 'object' ? s.sections : {}) }
  const maintenance = { ...DEFAULT_SITE.maintenance, ...(s.maintenance && typeof s.maintenance === 'object' ? s.maintenance : {}) }
  const enRaw = s.en && typeof s.en === 'object' ? s.en : {}
  const en = {
    ...DEFAULT_SITE.en,
    ...enRaw,
    cv: { ...DEFAULT_SITE.en.cv, ...(enRaw.cv && typeof enRaw.cv === 'object' ? enRaw.cv : {}) },
    sections: { ...DEFAULT_SITE.en.sections, ...(enRaw.sections && typeof enRaw.sections === 'object' ? enRaw.sections : {}) },
    maintenance: { ...DEFAULT_SITE.en.maintenance, ...(enRaw.maintenance && typeof enRaw.maintenance === 'object' ? enRaw.maintenance : {}) },
  }
  return {
    site_name: s.site_name ?? DEFAULT_SITE.site_name,
    owner_name: s.owner_name ?? DEFAULT_SITE.owner_name,
    role: s.role ?? DEFAULT_SITE.role,
    seo_desc: s.seo_desc ?? DEFAULT_SITE.seo_desc,
    og_image: s.og_image ?? DEFAULT_SITE.og_image,
    google_verify: s.google_verify ?? DEFAULT_SITE.google_verify,
    noindex: Boolean(s.noindex),
    cv,
    ui,
    sections,
    maintenance,
    en,
  }
}

/** Trả cấu hình đã dịch theo ngôn ngữ đang xem ('vi' | 'en') */
export function siteFor(settings, lang = 'vi') {
  const m = mergeSite(settings)
  if (lang !== 'en') return m
  const e = m.en || {}
  const sections = { ...m.sections }
  Object.keys(sections).forEach(k => { if (sections[k] && e.sections?.[k]?.trim()) sections[k] = e.sections[k] })
  return {
    ...m,
    site_name: pick(m.site_name, e.site_name),
    owner_name: pick(m.owner_name, e.owner_name),
    role: pick(m.role, e.role),
    seo_desc: pick(m.seo_desc, e.seo_desc),
    cv: {
      ...m.cv,
      full_name: pick(m.cv.full_name, e.cv?.full_name),
      role: pick(m.cv.role, e.cv?.role),
      education: m.cv.education.map(ed => ({
        ...ed,
        school: pick(ed.school, ed.school_en),
        degree: pick(ed.degree, ed.degree_en),
        period: pick(ed.period, ed.period_en),
        note: pick(ed.note, ed.note_en),
      })),
    },
    ui: {
      ...m.ui,
      quick_contact: {
        ...m.ui.quick_contact,
        label: pick(m.ui.quick_contact.label, m.ui.quick_contact.label_en),
      },
    },
    sections,
    maintenance: {
      ...m.maintenance,
      title: pick(m.maintenance.title, e.maintenance?.title),
      message: pick(m.maintenance.message, e.maintenance?.message),
    },
  }
}

/** Áp dụng bảng màu chủ đạo lên biến CSS gốc của trang (không dùng inline script, an toàn CSP) */
export function applyThemeColors(ui) {
  if (typeof document === 'undefined' || !ui) return
  const root = document.documentElement
  const pink = HEX_RE.test(ui.pink) ? ui.pink : '#e94b9e'
  const purple = HEX_RE.test(ui.purple) ? ui.purple : '#6650ff'
  root.style.setProperty('--color-pink', pink)
  root.style.setProperty('--color-purple', purple)
}

export function useThemeColors(ui) {
  useEffect(() => { applyThemeColors(ui) }, [ui?.pink, ui?.purple])
}

/** Chuẩn hóa tên file PDF tải về an toàn */
export function safePdfName(name, fallback = 'CongMinh-CV.pdf') {
  const clean = String(name || '').trim().replace(/[<>:"/\\|?*\x00-\x1f]+/g, '-').replace(/^\.+/, '')
  if (!clean) return fallback
  return /\.pdf$/i.test(clean) ? clean : `${clean}.pdf`
}
