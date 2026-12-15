const store = require('../../utils/store')

Page({
  data: { list: [], keyword: '' },

  onShow() {
    if (!getApp().ensureLogin()) return
    this.reload()
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
  },

  reload() {
    try {
      const list = store.listTickets({
        tab: 'all_admin',
        keyword: this.data.keyword
      })
      this.setData({ list })
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  },

  openTicket(e) {
    wx.navigateTo({ url: `/pages/ticket-detail/ticket-detail?id=${e.detail.id}` })
  },

  remove(e) {
    wx.showModal({
      title: '删除该工单？',
      content: '删除后不可恢复',
      success: (res) => {
        if (!res.confirm) return
        try {
          store.deleteTicket(e.currentTarget.dataset.id)
          this.reload()
        } catch (err) {
          wx.showToast({ title: err.message || '失败', icon: 'none' })
        }
      }
    })
  }
})
