const { createTask } = require('@parapet/keystone/tasks')

const { executeAIFlow } = require('./executeAIFlow')


module.exports = {
    executeAIFlow: createTask('executeAIFlow', executeAIFlow),
}
