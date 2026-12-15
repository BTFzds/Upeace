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
            files.push(await persistFile(path))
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

/**
 * 把临时文件落到小程序本地持久目录。
 * 这能保证同一台设备重启后图片还在；多设备共享仍由后续云存储负责。
 */
function persistFile(filePath) {
  return new Promise((resolve) => {
    if (!wx.getFileSystemManager || !wx.getFileSystemManager().saveFile) {
      resolve(filePath)
      return
    }
    wx.getFileSystemManager().saveFile({
      tempFilePath: filePath,
      success: (res) => resolve(res.savedFilePath || filePath),
      fail: () => resolve(filePath)
    })
  })
}

function removeSavedFile(filePath) {
  if (!filePath || !wx.getFileSystemManager || !wx.getFileSystemManager().removeSavedFile) return
  wx.getFileSystemManager().removeSavedFile({
    filePath,
    success() {},
    fail() {}
  })
}

module.exports = {
  chooseAndCompress,
  compressIfNeeded,
  persistFile,
  removeSavedFile
}
