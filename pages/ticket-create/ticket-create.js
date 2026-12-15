const store = require('../../utils/store')
const { chooseAndCompress, removeSavedFile } = require('../../utils/image')

Page({
  data: {
    title: '',
    summary: '',
    types: [],
    typeId: '',
    images: [],
    friends: [],
    spectatorMode: 'none',
    deadlineDate: '',
    deadlineTime: '23:59'
  },

  onShow() {
    if (!getApp().ensureLogin()) return
    const me = store.currentUser()
    const types = store.listTypes()
    const friends = store.listFriends()
      .filter((f) => f.id !== me.id)
      .map((f) => ({ ...f, selected: false, spectate: false }))
    this.setData({
      types,
      typeId: types[0] ? types[0].id : '',
      friends
    })
  },

  onTitle(e) { this.setData({ title: e.detail.value }) },
  onSummary(e) { this.setData({ summary: e.detail.value }) },
  pickType(e) { this.setData({ typeId: e.currentTarget.dataset.id }) },
  setSpectate(e) { this.setData({ spectatorMode: e.currentTarget.dataset.mode }) },
  onDeadlineDate(e) { this.setData({ deadlineDate: e.detail.value }) },
  onDeadlineTime(e) { this.setData({ deadlineTime: e.detail.value }) },

  toggleApprover(e) {
    const id = e.currentTarget.dataset.id
    const friends = this.data.friends.map((f) => {
      if (f.id !== id) return f
      const selected = !f.selected
      return { ...f, selected, spectate: selected ? false : f.spectate }
    })
    this.setData({ friends })
  },

  toggleSpectator(e) {
    const id = e.currentTarget.dataset.id
    const friends = this.data.friends.map((f) => {
      if (f.id !== id) return f
      const spectate = !f.spectate
      return { ...f, spectate, selected: spectate ? false : f.selected }
    })
    this.setData({ friends })
  },

  async addImages() {
    try {
      const remain = 9 - this.data.images.length
      const files = await chooseAndCompress({ count: remain })
      this.setData({ images: this.data.images.concat(files).slice(0, 9) })
    } catch (e) {}
  },

  removeImg(e) {
    const images = this.data.images.slice()
    const [removed] = images.splice(e.currentTarget.dataset.index, 1)
    removeSavedFile(removed)
    this.setData({ images })
  },

  preview(e) {
    wx.previewImage({
      current: e.currentTarget.dataset.src,
      urls: this.data.images
    })
  },

  submit() {
    const {
      title, summary, typeId, images, friends, spectatorMode, deadlineDate, deadlineTime
    } = this.data
    const approverIds = friends.filter((f) => f.selected).map((f) => f.id)
    const spectatorIds = friends.filter((f) => f.spectate).map((f) => f.id)
    let deadline = null
    if (deadlineDate) {
      const t = deadlineTime || '23:59'
      deadline = new Date(`${deadlineDate}T${t}:00`).getTime()
    }
    try {
      const ticket = store.createTicket({
        title,
        summary,
        typeId,
        images,
        approverIds,
        spectatorMode,
        spectatorIds,
        deadline
      })
      wx.showToast({ title: '已发出', icon: 'success' })
      setTimeout(() => {
        wx.redirectTo({ url: `/pages/ticket-detail/ticket-detail?id=${ticket.id}` })
      }, 400)
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  }
})
