const store = require('../../utils/store')

Page({
  data: { list: [], name: '' },

  onShow() {
    if (!getApp().ensureLogin()) return
    this.reload()
  },

  reload() {
    try {
      this.setData({ list: store.listAllTypesAdmin() })
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  },

  onName(e) { this.setData({ name: e.detail.value }) },

  add() {
    try {
      store.addType(this.data.name)
      this.setData({ name: '' })
      this.reload()
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  },

  remove(e) {
    try {
      store.removeType(e.currentTarget.dataset.id)
      this.reload()
    } catch (err) {
      wx.showToast({ title: err.message || '失败', icon: 'none' })
    }
  },

  enable(e) {
    try {
      store.enableType(e.currentTarget.dataset.id)
      this.reload()
    } catch (err) {
      wx.showToast({ title: err.message || '失败', icon: 'none' })
    }
  }
})
