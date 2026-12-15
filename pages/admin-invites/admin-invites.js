const store = require('../../utils/store')
const { formatTime } = require('../../utils/util')

Page({
  data: { list: [] },

  onShow() {
    if (!getApp().ensureLogin()) return
    this.reload()
  },

  reload() {
    try {
      const list = store.listInvites().map((i) => ({
        ...i,
        timeText: formatTime(i.createdAt)
      }))
      this.setData({ list })
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  },

  create() {
    try {
      const inv = store.createInvite()
      wx.showModal({
        title: '新邀请码',
        content: inv.code,
        showCancel: false
      })
      this.reload()
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  },

  copy(e) {
    wx.setClipboardData({ data: e.currentTarget.dataset.code })
  },

  disable(e) {
    try {
      store.disableInvite(e.currentTarget.dataset.id)
      this.reload()
    } catch (err) {
      wx.showToast({ title: err.message || '失败', icon: 'none' })
    }
  }
})
