const {
  uid,
  now,
  hashPassword,
  randomInviteCode
} = require('./util')

const STORAGE_KEY = 'youpishi_db_v1'
const SESSION_KEY = 'youpishi_session'

const DEFAULT_TYPES = [
  '这个买不买',
  '今天吃什么',
  '聚会申请',
  '旅游邀请',
  '喝酒申请',
  '喝酒邀请'
]

function emptyDb() {
  return {
    users: [],
    circles: [],
    memberships: [],
    invites: [],
    types: [],
    tickets: [],
    notifications: []
  }
}

function readDb() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEY)
    if (!raw) return emptyDb()
    return Object.assign(emptyDb(), raw)
  } catch (e) {
    return emptyDb()
  }
}

function writeDb(db) {
  wx.setStorageSync(STORAGE_KEY, db)
}

function getSession() {
  return wx.getStorageSync(SESSION_KEY) || null
}

function setSession(session) {
  if (session) wx.setStorageSync(SESSION_KEY, session)
  else wx.removeStorageSync(SESSION_KEY)
}

function currentUser() {
  const session = getSession()
  if (!session) return null
  const db = readDb()
  return db.users.find((u) => u.id === session.userId) || null
}

function requireUser() {
  const user = currentUser()
  if (!user) {
    const err = new Error('未登录')
    err.code = 'UNAUTH'
    throw err
  }
  return user
}

function getMembership(db, userId, circleId) {
  return db.memberships.find((m) => m.userId === userId && m.circleId === circleId)
}

function isAdmin(db, userId, circleId) {
  const m = getMembership(db, userId, circleId)
  return !!(m && m.role === 'admin')
}

function userCircles(db, userId) {
  const ids = db.memberships.filter((m) => m.userId === userId).map((m) => m.circleId)
  return db.circles.filter((c) => ids.includes(c.id))
}

function notify(db, userId, payload) {
  const circleId = payload && payload.circleId
  // 通知必须归属某个圈子，且只发给当前圈子成员。
  if (!circleId || !getMembership(db, userId, circleId)) return
  db.notifications.unshift({
    id: uid('ntf'),
    userId,
    read: false,
    createdAt: now(),
    ...payload
  })
}

function getMockOpenid() {
  // 演示：用本地 openid 模拟微信登录；真实环境用 wx.login + 云函数换 openid。
  let openid = wx.getStorageSync('youpishi_mock_openid')
  if (!openid) {
    openid = uid('wx')
    wx.setStorageSync('youpishi_mock_openid', openid)
  }
  return openid
}

function createInviteRecord(db, circleId, createdBy) {
  let code = randomInviteCode()
  let attempts = 0
  while (db.invites.some((invite) => String(invite.code).toUpperCase() === code) && attempts < 1000) {
    code = randomInviteCode()
    attempts += 1
  }
  const invite = {
    id: uid('inv'),
    code,
    circleId,
    createdBy,
    usedCount: 0,
    active: true,
    createdAt: now()
  }
  db.invites.push(invite)
  return invite
}

function seedTypes(db, circleId) {
  DEFAULT_TYPES.forEach((name, i) => {
    db.types.push({
      id: uid('type'),
      circleId,
      name,
      sort: i,
      active: true
    })
  })
}

/** ---------- Auth ---------- */
function registerAdmin({ phone, password, nickname, avatar, emoji, circleName }) {
  const db = readDb()
  if (!phone || !password) throw new Error('请填写手机号和密码')
  if (db.users.some((u) => u.phone === phone)) throw new Error('该手机号已注册')

  const user = {
    id: uid('user'),
    phone,
    passwordHash: hashPassword(password),
    nickname: nickname || `管理员${phone.slice(-4)}`,
    avatar: avatar || '',
    emoji: emoji || '🦊',
    openid: '',
    createdAt: now()
  }
  const circle = {
    id: uid('circle'),
    name: circleName || `${user.nickname}的朋友圈`,
    ownerId: user.id,
    createdAt: now()
  }
  db.users.push(user)
  db.circles.push(circle)
  db.memberships.push({
    id: uid('mem'),
    userId: user.id,
    circleId: circle.id,
    role: 'admin',
    joinedAt: now()
  })
  seedTypes(db, circle.id)
  const invite = createInviteRecord(db, circle.id, user.id)
  writeDb(db)
  setSession({ userId: user.id, circleId: circle.id })
  return { user, circle, invite }
}

