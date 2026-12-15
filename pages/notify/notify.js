const store = require('../../utils/store')
const { formatTime } = require('../../utils/util')

Page({
  data: { list: [] },

  onShow() {
    if (!getApp().ensureLogin()) return
    const list = store.listNotifications().map((n) => ({
      ...n,
      timeText: formatTime(n.createdAt)
    }))
    this.setData({ list })
    getApp().refreshBadge()
  },

  markAll() {
    store.markAllNotificationsRead()
    this.onShow()
  },

  open(e) {
    const { id, ticket } = e.currentTarget.dataset
    store.markNotificationRead(id)
    getApp().refreshBadge()
    if (ticket) {
      wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${ticket}` })
    } else {
      this.onShow()
    }
  }
})
