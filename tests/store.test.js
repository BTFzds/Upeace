const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadStore } = require('./helpers/fake-wx')

function registerAdmin(store, suffix, overrides = {}) {
  return store.registerAdmin({
    phone: `1380000000${suffix}`,
    password: 'demo123',
    nickname: `管理员${suffix}`,
    emoji: '🦊',
    ...overrides
  })
}

function registerFriend(store, suffix, inviteCode) {
  return store.registerWithInvite({
    phone: `1380000000${suffix}`,
    password: 'demo123',
    nickname: `朋友${suffix}`,
    emoji: '🐻',
    inviteCode
  })
}

function loginPhone(store, phone = '13800000001') {
  return store.loginWithPassword({ phone, password: 'demo123' })
}

function future(ms = 60 * 60 * 1000) {
  return Date.now() + ms
}

test('核心链路：建圈、加入、发单、审批、关单', () => {
  const { store } = loadStore()
  const admin = registerAdmin(store, '1')
  store.logout()
  const joined = registerFriend(store, '2', admin.invite.code)
  store.logout()
  loginPhone(store)
  const ticket = store.createTicket({
    title: '这双鞋买不买？',
    summary: '活动价 499',
    typeId: store.listTypes()[0].id,
    approverIds: [joined.user.id],
    deadline: future()
  })
  store.logout()
  loginPhone(store, '13800000002')
  assert.equal(store.listTickets({ tab: 'todo' }).length, 1)
  store.decideTicket(ticket.id, 'approved', '买')
  assert.equal(store.getTicket(ticket.id).ticket.approvers[0].decision.note, '买')
  store.logout()
  loginPhone(store)
  assert.equal(store.getTicket(ticket.id).ticket.approvers[0].decision.status, 'approved')
  store.closeTicket(ticket.id)
  assert.equal(store.getTicket(ticket.id).ticket.status, 'closed')
  assert.equal(store.listTickets({ tab: 'done' }).length, 1)
})

test('发单校验会阻止自批、圈外人、角色重叠和无效输入', () => {
  const { store } = loadStore()
  const admin = registerAdmin(store, '1')
  store.logout()
  const joined = registerFriend(store, '2', admin.invite.code)
  store.logout()
  const outsider = registerAdmin(store, '3')
  store.logout()
  loginPhone(store)
  const typeId = store.listTypes()[0].id

  assert.throws(() => store.createTicket({
    title: '自批', typeId, approverIds: [admin.user.id]
  }), /不能指定自己为审批人/)
  assert.throws(() => store.createTicket({
    title: '圈外人', typeId, approverIds: [outsider.user.id]
  }), /必须是本圈子成员/)
  assert.throws(() => store.createTicket({
    title: '重叠', typeId, approverIds: [joined.user.id],
    spectatorMode: 'selected', spectatorIds: [joined.user.id]
  }), /不能同时担任审批人和围观人/)
  assert.throws(() => store.createTicket({
    title: '重复审批人', typeId, approverIds: [joined.user.id, joined.user.id]
  }), /审批人不能重复/)
  assert.throws(() => store.createTicket({
    title: '无效类型', typeId: 'type_not_found', approverIds: [joined.user.id]
  }), /事项类型不存在或已停用/)
  assert.throws(() => store.createTicket({
    title: '过期截止', typeId, approverIds: [joined.user.id], deadline: Date.now() - 1
  }), /截止时间需晚于当前时间/)
})

test('创建人不可降级/移除，离开圈子后不能继续查看或审批工单', () => {
  const { store } = loadStore()
  const admin = registerAdmin(store, '1')
  store.logout()
  const joined = registerFriend(store, '2', admin.invite.code)
  store.logout()
  loginPhone(store)
  const ticket = store.createTicket({
    title: '移出测试',
    typeId: store.listTypes()[0].id,
    approverIds: [joined.user.id]
  })

  assert.throws(() => store.setFriendRole(admin.user.id, 'member'), /创建人不能变更角色/)
  assert.throws(() => store.removeFriend(admin.user.id), /不能移除圈子创建人/)

  store.setFriendRole(joined.user.id, 'admin')
  store.logout()
  loginPhone(store, '13800000002')
  assert.throws(() => store.removeFriend(admin.user.id), /不能移除圈子创建人/)
  store.logout()
  loginPhone(store)
  store.removeFriend(joined.user.id)

  store.logout()
  loginPhone(store, '13800000002')
  assert.throws(() => store.getTicket(ticket.id), /无权查看该工单/)
  assert.throws(() => store.decideTicket(ticket.id, 'approved'), /你已不在该圈子/)
})

test('未被选中的普通圈子成员看不到工单', () => {
  const { store } = loadStore()
  const admin = registerAdmin(store, '1')
  store.logout()
  const approver = registerFriend(store, '2', admin.invite.code)
  store.logout()
  const ordinary = registerFriend(store, '4', admin.invite.code)
  store.logout()
  loginPhone(store)
  const ticket = store.createTicket({
    title: '隐私测试',
    typeId: store.listTypes()[0].id,
    approverIds: [approver.user.id]
  })
  store.logout()
  loginPhone(store, '13800000004')
  assert.throws(() => store.getTicket(ticket.id), /无权查看该工单/)
})