function registerWithInvite({ phone, password, nickname, avatar, emoji, inviteCode }) {
  const db = readDb()
  if (!phone || !password) throw new Error('请填写手机号和密码')
  if (db.users.some((u) => u.phone === phone)) throw new Error('该手机号已注册')
  const invite = db.invites.find(
    (i) => i.code.toUpperCase() === String(inviteCode || '').toUpperCase() && i.active
  )
  if (!invite) throw new Error('邀请码无效')

  const user = {
    id: uid('user'),
    phone,
    passwordHash: hashPassword(password),
    nickname: nickname || `朋友${phone.slice(-4)}`,
    avatar: avatar || '',
    emoji: emoji || '🐻',
    openid: '',
    createdAt: now()
  }
  db.users.push(user)
  db.memberships.push({
    id: uid('mem'),
    userId: user.id,
    circleId: invite.circleId,
    role: 'member',
    joinedAt: now()
  })
  invite.usedCount += 1
  writeDb(db)
  setSession({ userId: user.id, circleId: invite.circleId })
  return { user, circleId: invite.circleId }
}

function loginWithPassword({ phone, password }) {
  const db = readDb()
  const user = db.users.find((u) => u.phone === phone)
  if (!user || user.passwordHash !== hashPassword(password)) {
    throw new Error('手机号或密码错误')
  }
  const circles = userCircles(db, user.id)
  const circleId = circles[0] ? circles[0].id : ''
  setSession({ userId: user.id, circleId })
  return { user, circles }
}

function loginWithWechat({ nickname, avatar, emoji }) {
  // 演示：用本地 openid 模拟微信登录；真实环境用 wx.login + 云函数换 openid。
  const openid = getMockOpenid()
  const db = readDb()
  let user = db.users.find((u) => u.openid === openid)
  let createdNow = false
  if (!user) {
    user = {
      id: uid('user'),
      phone: '',
      passwordHash: '',
      nickname: nickname || '微信用户',
      avatar: avatar || '',
      emoji: emoji || '✨',
      openid,
      createdAt: now()
    }
    createdNow = true
    db.users.push(user)
    writeDb(db)
  } else if (nickname || avatar) {
    if (nickname) user.nickname = nickname
    if (avatar) user.avatar = avatar
    if (emoji) user.emoji = emoji
    writeDb(db)
  }
  const circles = userCircles(db, user.id)
  setSession({ userId: user.id, circleId: circles[0] ? circles[0].id : '' })
  return { user, circles, needJoinCircle: circles.length === 0, createdNow }
}

/**
 * 把当前登录账号绑定到演示用的微信身份。
 * 如果该微信身份已经对应另一个账号，先明确报错，避免静默产生两个账号。
 */
function bindWechat() {
  const user = requireUser()
  const db = readDb()
  const openid = getMockOpenid()
  const existing = db.users.find((item) => item.openid === openid && item.id !== user.id)
  if (existing) throw new Error('当前微信已绑定其他账号，不能重复绑定')
  const me = db.users.find((item) => item.id === user.id)
  if (!me) throw new Error('用户不存在')
  if (me.openid && me.openid !== openid) throw new Error('当前账号已绑定其他微信身份')
  if (me.openid === openid) return me
  me.openid = openid
  writeDb(db)
  return me
}

function bindPhonePassword({ phone, password }) {
  const user = requireUser()
  const db = readDb()
  const me = db.users.find((u) => u.id === user.id)
  if (db.users.some((u) => u.phone === phone && u.id !== me.id)) {
    throw new Error('该手机号已被占用')
  }
  me.phone = phone
  me.passwordHash = hashPassword(password)
  writeDb(db)
  return me
}

