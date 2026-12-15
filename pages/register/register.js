const store = require('../../utils/store')
const { chooseAndCompress } = require('../../utils/image')

Page({
  data: {
    mode: 'invite',
    hasUser: false,
    phone: '',
    password: '',
    nickname: '',
    avatar: '',
    emoji: '🦊',
    circleName: '',
    inviteCode: '',
    emojiList: ['🦊', '🐻', '🐰', '🐱', '🐯', '🐼', '🐨', '🐥', '✨', '🌸', '🍋', '☕']
  },

  onLoad(query) {
    const mode = query.mode || 'invite'
    const user = store.currentUser()
    this.setData({
      mode,
      hasUser: !!user,
      nickname: user ? user.nickname : '',
      avatar: user ? user.avatar : '',
      emoji: user ? user.emoji || '🦊' : '🦊'
    })
    wx.setNavigationBarTitle({
      title: mode === 'admin' ? '创建朋友圈' : mode === 'join' ? '加入朋友圈' : '邀请码注册'
    })
  },

  onNick(e) { this.setData({ nickname: e.detail.value }) },
  onPhone(e) { this.setData({ phone: e.detail.value }) },
  onPassword(e) { this.setData({ password: e.detail.value }) },
  onCircle(e) { this.setData({ circleName: e.detail.value }) },
  onInvite(e) { this.setData({ inviteCode: e.detail.value }) },

  pickEmoji(e) {
    this.setData({ emoji: e.currentTarget.dataset.emoji })
  },

  async chooseAvatar() {
    try {
      const files = await chooseAndCompress({ count: 1 })
      if (files[0]) this.setData({ avatar: files[0] })
    } catch (e) {
      // 用户取消
    }
  },

  submit() {
    const { mode, phone, password, nickname, avatar, emoji, circleName, inviteCode, hasUser } = this.data
    try {
      if (mode === 'admin') {
        const { invite } = store.registerAdmin({
          phone: phone.trim(),
          password,
          nickname: nickname.trim(),
          avatar,
          emoji,
          circleName: circleName.trim()
        })
        wx.showModal({
          title: '朋友圈已创建',
          content: `首个邀请码：${invite.code}\n可在管理页继续生成。`,
          showCancel: false,
          success: () => wx.switchTab({ url: '/pages/home/home' })
        })
        return
      }

      if (mode === 'join' && hasUser) {
        store.joinCircleByInvite(inviteCode.trim())
        wx.showToast({ title: '已加入', icon: 'success' })
        setTimeout(() => wx.switchTab({ url: '/pages/home/home' }), 400)
        return
      }

      store.registerWithInvite({
        phone: phone.trim(),
        password,
        nickname: nickname.trim(),
        avatar,
        emoji,
        inviteCode: inviteCode.trim()
      })
      wx.showToast({ title: '注册成功', icon: 'success' })
      setTimeout(() => wx.switchTab({ url: '/pages/home/home' }), 400)
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  }
})
