const { betaTool } = require('@anthropic-ai/sdk/helpers/beta/json-schema')

const { execGqlAsUser } = require('@open-condo/codegen/generate.server.utils')

const { Property } = require('@condo/domains/property/gql')
const { STATUS_IDS } = require('@condo/domains/ticket/constants/statusTransitions')
const { Ticket, TicketSource } = require('@condo/domains/ticket/gql')

const CREATE_TICKET_TOOL_NAME = 'create_ticket'
const ASSISTANT_SENDER_FINGERPRINT = 'ai-assistant'

/**
 * Looks up the "other" TicketSource to attach to an assistant-created ticket -- prefers an
 * organization-specific one (some orgs customize their sources) and falls back to whatever
 * global one exists. Queried at runtime rather than hardcoding an id, since (unlike
 * TicketStatus's well-known STATUS_IDS) there is no shared constant for it outside test helpers.
 */
async function findOtherTicketSource (keystoneContext, actingUser, organizationId) {
    const orgSources = await execGqlAsUser(keystoneContext, actingUser, {
        query: TicketSource.GET_ALL_OBJS_QUERY,
        variables: { where: { type: 'other', organization: { id: organizationId } }, first: 1 },
        dataPath: 'objs',
    })
    if (orgSources.length > 0) return orgSources[0]

    const globalSources = await execGqlAsUser(keystoneContext, actingUser, {
        query: TicketSource.GET_ALL_OBJS_QUERY,
        variables: { where: { type: 'other' }, first: 1 },
        dataPath: 'objs',
    })
    return globalSources[0] || null
}

/**
 * Factory for the `create_ticket` tool -- bound to the specific request's acting user and
 * organization so the LLM can never choose *which* user/org to act as (that comes from the
 * authenticated flow context, not the model's tool-call arguments).
 *
 * Every mutation this tool performs runs through `execGqlAsUser(keystoneContext, actingUser, ...)`
 * -- the same primitive that respects `access/*.js` (unlike `Ticket.create`-style server helpers,
 * which bypass access control). A staff member without `canManageTickets` on this organization gets
 * refused here exactly as they would through the normal UI.
 */
function createCreateTicketTool ({ keystoneContext, actingUser, organizationId, onToolCall }) {
    return betaTool({
        name: CREATE_TICKET_TOOL_NAME,
        description: 'Create a maintenance ticket for a resident-reported problem. Resolves the property from ' +
            'free text (an address, partial address, or building name) before creating anything -- if no property ' +
            'clearly matches, or more than one does, this returns a message asking for clarification instead of ' +
            'creating a ticket. Only call this when the user is explicitly asking to log, create, or add a ' +
            'maintenance request -- not when they are just describing or asking about one.',
        inputSchema: {
            type: 'object',
            properties: {
                propertySearchText: {
                    type: 'string',
                    description: 'The address, partial address, or building name the user gave for where the problem is.',
                },
                unitName: {
                    type: 'string',
                    description: 'The flat/unit/apartment number or name, e.g. "4" for "Flat 4". Omit if not mentioned.',
                },
                details: {
                    type: 'string',
                    description: 'A clear description of the problem, based on exactly what the user reported. Do not add details they did not mention.',
                },
                isEmergency: {
                    type: 'boolean',
                    description: 'True only if the report describes a genuine emergency (fire, flood, gas leak, no heat in freezing weather, etc). Defaults to false.',
                },
            },
            required: ['propertySearchText', 'details'],
            additionalProperties: false,
        },
        run: async (input) => {
            onToolCall?.()

            if (!organizationId) {
                return { ok: false, message: 'No organization is associated with this request, so no ticket can be created.' }
            }

            const properties = await execGqlAsUser(keystoneContext, actingUser, {
                query: Property.GET_ALL_OBJS_QUERY,
                variables: {
                    where: {
                        organization: { id: organizationId },
                        deletedAt: null,
                        OR: [
                            { address_contains_i: input.propertySearchText },
                            { name_contains_i: input.propertySearchText },
                        ],
                    },
                    first: 5,
                },
                dataPath: 'objs',
            })

            if (properties.length === 0) {
                return {
                    ok: false,
                    message: `I couldn't find a property matching "${input.propertySearchText}". Please check the address and try again.`,
                }
            }
            if (properties.length > 1) {
                return {
                    ok: false,
                    message: `Found ${properties.length} properties matching "${input.propertySearchText}": ` +
                        `${properties.map((property) => property.address).join('; ')}. Please specify which one you mean.`,
                }
            }

            const property = properties[0]

            const source = await findOtherTicketSource(keystoneContext, actingUser, organizationId)
            if (!source) {
                return { ok: false, message: 'No ticket source is configured for this organization, so no ticket can be created.' }
            }

            try {
                const ticket = await execGqlAsUser(keystoneContext, actingUser, {
                    query: Ticket.CREATE_OBJ_MUTATION,
                    variables: {
                        data: {
                            dv: 1,
                            sender: { dv: 1, fingerprint: ASSISTANT_SENDER_FINGERPRINT },
                            organization: { connect: { id: organizationId } },
                            property: { connect: { id: property.id } },
                            unitName: input.unitName,
                            status: { connect: { id: STATUS_IDS.OPEN } },
                            source: { connect: { id: source.id } },
                            details: input.details,
                            isEmergency: !!input.isEmergency,
                        },
                    },
                })

                return {
                    ok: true,
                    ticketId: ticket.id,
                    ticketNumber: ticket.number,
                    propertyAddress: property.address,
                }
            } catch (error) {
                // NOTE: execGqlAsUser wraps every GraphQL-level failure (access denied, validation,
                // etc.) into a generic GQLError -- rather than mis-guessing which case this is, tell
                // the model plainly that the action didn't go through so it can relay that honestly.
                return {
                    ok: false,
                    message: `The ticket could not be created: ${error?.message || 'unknown error'}. ` +
                        'This is most likely a missing permission for this organization.',
                }
            }
        },
    })
}

module.exports = {
    createCreateTicketTool,
    CREATE_TICKET_TOOL_NAME,
}
