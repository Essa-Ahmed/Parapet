const { composeNonResolveInputHook } = require('@parapet/keystone/plugins/utils')
const { GQL_SCHEMA_PLUGIN } = require('@parapet/keystone/plugins/utils/typing')
const { getModelValidator } = require('@parapet/webhooks/model-validator')
const { getWebhookTasks } = require('@parapet/webhooks/tasks')

const plugin = (fn) => {
    fn._type = GQL_SCHEMA_PLUGIN
    return fn
}

const webHooked = () => plugin((schema, { schemaName }) => {
    const validator = getModelValidator()
    if (!validator || validator.models.includes(schemaName)) {
        return schema
    }

    validator.registerModel(schemaName)
    const { hooks: { afterChange: originalHook, ...restHooks }, ...rest } = schema

    const syncAfterChange = async () => {
        const { sendModelWebhooks } = getWebhookTasks()
        await sendModelWebhooks.delay(schemaName)
    }

    const afterChange = composeNonResolveInputHook(originalHook, syncAfterChange)

    return {
        hooks: {
            afterChange,
            ...restHooks,
        },
        ...rest,
    }
})

module.exports = {
    webHooked,
}
