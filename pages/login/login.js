const store = require('../../utils/store')

Page({
  data: {
    mode: 'phone',
    phone: '',
    password: ''
  },

  onShow() {
    if (store.currentUser()) {
      const { circle } = store.getActiveCircle()
      if (circle) {
        wx.switchTab({ url: '/pages/home/home' })
      }
    }
  },

  switchMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode })
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value })
  },

  onPassword(e) {
    this.setData({ password: e.detail.value })
  },

  onPhoneLogin() {
    try {
      const { circles } = store.loginWithPassword({
        phone: this.data.phone.trim(),
        password: this.data.password
      })
      if (!circles.length) {
        wx.showToast({ title: '请先加入朋友圈', icon: 'none' })
        wx.navigateTo({ url: '/pages/register/register?mode=join' })
        return
      }
      wx.switchTab({ url: '/pages/home/home' })
    } catch (e) {
      wx.showToast({ title: e.message || '登录失败', icon: 'none' })
    }
  },

  onWxLogin() {
    try {
      const res = store.loginWithWechat({})
      if (res.needJoinCircle) {
        wx.showToast({ title: '请输入邀请码加入圈子', icon: 'none' })
        wx.navigateTo({ url: '/pages/register/register?mode=join' })
        return
      }
      wx.switchTab({ url: '/pages/home/home' })
    } catch (e) {
      wx.showToast({ title: e.message || '登录失败', icon: 'none' })
    }
  },

  goRegisterAdmin() {
    wx.navigateTo({ url: '/pages/register/register?mode=admin' })
  },

  goRegisterInvite() {
    wx.navigateTo({ url: '/pages/register/register?mode=invite' })
  }
})
