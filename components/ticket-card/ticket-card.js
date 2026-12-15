const { formatTime } = require('../../utils/util')

Component({
  properties: {
    ticket: {
      type: Object,
      value: {}
    }
  },
  data: {
    timeText: '',
    statusMap: {
      pending: '待处理',
      approved: '通过',
      rejected: '驳回',
      abstain: '弃权'
    }
  },
  observers: {
    ticket(t) {
      if (!t) return
      this.setData({ timeText: formatTime(t.createdAt) })
    }
  },
  methods: {
    onTap() {
      this.triggerEvent('open', { id: this.data.ticket.id })
    }
  }
})
