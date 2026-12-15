const store = require('./utils/store')

App({
  globalData: {
    brand: '友批事',
    colors: {
      pink: '#F3D5C8',
      yellow: '#F7E8A8',
      cream: '#FAF7F2',
      crimson: '#8B1E2D'
    }
  },

  onLaunch() {
    // 本地演示数据层；上线后替换为云开发 / 自有后端
    this.store = store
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
