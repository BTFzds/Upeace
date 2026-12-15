const { formatTime } = require('../../utils/util')

Component({
  properties: {
    ticket: {
      type: Object,
      value: {}
    }
  },
  data: {
    timeText: ''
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
