const store = require('../../utils/store')
const { formatTime } = require('../../utils/util')

Page({
  data: {
    id: '',
    ticket: null,
    canDecide: false,
    canComment: false,
    canClose: false,
    note: '',
    comment: '',
    createdText: '',
    deadlineText: '',
    closedText: '',
    spectatorText: '',
    statusMap: {
      pending: '待处理',
      approved: '通过',
      rejected: '驳回',
      abstain: '弃权'
    }
  },

  onLoad(q) {
    this.setData({ id: q.id })
  },

  onShow() {
    if (!getApp().ensureLogin()) return
    this.reload()
  },

  reload() {
    try {
      const res = store.getTicket(this.data.id)
      const spectators = (res.ticket.spectators || []).filter(Boolean)
      const ticket = {
        ...res.ticket,
        approvers: res.ticket.approvers.map((item) => ({
          ...item,
          decisionTimeText:
            item.decision && item.decision.at ? formatTime(item.decision.at) : ''
        })),
        comments: res.ticket.comments.map((item) => ({
          ...item,
          timeText: formatTime(item.createdAt)
        }))
      }
      this.setData({
        ticket,
        canDecide: res.canDecide,
        canComment: res.canComment,
        canClose: res.canClose,
        createdText: formatTime(res.ticket.createdAt),
        deadlineText: res.ticket.deadline ? formatTime(res.ticket.deadline) : '',
        closedText: res.ticket.closedAt ? formatTime(res.ticket.closedAt) : '',
        spectatorText: spectators.map((s) => s.nickname).join('、') || '无'
      })
      getApp().refreshBadge()
    } catch (e) {
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
    }
  },

  onNote(e) { this.setData({ note: e.detail.value }) },
  onComment(e) { this.setData({ comment: e.detail.value }) },

  preview(e) {
    wx.previewImage({
      current: e.currentTarget.dataset.src,
      urls: this.data.ticket.images
    })
  },

  decide(e) {
    const status = e.currentTarget.dataset.status
    try {
      store.decideTicket(this.data.id, status, this.data.note)
      wx.showToast({ title: '已提交', icon: 'success' })
      this.setData({ note: '' })
      this.reload()
    } catch (err) {
      wx.showToast({ title: err.message || '失败', icon: 'none' })
    }
  },

  sendComment() {
    try {
      store.addComment(this.data.id, this.data.comment)
      this.setData({ comment: '' })
      this.reload()
    } catch (e) {
      wx.showToast({ title: e.message || '失败', icon: 'none' })
    }
  },

  closeTicket() {
    wx.showModal({
      title: '确认关单？',
      content: '关单后未表态的审批人将记为弃权。',
      success: (res) => {
        if (!res.confirm) return
        try {
          store.closeTicket(this.data.id)
          wx.showToast({ title: '已办结', icon: 'success' })
          this.reload()
        } catch (e) {
          wx.showToast({ title: e.message || '失败', icon: 'none' })
        }
      }
    })
  }
})
