const { getLogger } = require('@parapet/keystone/logging')
const { createCronTask } = require('@parapet/keystone/tasks')

const logger = getLogger('simple-cron-task')

// Runs yearly
module.exportts = {
    sampleTask: createCronTask('commonSampleCronTask', '0 0 1 1 *', () => {
        logger.info('common-sample-cron-task successful call')
    }),
}