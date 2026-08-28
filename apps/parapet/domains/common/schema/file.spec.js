const path = require('path')

const index = require('@app/parapet/index')

const conf = require('@parapet/config')
const { FileMiddlewareTests } = require('@parapet/files/fileMiddleware.test')
const { FileMiddlewareUtilsTests } = require('@parapet/files/utils.test')
const { setFakeClientMode } = require('@parapet/keystone/test.utils')

const { createTestOrganization } = require('@condo/domains/organization/utils/testSchema')
const { makeClientWithNewRegisteredAndLoggedInUser, User } = require('@condo/domains/user/utils/testSchema')

const TEST_FILE = path.resolve(conf['PROJECT_ROOT'], 'apps/parapet/domains/common/test-assets/dino.png')

setFakeClientMode(index, { excludeApps: ['NextApp', 'AdminUIApp'] })

describe('external file middleware tests', () => {
    FileMiddlewareTests(TEST_FILE, User, makeClientWithNewRegisteredAndLoggedInUser, createTestOrganization)
})

describe('external file middleware utils', () => {
    FileMiddlewareUtilsTests()
})
