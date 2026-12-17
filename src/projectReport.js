const fields = [
  ['precondition', /^(?:Điều kiện trước|Precondition):\s*/i],
  ['steps', /^(?:Các bước thực hiện|Test steps):\s*/i],
  ['expected', /^(?:Kết quả mong đợi|Expected result):\s*/i],
  ['data', /^(?:Dữ liệu kiểm thử|Test data):\s*/i],
  ['status', /^(?:Trạng thái|Status):\s*/i],
  ['evidence', /^(?:Video \/ Ảnh|Video \/ Image):\s*/i],
]

// Read the report stored in Admin. Return null for ordinary project content.
export function parseProjectReport(content) {
  const lines = String(content ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  if (lines[0] !== 'PORTFOLIO QA TEST CASE REPORT') return null

  const modules = []
  const ids = new Set()
  let group, entry, field
  for (const raw of lines.slice(1)) {
    const line = raw.replace(/\\([\\`*_{}\[\]()#+\-.!>|~])/g, '$1')
      .replace(/&(amp|lt|gt|quot|#39);/g, (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[entity])
      // The editor autolinks pasted URLs. Report cells display their original text.
      .replace(/\[(https?:\/\/[^\]\s]+)\]\(\1\)/g, '$1')
    const module = line.match(/^(M\d+)\s*-\s*(.+)$/)
    if (module) {
      group = { id: module[1], title: module[2], cases: [] }
      modules.push(group)
      entry = null
      continue
    }
    if (!group || /^=+$/.test(line)) continue
    const test = line.match(/^(PORT_(M\d+)_TC_\d+)\s*\|\s*(?:ƯU TIÊN|PRIORITY)\s+(\w+)\s*\|\s*(?:RỦI RO|RISK)\s+(\w+)$/i)
    if (test) {
      if (ids.has(test[1]) || test[2] !== group.id) return null
      ids.add(test[1])
      entry = { id: test[1], priority: test[3], risk: test[4], title: [], precondition: [], steps: [], expected: [], data: [], status: [], evidence: [] }
      group.cases.push(entry)
      field = 'title'
      continue
    }
    if (!entry) continue
    const next = fields.find(([, label]) => label.test(line))
    if (next) field = next[0]
    // Tiptap serializes empty paragraphs as nonbreaking spaces in Markdown.
    const value = (next ? line.replace(next[1], '') : line)
      .replace(/^(?:\s|&nbsp;|&#160;|&#x0*a0;)+$/i, '')
    if (value) entry[field].push(value)
  }

  if (!ids.size || modules.some(module => !module.cases.length || module.cases.some(test => !test.title.length || !test.steps.length || !test.expected.length))) return null
  for (const module of modules) {
    for (const test of module.cases) {
      const status = test.status.join(' ').toLowerCase()
      // Accept the original "True" entries already saved in Admin.
      test.status = status === 'pass' || status === 'true' ? 'Pass' : status === 'fail' ? 'Fail' : ''
    }
  }
  return { modules, count: ids.size }
}
