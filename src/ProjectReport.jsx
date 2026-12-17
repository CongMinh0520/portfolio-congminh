import { Fragment, useState } from 'react'

const labels = {
  vi: ['Báo cáo testcase', 'testcase', 'nhóm', 'Mã case', 'Tên testcase', 'Rủi ro', 'Ưu tiên', 'Bước thực hiện', 'Chi tiết', 'Xem chi tiết', 'Thu gọn', 'Điều kiện trước', 'Kết quả mong đợi', 'Dữ liệu kiểm thử', 'Module'],
  en: ['Test case report', 'test cases', 'modules', 'Case ID', 'Test title', 'Risk', 'Priority', 'Test steps', 'Details', 'View details', 'Collapse', 'Precondition', 'Expected result', 'Test data', 'Module'],
}
const levelColors = {
  CRITICAL: 'bg-pink/15 text-[#ff9ccd]', HIGH: 'bg-orange-400/15 text-orange-300',
  MEDIUM: 'bg-amber-300/10 text-amber-200', LOW: 'bg-emerald-300/10 text-emerald-200',
  Pass: 'bg-emerald-300/10 text-emerald-200', Fail: 'bg-pink/15 text-[#ff9ccd]',
}

function Level({ value }) {
  return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${levelColors[value] || 'bg-white/10'}`}>{value}</span>
}

export default function ProjectReport({ report, lang }) {
  const [open, setOpen] = useState({})
  const [title, cases, modules, id, name, risk, priority, steps, details, show, hide, precondition, expected, data, module] = labels[lang] || labels.vi
  const evidence = lang === 'en' ? 'Video / Image' : 'Video / Ảnh'
  const columns = [id, name, module, risk, priority, 'Status', steps, precondition, expected, data, evidence]
  return (
    <section aria-labelledby="project-report" className="mx-auto mt-12 w-[min(1200px,100%-32px)] sm:w-[min(1200px,100%-48px)]">
      <h2 id="project-report" className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 text-sm text-muted">{report.count} {cases} · {report.modules.length} {modules}</p>
      <nav aria-label={title} className="mt-5 flex flex-wrap gap-2">
        {report.modules.map(group => <a key={group.id} href={`#report-${group.id}`} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm hover:border-purple">{group.id} · {group.title}</a>)}
      </nav>
      {report.modules.map(group => (
        <section key={group.id} id={`report-${group.id}`} className="mt-8 scroll-mt-24">
          <h3 id={`report-title-${group.id}`} className="mb-3 text-lg font-semibold">{group.id} · {group.title} <span className="text-sm font-normal text-muted">({group.cases.length})</span></h3>
          <div role="region" aria-labelledby={`report-title-${group.id}`} tabIndex={0} className="overflow-x-auto rounded-xl border border-line focus-visible:outline-2 focus-visible:outline-purple">
            <table aria-labelledby={`report-title-${group.id}`} className="w-full min-w-[1900px] text-left text-sm leading-relaxed">
              <thead className="bg-[#202941] text-xs uppercase tracking-wide text-[#c0c9e3]">
                <tr>{columns.map(column => <th key={column} scope="col" className="px-4 py-3">{column}</th>)}</tr>
              </thead>
              <tbody>
                {group.cases.map((test, index) => (
                  <Fragment key={test.id}>
                    <tr className={`border-t border-line align-top ${index % 2 ? 'bg-[#171e30]' : 'bg-card'}`}>
                      <th scope="row" className="whitespace-nowrap px-4 py-4">
                        <span className="block font-mono text-xs font-semibold">{test.id}</span>
                        <button type="button" aria-label={`${open[test.id] ? hide : show} ${test.id}`} aria-expanded={!!open[test.id]} aria-controls={`detail-${test.id}`} onClick={() => setOpen(state => ({ ...state, [test.id]: !state[test.id] }))} className="mt-2 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-pink hover:border-pink">{open[test.id] ? hide : details}</button>
                      </th>
                      <td className="min-w-44 px-4 py-4 font-medium">{test.title.join(' ')}</td>
                      <td className="min-w-36 px-4 py-4 text-muted">{group.id} · {group.title}</td>
                      <td className="px-4 py-4"><Level value={test.risk} /></td>
                      <td className="px-4 py-4"><Level value={test.priority} /></td>
                      <td className="px-4 py-4">{test.status && <Level value={test.status} />}</td>
                      <td className="min-w-72 px-4 py-4 whitespace-pre-line [overflow-wrap:anywhere] text-[#c9cbd8]">{test.steps.join('\n')}</td>
                      {[[precondition, test.precondition], [expected, test.expected], [data, test.data]].map(([label, value]) => (
                        <td key={label} className="min-w-52 px-4 py-4 whitespace-pre-wrap [overflow-wrap:anywhere] text-[#c9cbd8]">{value.join('\n') || '—'}</td>
                      ))}
                      <td className="min-w-32 px-4 py-4 whitespace-pre-wrap [overflow-wrap:anywhere]">{test.evidence.join('\n')}</td>
                    </tr>
                    <tr id={`detail-${test.id}`} hidden={!open[test.id]} className="border-t border-line bg-[#111624]">
                      <td colSpan={columns.length} className="px-4 py-4">
                        <dl className="grid w-[min(100%,max(240px,calc(100vw-68px)))] gap-4 whitespace-pre-wrap [overflow-wrap:anywhere] lg:grid-cols-3">
                          {[[precondition, test.precondition], [expected, test.expected], [data, test.data]].map(([label, value]) => (
                            <div key={label}><dt className="font-semibold text-white">{label}</dt><dd className="mt-1 text-[#c9cbd8]">{value.join('\n') || '—'}</dd></div>
                          ))}
                        </dl>
                      </td>
                    </tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </section>
  )
}
