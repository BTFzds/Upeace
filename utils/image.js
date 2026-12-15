/**
 * 选择并压缩图片（过大自动压缩）
 * 支持相册 / 拍照
 */
function chooseAndCompress({ count = 9, sizeType = ['compressed'] } = {}) {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType,
      success: async (res) => {
        try {
          const files = []
          for (const f of res.tempFiles) {
            const path = await compressIfNeeded(f.tempFilePath, f.size)
            files.push(path)
          }
          resolve(files)
        } catch (e) {
          reject(e)
        }
      },
      fail: reject
    })
  })
}

function compressIfNeeded(filePath, size) {
  const LIMIT = 400 * 1024 // 超过约 400KB 再压
  if (!size || size <= LIMIT) {
    return Promise.resolve(filePath)
  }
  return new Promise((resolve) => {
    wx.compressImage({
      src: filePath,
      quality: 70,
      success: (res) => resolve(res.tempFilePath || filePath),
      fail: () => resolve(filePath)
    })
  })
}

module.exports = {
  chooseAndCompress,
  compressIfNeeded
}
