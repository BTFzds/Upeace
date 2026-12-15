const path = require('node:path')

const STORE_PATH = path.resolve(__dirname, '..', '..', 'utils', 'store.js')

function clone(value) {
  if (value === undefined) return ''
  return JSON.parse(JSON.stringify(value))
}

function loadStore() {
  const data = new Map()
  const wx = {
    getStorageSync(key) {
      return data.has(key) ? clone(data.get(key)) : ''
    },
    setStorageSync(key, value) {
      data.set(key, clone(value))
    },
    removeStorageSync(key) {
      data.delete(key)
    },
    getStorageInfoSync() {
      return { keys: Array.from(data.keys()) }
    }
  }
  global.wx = wx
  delete require.cache[require.resolve(STORE_PATH)]
  const store = require(STORE_PATH)
  return { store, wx, data }
}

module.exports = { loadStore }
