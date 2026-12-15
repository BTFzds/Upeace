function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function now() {
  return Date.now()
}

function formatTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const p = (n) => (n < 10 ? `0${n}` : `${n}`)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function formatDateInput(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const p = (n) => (n < 10 ? `0${n}` : `${n}`)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function hashPassword(password) {
  // 本地演示用简易哈希；上线请换服务端加盐哈希
  let h = 0
  const s = `yps:${password}`
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i)
    h |= 0
  }
  return `h${h}`
}

function randomInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

function decisionLabel(status) {
  const map = {
    pending: '待处理',
    approved: '通过',
    rejected: '驳回',
    abstain: '弃权'
  }
  return map[status] || status
}

function ticketStatusLabel(ticket) {
  return ticket.status === 'closed' ? '已办结' : '进行中'
}

module.exports = {
  uid,
  now,
  formatTime,
  formatDateInput,
  hashPassword,
  randomInviteCode,
  decisionLabel,
  ticketStatusLabel
}