function resetPasswordByAdmin({ targetUserId, newPassword }) {
  const admin = requireUser()
  const session = getSession()
  const db = readDb()
  if (!isAdmin(db, admin.id, session.circleId)) throw new Error('无管理员权限')
  const target = db.users.find((u) => u.id === targetUserId)
  if (!target) throw new Error('用户不存在')
  const mem = getMembership(db, target.id, session.circleId)
  if (!mem) throw new Error('该用户不在本圈子')
  if (!target.phone) throw new Error('该用户尚未绑定手机号')
  target.passwordHash = hashPassword(newPassword)
  notify(db, target.id, {
    circleId: session.circleId,
    type: 'system',
    title: '密码已重置',
    body: '管理员已重置你的登录密码，请使用新密码登录。'
  })
  writeDb(db)
  return true
}

function logout() {
  setSession(null)
}

function switchCircle(circleId) {
  const user = requireUser()
  const db = readDb()
  if (!getMembership(db, user.id, circleId)) throw new Error('你不在该圈子')
  const session = getSession()
  session.circleId = circleId
  setSession(session)
}

function createCircle({ name } = {}) {
  const user = requireUser()
  const circleName = String(name || '').trim()
  if (!circleName) throw new Error('请输入圈子名称')
  const db = readDb()
  if (userCircles(db, user.id).some((item) => item.name === circleName)) {
    throw new Error('你已经有一个同名圈子')
  }
  const circle = {
    id: uid('circle'),
    name: circleName,
    ownerId: user.id,
    createdAt: now()
  }
  db.circles.push(circle)
  db.memberships.push({
    id: uid('mem'),
    userId: user.id,
    circleId: circle.id,
    role: 'admin',
    joinedAt: now()
  })
  seedTypes(db, circle.id)
  const invite = createInviteRecord(db, circle.id, user.id)
  writeDb(db)
  setSession({ userId: user.id, circleId: circle.id })
  return { circle, invite }
}

function joinCircleByInvite(inviteCode) {
  const user = requireUser()
  const db = readDb()
  const invite = db.invites.find(
    (i) => i.code.toUpperCase() === String(inviteCode || '').toUpperCase() && i.active
  )
  if (!invite) throw new Error('邀请码无效')
  if (getMembership(db, user.id, invite.circleId)) {
    setSession({ userId: user.id, circleId: invite.circleId })
    return { already: true, circleId: invite.circleId }
  }
  db.memberships.push({
    id: uid('mem'),
    userId: user.id,
    circleId: invite.circleId,
    role: 'member',
    joinedAt: now()
  })
  invite.usedCount += 1
  writeDb(db)
  setSession({ userId: user.id, circleId: invite.circleId })
  return { circleId: invite.circleId }
}

function updateProfile({ nickname, avatar, emoji }) {
  const user = requireUser()
  const db = readDb()
  const me = db.users.find((u) => u.id === user.id)
  if (nickname != null) me.nickname = nickname
  if (avatar != null) me.avatar = avatar
  if (emoji != null) me.emoji = emoji
  writeDb(db)
  return me
}

/** ---------- Circle / Admin ---------- */
function getActiveCircle() {
  const user = requireUser()
  const session = getSession()
  const db = readDb()
  const circles = userCircles(db, user.id)
  let circle = circles.find((c) => c.id === session.circleId)
  if (!circle && circles[0]) {
    circle = circles[0]
    session.circleId = circle.id
    setSession(session)
  }
  return {
    user,
    circle,
    circles,
    isAdmin: circle ? isAdmin(db, user.id, circle.id) : false
  }
}

