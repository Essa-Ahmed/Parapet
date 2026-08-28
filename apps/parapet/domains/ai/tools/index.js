const { createCreateTicketTool } = require('./createTicketTool')

/**
 * Builds the Day-1 tool set for `AnthropicToolCallingAdapter`, bound to the specific request's
 * acting user/organization. Add new tools here as new capabilities are built (e.g. list/search
 * tools for the read-only phase) -- keep each tool narrow and single-purpose rather than one
 * overloaded tool, per Anthropic's own tool-design guidance (narrow tools trigger more reliably).
 *
 * @param {{ keystoneContext: object, actingUser: object, organizationId?: string, onToolCall?: () => void }} params
 */
function getAssistantTools ({ keystoneContext, actingUser, organizationId, onToolCall }) {
    return [
        createCreateTicketTool({ keystoneContext, actingUser, organizationId, onToolCall }),
    ]
}

module.exports = {
    getAssistantTools,
}