test('通知按圈子隔离，多圈子可以切换', () => {
  const { store } = loadStore()
  const adminA = registerAdmin(store, '1')
  store.logout()
  const friendB = registerFriend(store, '2', adminA.invite.code)
  store.logout()
  loginPhone(store)
  const ticketA = store.createTicket({
    title: '圈子 A 的工单',
    typeId: store.listTypes()[0].id,
    approverIds: [friendB.user.id]
  })
  store.logout()

  const adminC = registerAdmin(store, '3')
  store.logout()

  loginPhone(store, '13800000002')
  assert.equal(store.listNotifications().length, 1)
  assert.equal(store.listNotifications()[0].circleId, adminA.circle.id)
  store.joinCircleByInvite(adminC.invite.code)
  const circleC = adminC.circle.id
  assert.equal(store.listNotifications().length, 0)

  store.logout()
  loginPhone(store, '13800000003')
  const ticketC = store.createTicket({
    title: '圈子 C 的工单',
    typeId: store.listTypes()[0].id,
    approverIds: [friendB.user.id]
  })
  store.logout()

  loginPhone(store, '13800000002')
  assert.equal(store.getActiveCircle().circle.id, adminA.circle.id)
  assert.deepEqual(store.listNotifications().map((n) => n.ticketId), [ticketA.id])
  store.switchCircle(circleC)
  assert.equal(store.getActiveCircle().circle.id, circleC)
  assert.deepEqual(store.listNotifications().map((n) => n.ticketId), [ticketC.id])
})

test('到期提醒只提醒发起人且不重复', () => {
  const { store } = loadStore()
  const realNow = Date.now
  const base = Date.now()
  try {
    Date.now = () => base
    const admin = registerAdmin(store, '1')
    store.logout()
    const joined = registerFriend(store, '2', admin.invite.code)
    store.logout()
    loginPhone(store)
    const ticket = store.createTicket({
      title: '到期提醒测试',
      typeId: store.listTypes()[0].id,
      approverIds: [joined.user.id],
      deadline: base + 60 * 1000
    })
    store.logout()

    Date.now = () => base + 2 * 60 * 1000
    loginPhone(store, '13800000002')
    assert.equal(store.runDeadlineReminders(), 1)
    assert.equal(store.listNotifications().filter((n) => n.type === 'deadline').length, 0)
    store.logout()

    loginPhone(store)
    const reminders = store.listNotifications().filter((n) => n.type === 'deadline')
    assert.equal(reminders.length, 1)
    assert.equal(reminders[0].ticketId, ticket.id)
    assert.equal(store.runDeadlineReminders(), 0)
  } finally {
    Date.now = realNow
  }
})

test('类型可以停用后重新启用，且拒绝重名', () => {
  const { store } = loadStore()
  registerAdmin(store, '1')
  store.addType('周末去哪')
  const added = store.listAllTypesAdmin().find((t) => t.name === '周末去哪')
  assert.ok(added)
  assert.throws(() => store.addType('周末去哪'), /该类型已存在/)
  store.removeType(added.id)
  assert.equal(store.listTypes().some((t) => t.id === added.id), false)
  assert.equal(store.listAllTypesAdmin().find((t) => t.id === added.id).active, false)
  store.enableType(added.id)
  assert.equal(store.listTypes().some((t) => t.id === added.id), true)
})

test('微信绑定后可以用微信登录到同一账号，且冲突可感知', () => {
  const { store } = loadStore()
  const admin = registerAdmin(store, '1')
  const bound = store.bindWechat()
  assert.equal(bound.id, admin.user.id)
  assert.ok(bound.openid)
  store.logout()
  const wxLogin = store.loginWithWechat({})
  assert.equal(wxLogin.user.id, admin.user.id)
  assert.equal(wxLogin.createdNow, false)

  store.logout()
  registerAdmin(store, '2')
  assert.throws(() => store.bindWechat(), /已绑定其他账号/)
})

test('已有账号可以新建第二个圈子并切换', () => {
  const { store } = loadStore()
  const admin = registerAdmin(store, '1')
  const firstCircle = admin.circle
  const created = store.createCircle({ name: '第二个圈子' })
  assert.equal(created.circle.ownerId, admin.user.id)
  assert.ok(created.invite.code)
  assert.equal(store.getActiveCircle().circle.id, created.circle.id)
  assert.equal(store.getActiveCircle().isAdmin, true)
  assert.equal(store.listTypes().length, 6)
  assert.equal(store.getActiveCircle().circles.length, 2)
  assert.throws(() => store.createCircle({ name: '第二个圈子' }), /同名圈子/)

  store.switchCircle(firstCircle.id)
  assert.equal(store.getActiveCircle().circle.id, firstCircle.id)
})

test('只有管理员可以删除工单', () => {
  const { store } = loadStore()
  const admin = registerAdmin(store, '1')
  store.logout()
  const joined = registerFriend(store, '2', admin.invite.code)
  store.logout()
  loginPhone(store, '13800000002')
  const ticket = store.createTicket({
    title: '创建人不能删单',
    typeId: store.listTypes()[0].id,
    approverIds: [admin.user.id]
  })
  assert.throws(() => store.deleteTicket(ticket.id), /仅管理员可删除工单/)
  store.logout()
  loginPhone(store)
  store.deleteTicket(ticket.id)
  assert.equal(store.listTickets({ tab: 'all_admin' }).some((item) => item.id === ticket.id), false)
  assert.equal(store.getActiveCircle().user.id, admin.user.id)
  assert.ok(joined.circleId)
})
