const { generateServerUtils } = require('@parapet/codegen/generate.server.utils')

const FileRecord = generateServerUtils('FileRecord')

module.exports = {
    FileRecord,
}
