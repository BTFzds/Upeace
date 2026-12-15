const store = require('../../utils/store')
const { chooseAndCompress } = require('../../utils/image')

Page({
  data: {
    user: {},
    circleName: '',
    isAdmin: false
  },

  onShow() {
    if (!getApp().ensureLogin()) return
    const { user, circle, isAdmin } = store.getActiveCircle()
    this.setData({
      user,
      circleName: circle ? circle.name : '未加入朋友圈',
      isAdmin
    })
  },

  editNick() {
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: this.data.user.nickname,
      success: (res) => {
        if (!res.confirm || !res.content) return
        store.updateProfile({ nickname: res.content.trim() })
        this.onShow()
      }
    })
  },

  async changeAvatar() {
    try {
      const files = await chooseAndCompress({ count: 1 })
      if (files[0]) {
        store.updateProfile({ avatar: files[0] })
        this.onShow()
      }
    } catch (e) {}
  },

  bindPhone() {
    wx.showModal({
      title: '绑定手机号',
      editable: true,
      placeholderText: '输入手机号',
      success: (r1) => {
        if (!r1.confirm || !r1.content) return
        wx.showModal({
          title: '设置密码',
          editable: true,
          placeholderText: '输入密码',
          success: (r2) => {
            if (!r2.confirm || !r2.content) return
            try {
              store.bindPhonePassword({
                phone: r1.content.trim(),
                password: r2.content
              })
              wx.showToast({ title: '已绑定', icon: 'success' })
              this.onShow()
            } catch (e) {
              wx.showToast({ title: e.message || '失败', icon: 'none' })
            }
          }
        })
      }
    })
  },

  goJoin() {
    wx.navigateTo({ url: '/pages/register/register?mode=join' })
  },

  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/admin' })
  },

  logout() {
    store.logout()
    wx.reLaunch({ url: '/pages/login/login' })
  }
})
