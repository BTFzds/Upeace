const store = require('../../utils/store')
const { chooseAndCompress, removeSavedFile } = require('../../utils/image')

Page({
  data: {
    user: {},
    circleName: '',
    isAdmin: false,
    circles: []
  },

  onShow() {
    if (!getApp().ensureLogin()) return
    const { user, circle, circles, isAdmin } = store.getActiveCircle()
    this.setData({
      user,
      circleName: circle ? circle.name : '未加入朋友圈',
      isAdmin,
      circles: circles.map((item) => ({
        ...item,
        current: !!circle && item.id === circle.id
      }))
    })
    getApp().refreshBadge()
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
      const oldAvatar = this.data.user.avatar
      const files = await chooseAndCompress({ count: 1 })
      if (files[0]) {
        store.updateProfile({ avatar: files[0] })
        if (oldAvatar && oldAvatar !== files[0]) removeSavedFile(oldAvatar)
        this.onShow()
      }
    } catch (e) {}
  },

  bindWechat() {
    try {
      store.bindWechat()
      wx.showToast({ title: '微信已绑定', icon: 'success' })
      this.onShow()
    } catch (e) {
      wx.showToast({ title: e.message || '绑定失败', icon: 'none' })
    }
  },

  switchCircle(e) {
    try {
      store.switchCircle(e.currentTarget.dataset.id)
      const { circle } = store.getActiveCircle()
      wx.showToast({ title: `已进入${circle.name}`, icon: 'none' })
      this.onShow()
    } catch (err) {
      wx.showToast({ title: err.message || '切换失败', icon: 'none' })
    }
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

  createCircle() {
    wx.showModal({
      title: '新建圈子',
      editable: true,
      placeholderText: '输入圈子名称',
      success: (res) => {
        if (!res.confirm) return
        const name = (res.content || '').trim()
        if (!name) {
          wx.showToast({ title: '请输入圈子名称', icon: 'none' })
          return
        }
        try {
          const { invite } = store.createCircle({ name })
          wx.showModal({
            title: '圈子已创建',
            content: `邀请码：${invite.code}\n可在「管理后台 → 邀请码」继续生成。`,
            showCancel: false,
            success: () => this.onShow()
          })
        } catch (e) {
          wx.showToast({ title: e.message || '创建失败', icon: 'none' })
        }
      }
    })
  },

  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/admin' })
  },

  logout() {
    wx.showModal({
      title: '退出登录？',
      content: '退出后本机演示数据仍会保留。',
      success: (res) => {
        if (!res.confirm) return
        store.logout()
        getApp().refreshBadge()
        wx.reLaunch({ url: '/pages/login/login' })
      }
    })
  }
})