function listFriends() {
  const { user, circle } = getActiveCircle()
  if (!circle) return []
  const db = readDb()
  const mems = db.memberships.filter((m) => m.circleId === circle.id)
  return mems.map((m) => {
    const u = db.users.find((x) => x.id === m.userId)
    return {
      ...u,
      role: m.role,
      joinedAt: m.joinedAt,
      isOwner: circle.ownerId === m.userId,
      isSelf: user.id === m.userId,
      passwordSet: !!(u && u.passwordHash)
    }
  })
}

function removeFriend(userId) {
  const admin = requireUser()
  const session = getSession()
  const db = readDb()
  if (!isAdmin(db, admin.id, session.circleId)) throw new Error('无管理员权限')
  const circle = db.circles.find((c) => c.id === session.circleId)
  if (circle && circle.ownerId === userId) throw new Error('不能移除圈子创建人')
  if (userId === admin.id) throw new Error('不能移除自己')
  const targetMem = getMembership(db, userId, session.circleId)
  if (!targetMem) throw new Error('该用户不在本圈子')
  if (targetMem.role === 'admin') {
    const adminCount = db.memberships.filter(
      (m) => m.circleId === session.circleId && m.role === 'admin'
    ).length
    if (adminCount <= 1) throw new Error('圈子至少需要保留一位管理员')
  }
  db.memberships = db.memberships.filter(
    (m) => !(m.userId === userId && m.circleId === session.circleId)
  )
  writeDb(db)
}

function setFriendRole(userId, role) {
  const admin = requireUser()
  const session = getSession()
  const db = readDb()
  if (!isAdmin(db, admin.id, session.circleId)) throw new Error('无管理员权限')
  const circle = db.circles.find((c) => c.id === session.circleId)
  if (circle && circle.ownerId === userId) throw new Error('圈子创建人不能变更角色')
  const mem = getMembership(db, userId, session.circleId)
  if (!mem) throw new Error('用户不在本圈子')
  const nextRole = role === 'admin' ? 'admin' : 'member'
  if (mem.role === 'admin' && nextRole === 'member') {
    const adminCount = db.memberships.filter(
      (m) => m.circleId === session.circleId && m.role === 'admin'
    ).length
    if (adminCount <= 1) throw new Error('圈子至少需要保留一位管理员')
  }
  mem.role = nextRole
  writeDb(db)
}

function listTypes() {
  const { circle } = getActiveCircle()
  if (!circle) return []
  const db = readDb()
  return db.types
    .filter((t) => t.circleId === circle.id && t.active)
    .sort((a, b) => a.sort - b.sort)
}

function listAllTypesAdmin() {
  const { circle, isAdmin: admin } = getActiveCircle()
  if (!admin) throw new Error('无管理员权限')
  const db = readDb()
  return db.types
    .filter((t) => t.circleId === circle.id)
    .sort((a, b) => a.sort - b.sort)
}

function addType(name) {
  const { circle, isAdmin: admin } = getActiveCircle()
  if (!admin) throw new Error('无管理员权限')
  if (!name || !name.trim()) throw new Error('请输入类型名称')
  const db = readDb()
  const types = db.types.filter((t) => t.circleId === circle.id)
  if (types.some((t) => t.name === name.trim())) throw new Error('该类型已存在')
  db.types.push({
    id: uid('type'),
    circleId: circle.id,
    name: name.trim(),
    sort: types.length,
    active: true
  })
  writeDb(db)
}

function setTypeActive(typeId, active) {
  const { circle, isAdmin: admin } = getActiveCircle()
  if (!admin) throw new Error('无管理员权限')
  const db = readDb()
  const t = db.types.find((x) => x.id === typeId && x.circleId === circle.id)
  if (!t) throw new Error('类型不存在')
  t.active = !!active
  writeDb(db)
}

function removeType(typeId) {
  setTypeActive(typeId, false)
}

function enableType(typeId) {
  setTypeActive(typeId, true)
}

function createInvite() {
  const { user, circle, isAdmin: admin } = getActiveCircle()
  if (!admin) throw new Error('无管理员权限')
  const db = readDb()
  const invite = createInviteRecord(db, circle.id, user.id)
  writeDb(db)
  return invite
}

