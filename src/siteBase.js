// Hằng số của trang (mục, màu nền thẻ) và cài đặt mẫu. Nhỏ, dùng cả ở trang chủ lẫn Admin.
// Nội dung mẫu dài (bài viết, dự án…) nằm ở data.js và chỉ tải khi cần.
export const links = [['home','Home'],['skills','Skills'],['experience','Experience'],['work','Work'],['bugs','Bugs'],['blog','Blog']]
// Các phần trên trang chủ có thể ẩn/hiện trong Admin → Bố cục trang chủ (lưu chung cột settings.hidden)
export const SECTIONS = [
  ['Đầu trang', 'Menu trên cùng và phần mở đầu', [
    ['sec_nav_cta', 'Nút “Liên hệ” trên menu'],
    ['sec_hero_badge', 'Huy hiệu “Open to QA opportunities”'],
    ['sec_hero_lead', 'Đoạn giới thiệu dưới tiêu đề'],
    ['sec_hero_buttons', 'Nút “Xem dự án” và “Liên hệ”'],
    ['sec_hero_cv', 'Nút “Tải CV” (file PDF)'],
    ['sec_hero_cv_online', 'Link “Xem CV online” dưới các nút'],
    ['sec_hero_stats', 'Dãy số liệu (năm kinh nghiệm, bug, dự án)'],
    ['sec_hero_visual', 'Hình tròn đại diện và 2 thẻ số liệu'] ]],
  ['Các mục nội dung', 'Ẩn một mục thì link tới mục đó trên menu cũng tự ẩn', [
    ['sec_marquee', 'Dải chữ chạy ngang'],
    ['sec_skills', 'Mục Kỹ năng'],
    ['sec_experience', 'Mục Kinh nghiệm'],
    ['sec_work', 'Mục Dự án'],
    ['sec_bugs', 'Mục Bug mẫu (tự ẩn khi chưa có bug nào đang hiển thị)'],
    ['sec_selftest_line', 'Dòng “Mình cũng đã tự kiểm thử…” dẫn tới trang Kiểm thử'],
    ['sec_blog', 'Mục Blog'],
    ['sec_contact', 'Khối Liên hệ cuối trang'] ]],
  ['Footer', 'Chân trang', [
    ['sec_footer', 'Toàn bộ footer'],
    ['sec_footer_about', 'Cột giới thiệu (logo, trạng thái, CV)'],
    ['sec_footer_cv', 'Nút “Tải CV” ở cột giới thiệu'],
    ['sec_footer_cv_online', 'Link “Xem CV online” ở cột giới thiệu'],
    ['sec_footer_menu', 'Cột Menu'],
    ['sec_footer_contact', 'Cột Liên hệ'],
    ['sec_footer_socials', 'Cột Kết nối (mạng xã hội)'],
    ['sec_footer_bottom', 'Dòng bản quyền'],
    ['sec_footer_selftest', 'Link trang Kiểm thử ở dòng cuối'],
    ['sec_footer_rss', 'Link RSS ở dòng cuối'] ]],
  ['Trang riêng', 'Tắt một trang thì mọi link tới trang đó tự ẩn, mở link cũ sẽ ra trang 404', [
    ['sec_page_cv', 'Trang CV online (/cv)'],
    ['sec_page_selftest', 'Trang Kiểm thử web (/kiem-thu)'],
    ['sec_blog_rss', 'Link “Theo dõi qua RSS” ở trang Blog'] ]],
]
export const SECTION_OF = { skills: 'sec_skills', experience: 'sec_experience', work: 'sec_work', bugs: 'sec_bugs', blog: 'sec_blog', contact: 'sec_contact' }

export const marquee = ['MANUAL TESTING','AI AGENT TESTING','API TESTING','POSTMAN','WEB & MOBILE','WEB3 MINI-APPS','PROJECT COORDINATOR','LARK SUITE']
export const meta = [['~2 năm','Kinh nghiệm QA'],['~500','Bugs / tháng'],['105%+','KPI trung bình']]

// Tailwind cần thấy class đầy đủ trong source nên map theo key
export const GRADS = {
  sunset: 'from-[#f2ce6a] via-[#ef765c] to-[#6345db]',
  orange: 'from-[#ff9a54] to-[#633dff]',
  neon: 'from-pink to-purple',
  gold: 'from-[#f8d27c] to-[#5c48dd]',
}


// Cài đặt mẫu: dùng làm giá trị mặc định cho cột còn trống
export const DEMO_SETTINGS = {
    footer_tagline: 'Nguyễn Hà Công Minh — QA Manual Tester & Project Coordinator. Kiểm thử AI Agent, Web & Mobile và Web3.',
    availability: 'QA Manual Tester · Easy AI Technology Solutions',
    email: 'nguyenhacongminh1707@gmail.com',
    phone: '0383635430',
    address: 'Gò Vấp, TP.HCM',
    working_hours: 'Thứ 2 – Thứ 6 · 9:00 – 18:00',
    cv_url: '',
    copyright: '© 2026 Nguyễn Hà Công Minh. All rights reserved.',
    footer_note: 'Thiết kế & xây dựng với React, Tailwind và Supabase.',
    hidden: ['footer_note'],
    cursor_effect: 'none',
    lang_default: 'vi',
    lang_switch: true,
    hero: {},
  }
DEMO_SETTINGS.en = {
  footer_tagline: 'Nguyen Ha Cong Minh — QA Manual Tester & Project Coordinator. Testing AI Agents, Web & Mobile, and Web3.',
  availability: 'QA Manual Tester · Easy AI Technology Solutions',
  address: 'Go Vap, HCMC, Vietnam',
  working_hours: 'Mon – Fri · 9:00 – 18:00',
  copyright: '© 2026 Nguyen Ha Cong Minh. All rights reserved.',
  footer_note: 'Designed & built with React, Tailwind and Supabase.',
}
DEMO_SETTINGS.hero = { en: {
  badge: { text: 'OPEN TO QA OPPORTUNITIES' },
  card1: { value: 'QA Manual', label: 'AI · Web · Web3' },
  marquee: { items: { 0: 'MANUAL TESTING', 1: 'AI AGENT TESTING', 2: 'API TESTING', 3: 'POSTMAN', 4: 'WEB & MOBILE', 5: 'WEB3 MINI-APPS', 6: 'PROJECT COORDINATOR', 7: 'LARK SUITE' } },
  title: { before: 'I find ', highlight: 'bugs', after: ' before your users do' },
  lead: 'Nguyen Ha Cong Minh — QA Manual Tester with nearly 2 years of experience testing AI Agents, Web & Mobile applications, and Web3 ecosystems, alongside working as a Project Coordinator. Proficient in AI-assisted test case design, operating AI Agents (Claude, Antigravity, Codex), and API testing with Postman (~500 bugs/month, 105%+ KPI).',
  buttons: { primary: 'View experience', secondary: 'Contact' },
  stats: { 0: { value: '~2 yrs', label: 'QA Experience' }, 1: { value: '~500', label: 'Bugs / month' }, 2: { value: '105%+', label: 'Average KPI' } },
  card2: { value: '105%+ KPI', label: '~500 bugs/month' },
  post_cta: { title: 'Need a careful tester for your product?', text: 'Happy to talk about manual testing for your AI Agent, website, mobile app or Web3 product.', button: 'Discuss your project' },
} }

