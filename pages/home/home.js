const store = require('../../utils/store')

Page({
  data: {
    tab: 'mine',
    list: [],
    keyword: '',
    types: [],
    typeNames: ['全部类型'],
    typeIndex: 0,
    friends: [],
    friendNames: ['全部朋友'],
    friendIndex: 0,
    circleName: '',
    userName: ''
  },

  onShow() {
    if (!getApp().ensureLogin()) return
    this.bootstrap()
    try {
      store.runDeadlineReminders()
    } catch (e) {
      // 提醒失败不影响进入首页
    }
    this.reload()
    getApp().refreshBadge()
  },

  bootstrap() {
    try {
      const { user, circle } = store.getActiveCircle()
      const types = store.listTypes()
      const friends = store.listFriends()
      this.setData({
        circleName: circle ? circle.name : '',
        userName: `${user.emoji || ''} ${user.nickname}`,
        types,
        typeNames: ['全部类型', ...types.map((t) => t.name)],
        friends,
        friendNames: ['全部朋友', ...friends.map((f) => f.nickname)]
      })
    } catch (e) {
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    }
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab }, () => this.reload())
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
  },

  onType(e) {
    this.setData({ typeIndex: Number(e.detail.value) }, () => this.reload())
  },

  onFriend(e) {
    this.setData({ friendIndex: Number(e.detail.value) }, () => this.reload())
  },

  reload() {
    const { tab, keyword, types, typeIndex, friends, friendIndex } = this.data
    const typeId = typeIndex > 0 ? types[typeIndex - 1].id : ''
    const friendId = friendIndex > 0 ? friends[friendIndex - 1].id : ''
    const list = store.listTickets({ tab, keyword, typeId, friendId })
    this.setData({ list })
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/ticket-create/ticket-create' })
  },

  openTicket(e) {
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${e.detail.id}` })
  }
})