function listInvites() {
  const { circle, isAdmin: admin } = getActiveCircle()
  if (!admin) throw new Error('无管理员权限')
  const db = readDb()
  return db.invites
    .filter((i) => i.circleId === circle.id)
    .sort((a, b) => b.createdAt - a.createdAt)
}

function disableInvite(inviteId) {
  const { circle, isAdmin: admin } = getActiveCircle()
  if (!admin) throw new Error('无管理员权限')
  const db = readDb()
  const inv = db.invites.find((i) => i.id === inviteId && i.circleId === circle.id)
  if (!inv) throw new Error('邀请码不存在')
  inv.active = false
  writeDb(db)
}

/** ---------- Tickets ---------- */
function createTicket(payload) {
  const { user, circle } = getActiveCircle()
  if (!circle) throw new Error('请先加入朋友圈')
  const {
    title,
    summary,
    typeId,
    images = [],
    approverIds = [],
    spectatorMode = 'none',
    spectatorIds = [],
    deadline = null
  } = payload
  if (!title || !title.trim()) throw new Error('请填写标题')
  const db = readDb()
  const memberIds = new Set(
    db.memberships.filter((m) => m.circleId === circle.id).map((m) => m.userId)
  )
  const normalizedApproverIds = [...new Set(approverIds)]
  if (normalizedApproverIds.length !== approverIds.length) throw new Error('审批人不能重复')
  if (!normalizedApproverIds.length) throw new Error('请至少指定一位审批人')
  if (normalizedApproverIds.includes(user.id)) throw new Error('不能指定自己为审批人')
  if (normalizedApproverIds.some((id) => !memberIds.has(id))) {
    throw new Error('审批人必须是本圈子成员')
  }

  const normalizedSpectatorIds = spectatorMode === 'selected' ? [...new Set(spectatorIds)] : []
  if (spectatorMode === 'selected') {
    if (normalizedSpectatorIds.length !== spectatorIds.length) throw new Error('围观人不能重复')
    if (!normalizedSpectatorIds.length) throw new Error('请选择可围观的朋友')
    if (normalizedSpectatorIds.includes(user.id)) throw new Error('不需要把自己设为围观人')
    if (normalizedSpectatorIds.some((id) => !memberIds.has(id))) {
      throw new Error('围观人必须是本圈子成员')
    }
    if (normalizedSpectatorIds.some((id) => normalizedApproverIds.includes(id))) {
      throw new Error('同一位朋友不能同时担任审批人和围观人')
    }
  }

  if (typeId && !db.types.some((t) => t.id === typeId && t.circleId === circle.id && t.active)) {
    throw new Error('事项类型不存在或已停用')
  }
  if (deadline != null && (!Number.isFinite(deadline) || deadline <= Date.now())) {
    throw new Error('截止时间需晚于当前时间')
  }

  const decisions = {}
  normalizedApproverIds.forEach((id) => {
    decisions[id] = { status: 'pending', at: null, note: '' }
  })

  const ticket = {
    id: uid('tk'),
    circleId: circle.id,
    title: title.trim(),
    summary: (summary || '').trim(),
    typeId,
    images: images.slice(0, 9),
    creatorId: user.id,
    approverIds: [...normalizedApproverIds],
    spectatorMode: spectatorMode === 'selected' ? 'selected' : 'none',
    spectatorIds: spectatorMode === 'selected' ? [...normalizedSpectatorIds] : [],
    deadline: deadline == null ? null : deadline,
    status: 'open',
    createdAt: now(),
    closedAt: null,
    decisions,
    comments: []
  }
  db.tickets.unshift(ticket)

  normalizedApproverIds.forEach((uidx) => {
    if (uidx === user.id) return
    notify(db, uidx, {
      circleId: circle.id,
      type: 'ticket_assign',
      title: '有新工单待你处理',
      body: `${user.nickname} 发起了「${ticket.title}」`,
      ticketId: ticket.id
    })
  })
  if (ticket.spectatorMode === 'selected') {
    ticket.spectatorIds.forEach((sid) => {
      if (sid === user.id || normalizedApproverIds.includes(sid)) return
      notify(db, sid, {
        circleId: circle.id,
        type: 'ticket_spectate',
        title: '有工单可围观',
        body: `${user.nickname} 分享了「${ticket.title}」`,
        ticketId: ticket.id
      })
    })
  }
  writeDb(db)
  return ticket
}

