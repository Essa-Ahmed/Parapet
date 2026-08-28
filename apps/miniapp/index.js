const { CondoOIDCMiddleware } = require('@app/miniapp/middlewares/oidc')
const { NextApp } = require('@open-keystone/app-next')

const conf = require('@parapet/config')
const { HealthCheck, getPostgresHealthCheck, getRedisHealthCheck } = require('@parapet/keystone/healthCheck')
const { prepareKeystone } = require('@parapet/keystone/KSv5v6/v5/prepareKeystone')
const { StitchSchemaMiddleware } = require('@parapet/keystone/stitchSchema')


const lastApp = conf.DISABLE_NEXT_APP ? undefined : new NextApp({ dir: '.' })

const schemas = () => [
    require('@miniapp/domains/user/schema'),
]

const apps = () => [
    new HealthCheck({ checks: [getPostgresHealthCheck(), getRedisHealthCheck()] }),
    new StitchSchemaMiddleware({ apiUrl: '/graphql' }),
    new CondoOIDCMiddleware(),
]

const tasks = () => []

module.exports = prepareKeystone({
    lastApp, schemas, apps, tasks,
})