const store = require('../../utils/store')

Page({
  data: { circleName: '' },

  onShow() {
    if (!getApp().ensureLogin()) return
    const { circle, isAdmin } = store.getActiveCircle()
    if (!isAdmin) {
      wx.showToast({ title: '无管理员权限', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 500)
      return
    }
    this.setData({ circleName: circle.name })
  },

  go(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.url })
  }
})