function canViewTicket(db, ticket, userId) {
  if (!ticket) return false
  if (!getMembership(db, userId, ticket.circleId)) return false
  if (ticket.creatorId === userId) return true
  if (ticket.approverIds.includes(userId)) return true
  if (ticket.spectatorMode === 'selected' && ticket.spectatorIds.includes(userId)) return true
  if (isAdmin(db, userId, ticket.circleId)) return true
  return false
}

function canCommentTicket(ticket, userId) {
  if (!ticket || ticket.status === 'closed') return false
  if (ticket.creatorId === userId) return true
  if (ticket.approverIds.includes(userId)) return true
  if (ticket.spectatorMode === 'selected' && ticket.spectatorIds.includes(userId)) return true
  return false
}

function enrichTicket(db, ticket) {
  const type = db.types.find((t) => t.id === ticket.typeId)
  const creator = db.users.find((u) => u.id === ticket.creatorId)
  const approvers = ticket.approverIds.map((id) => {
    const u = db.users.find((x) => x.id === id)
    const d = ticket.decisions[id] || { status: 'pending' }
    return { ...u, decision: d }
  })
  const spectators = (ticket.spectatorIds || []).map((id) => db.users.find((x) => x.id === id))
  const comments = (ticket.comments || []).map((c) => ({
    ...c,
    user: db.users.find((u) => u.id === c.userId)
  }))
  return {
    ...ticket,
    typeName: type ? type.name : '未分类',
    creator,
    approvers,
    spectators,
    comments
  }
}

function listTickets({ tab = 'mine', keyword = '', typeId = '', friendId = '' } = {}) {
  const { user, circle } = getActiveCircle()
  if (!circle) return []
  const db = readDb()
  let list = db.tickets.filter((t) => t.circleId === circle.id)

  if (tab === 'mine') {
    list = list.filter((t) => t.creatorId === user.id)
  } else if (tab === 'todo') {
    list = list.filter(
      (t) =>
        t.status === 'open' &&
        t.approverIds.includes(user.id) &&
        (t.decisions[user.id] || {}).status === 'pending'
    )
  } else if (tab === 'done') {
    list = list.filter((t) => t.status === 'closed' && canViewTicket(db, t, user.id))
  } else if (tab === 'all_admin') {
    if (!isAdmin(db, user.id, circle.id)) throw new Error('无管理员权限')
  } else {
    list = list.filter((t) => canViewTicket(db, t, user.id))
  }

  if (keyword) {
    const k = keyword.trim().toLowerCase()
    list = list.filter(
      (t) =>
        t.title.toLowerCase().includes(k) ||
        (t.summary || '').toLowerCase().includes(k)
    )
  }
  if (typeId) list = list.filter((t) => t.typeId === typeId)
  if (friendId) {
    list = list.filter(
      (t) =>
        t.creatorId === friendId ||
        t.approverIds.includes(friendId) ||
        (t.spectatorIds || []).includes(friendId)
    )
  }

  return list.map((t) => enrichTicket(db, t))
}

function getTicket(ticketId) {
  const user = requireUser()
  const db = readDb()
  const ticket = db.tickets.find((t) => t.id === ticketId)
  if (!ticket || !canViewTicket(db, ticket, user.id)) throw new Error('无权查看该工单')
  return {
    ticket: enrichTicket(db, ticket),
    canDecide:
      ticket.status === 'open' &&
      ticket.creatorId !== user.id &&
      ticket.approverIds.includes(user.id) &&
      (ticket.decisions[user.id] || {}).status === 'pending',
    canComment: canCommentTicket(ticket, user.id),
    canClose: ticket.status === 'open' && ticket.creatorId === user.id,
    isCreator: ticket.creatorId === user.id
  }
}

