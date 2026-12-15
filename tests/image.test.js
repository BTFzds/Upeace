const { test } = require('node:test')
const assert = require('node:assert/strict')

const saved = []
global.wx = {
  chooseMedia({ success }) {
    success({
      tempFiles: [
        { tempFilePath: 'tmp-small.jpg', size: 100 },
        { tempFilePath: 'tmp-large.jpg', size: 500 * 1024 }
      ]
    })
  },
  compressImage({ src, success }) {
    success({ tempFilePath: `${src}.compressed` })
  },
  getFileSystemManager() {
    return {
      saveFile({ tempFilePath, success }) {
        saved.push(tempFilePath)
        success({ savedFilePath: `saved://${tempFilePath}` })
      },
      removeSavedFile({ filePath, success }) {
        const index = saved.indexOf(filePath.replace('saved://', ''))
        if (index >= 0) saved.splice(index, 1)
        success()
      }
    }
  }
}

const image = require('../utils/image')

test('选图会压缩大图并保存到本地持久目录', async () => {
  const files = await image.chooseAndCompress({ count: 9 })
  assert.deepEqual(files, ['saved://tmp-small.jpg', 'saved://tmp-large.jpg.compressed'])
  assert.deepEqual(saved, ['tmp-small.jpg', 'tmp-large.jpg.compressed'])

  image.removeSavedFile(files[0])
  assert.deepEqual(saved, ['tmp-large.jpg.compressed'])
})
