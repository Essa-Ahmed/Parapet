const { HealthCheck, getPostgresHealthCheck, getRedisHealthCheck } = require('@parapet/keystone/healthCheck')
const { StitchSchemaMiddleware } = require('@parapet/keystone/stitchSchema')
const { CondoOIDCMiddleware } = require('@app/{{name}}/middlewares/oidc')
const { FeaturesMiddleware } = require('@parapet/featureflags/FeaturesMiddleware')
const { prepareKeystone } = require('@parapet/keystone/KSv5v6/v5/prepareKeystone')


const schemas = () => [
    require('@{{name}}/domains/user/schema'),
]

const apps = () => [
    new HealthCheck({ checks: [getPostgresHealthCheck(), getRedisHealthCheck()] }),
    new StitchSchemaMiddleware({ apiUrl: '/graphql' }),
    new CondoOIDCMiddleware(),
    new FeaturesMiddleware(),
]

const tasks = () => []

module.exports = prepareKeystone({
    schemas, apps, tasks,
})