const store = require('./utils/store')

App({
  globalData: {
    brand: '友批事',
    colors: {
      paper: '#F8EFE2',
      ink: '#32241B',
      muted: '#8E7965',
      accent: '#A84B31',
      line: '#E9D8C3'
    }
  },

  onLaunch() {
    // 本地演示数据层；上线后替换为云开发 / 自有后端
    this.store = store
  },

  onShow() {
    this.refreshBadge()
  },

  refreshBadge() {
    try {
      if (!store.currentUser()) {
        wx.removeTabBarBadge({ index: 1, fail() {} })
        return
      }
      const count = store.unreadCount()
      if (count > 0) {
        wx.setTabBarBadge({
          index: 1,
          text: count > 99 ? '99+' : String(count),
          fail() {}
        })
      } else {
        wx.removeTabBarBadge({ index: 1, fail() {} })
      }
    } catch (e) {
      // TabBar 在登录页等非 tab 页面可能不可用，静默失败即可
    }
  },

  ensureLogin() {
    const user = store.currentUser()
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' })
      return null
    }
    return user
  }
})