/**
 * 到期提醒：在进入首页时扫描当前圈子的开放工单，只提醒发起人一次。
 * 这仍不是后台定时能力；正式版本由云函数定时触发器负责。
 */
function runDeadlineReminders() {
  const { circle } = getActiveCircle()
  if (!circle) return 0
  const db = readDb()
  const deadlineNow = now()
  let created = 0
  db.tickets.forEach((ticket) => {
    if (ticket.circleId !== circle.id || ticket.status !== 'open') return
    if (!ticket.deadline || ticket.deadline > deadlineNow) return
    const key = `deadline_reminded_${ticket.id}`
    if (wx.getStorageSync(key)) return
    if (!getMembership(db, ticket.creatorId, ticket.circleId)) return
    notify(db, ticket.creatorId, {
      circleId: ticket.circleId,
      type: 'deadline',
      title: '工单已到截止时间',
      body: `「${ticket.title}」已到截止时间，请尽快关单。`,
      ticketId: ticket.id
    })
    wx.setStorageSync(key, 1)
    created += 1
  })
  if (created) writeDb(db)
  return created
}

function decideTicket(ticketId, status, note = '') {
  if (!['approved', 'rejected', 'abstain'].includes(status)) {
    throw new Error('无效的审批状态')
  }
  const user = requireUser()
  const db = readDb()
  const ticket = db.tickets.find((t) => t.id === ticketId)
  if (!ticket || ticket.status !== 'open') throw new Error('工单不可审批')
  if (!getMembership(db, user.id, ticket.circleId)) throw new Error('你已不在该圈子')
  if (ticket.creatorId === user.id) throw new Error('不能审批自己发起的工单')
  if (!ticket.approverIds.includes(user.id)) throw new Error('你不是指定审批人')
  if ((ticket.decisions[user.id] || {}).status !== 'pending') {
    throw new Error('你已表态过了')
  }
  ticket.decisions[user.id] = {
    status,
    at: now(),
    note: (note || '').trim()
  }
  const labels = { approved: '通过', rejected: '驳回', abstain: '弃权' }
  notify(db, ticket.creatorId, {
    circleId: ticket.circleId,
    type: 'ticket_decision',
    title: `${user.nickname} 已${labels[status]}`,
    body: `工单「${ticket.title}」收到新表态`,
    ticketId: ticket.id
  })
  writeDb(db)
  return enrichTicket(db, ticket)
}

function addComment(ticketId, content) {
  const user = requireUser()
  const db = readDb()
  const ticket = db.tickets.find((t) => t.id === ticketId)
  if (!ticket) throw new Error('工单不存在')
  if (!getMembership(db, user.id, ticket.circleId)) throw new Error('你已不在该圈子')
  if (!canCommentTicket(ticket, user.id)) throw new Error('无权评论')
  if (!content || !content.trim()) throw new Error('请输入评论')
  ticket.comments.push({
    id: uid('cmt'),
    userId: user.id,
    content: content.trim(),
    createdAt: now()
  })
  const watchers = new Set([ticket.creatorId, ...ticket.approverIds, ...(ticket.spectatorIds || [])])
  watchers.forEach((uidx) => {
    if (uidx === user.id) return
    notify(db, uidx, {
      circleId: ticket.circleId,
      type: 'ticket_comment',
      title: '工单有新评论',
      body: `${user.nickname}：${content.trim().slice(0, 40)}`,
      ticketId: ticket.id
    })
  })
  writeDb(db)
  return enrichTicket(db, ticket)
}

