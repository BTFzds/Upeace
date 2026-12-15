const store = require('../../utils/store')

Page({
  data: { list: [] },

  onShow() {
    if (!getApp().ensureLogin()) return
    this.reload()
  },

  reload() {
    try {
      this.setData({ list: store.listFriends() })
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  },

  toggleRole(e) {
    const { id, role } = e.currentTarget.dataset
    try {
      store.setFriendRole(id, role === 'admin' ? 'member' : 'admin')
      this.reload()
    } catch (err) {
      wx.showToast({ title: err.message || '失败', icon: 'none' })
    }
  },

  resetPwd(e) {
    wx.showModal({
      title: '重置密码',
      editable: true,
      placeholderText: '输入新密码',
      success: (res) => {
        if (!res.confirm || !res.content) return
        try {
          store.resetPasswordByAdmin({
            targetUserId: e.currentTarget.dataset.id,
            newPassword: res.content
          })
          wx.showToast({ title: '已重置', icon: 'success' })
        } catch (err) {
          wx.showToast({ title: err.message || '失败', icon: 'none' })
        }
      }
    })
  },

  remove(e) {
    wx.showModal({
      title: '移除该朋友？',
      success: (res) => {
        if (!res.confirm) return
        try {
          store.removeFriend(e.currentTarget.dataset.id)
          this.reload()
        } catch (err) {
          wx.showToast({ title: err.message || '失败', icon: 'none' })
        }
      }
    })
  }
})