function closeTicket(ticketId) {
  const user = requireUser()
  const db = readDb()
  const ticket = db.tickets.find((t) => t.id === ticketId)
  if (!ticket) throw new Error('工单不存在')
  if (!getMembership(db, user.id, ticket.circleId)) throw new Error('你已不在该圈子')
  if (ticket.creatorId !== user.id) throw new Error('仅发起人可关单')
  if (ticket.status === 'closed') throw new Error('已办结')
  Object.keys(ticket.decisions).forEach((uidx) => {
    if (ticket.decisions[uidx].status === 'pending') {
      ticket.decisions[uidx] = {
        status: 'abstain',
        at: now(),
        note: '关单时未表态，自动弃权'
      }
    }
  })
  ticket.status = 'closed'
  ticket.closedAt = now()
  const watchers = new Set([
    ...ticket.approverIds,
    ...(ticket.spectatorIds || [])
  ])
  watchers.forEach((uidx) => {
    notify(db, uidx, {
      circleId: ticket.circleId,
      type: 'ticket_closed',
      title: '工单已办结',
      body: `「${ticket.title}」已由发起人关单`,
      ticketId: ticket.id
    })
  })
  writeDb(db)
  return enrichTicket(db, ticket)
}

function deleteTicket(ticketId) {
  const { circle, isAdmin: admin } = getActiveCircle()
  const db = readDb()
  const ticket = db.tickets.find((t) => t.id === ticketId)
  if (!ticket || ticket.circleId !== circle.id) throw new Error('工单不存在')
  if (!admin) throw new Error('仅管理员可删除工单')
  db.tickets = db.tickets.filter((t) => t.id !== ticketId)
  db.notifications = db.notifications.filter((n) => n.ticketId !== ticketId)
  writeDb(db)
}

/** ---------- Notifications ---------- */
function listNotifications() {
  const { user, circle } = getActiveCircle()
  if (!circle) return []
  const db = readDb()
  return db.notifications.filter((n) => n.userId === user.id && n.circleId === circle.id)
}

function unreadCount() {
  return listNotifications().filter((n) => !n.read).length
}

function markNotificationRead(id) {
  const { user, circle } = getActiveCircle()
  if (!circle) return
  const db = readDb()
  const n = db.notifications.find(
    (x) => x.id === id && x.userId === user.id && x.circleId === circle.id
  )
  if (n) {
    n.read = true
    writeDb(db)
  }
}

function markAllNotificationsRead() {
  const { user, circle } = getActiveCircle()
  if (!circle) return
  const db = readDb()
  db.notifications.forEach((n) => {
    if (n.userId === user.id && n.circleId === circle.id) n.read = true
  })
  writeDb(db)
}

function resetDemoData() {
  wx.removeStorageSync(STORAGE_KEY)
  wx.removeStorageSync(SESSION_KEY)
  wx.removeStorageSync('youpishi_mock_openid')
  try {
    const info = wx.getStorageInfoSync ? wx.getStorageInfoSync() : { keys: [] }
    ;(info.keys || []).forEach((key) => {
      if (String(key).startsWith('deadline_reminded_')) wx.removeStorageSync(key)
    })
  } catch (e) {
    // 清理提醒标记失败不影响重置演示数据
  }
}

module.exports = {
  currentUser,
  getSession,
  registerAdmin,
  registerWithInvite,
  loginWithPassword,
  loginWithWechat,
  bindWechat,
  bindPhonePassword,
  resetPasswordByAdmin,
  logout,
  switchCircle,
  createCircle,
  joinCircleByInvite,
  updateProfile,
  getActiveCircle,
  listFriends,
  removeFriend,
  setFriendRole,
  listTypes,
  listAllTypesAdmin,
  addType,
  removeType,
  enableType,
  createInvite,
  listInvites,
  disableInvite,
  createTicket,
  listTickets,
  getTicket,
  runDeadlineReminders,
  decideTicket,
  addComment,
  closeTicket,
  deleteTicket,
  listNotifications,
  unreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  resetDemoData,
  DEFAULT_TYPES
}
