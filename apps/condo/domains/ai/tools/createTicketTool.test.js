/**
 * Integration test for the `create_ticket` assistant tool, following the same convention as
 * every other domain schema test in this codebase: real GraphQL calls (via execGqlAsUser, in
 * this tool's case) against a real Postgres/Redis, no mocked resolvers.
 */
const { getSchemaCtx } = require('@open-condo/keystone/schema')

const { createCreateTicketTool } = require('@condo/domains/ai/tools/createTicketTool')
const { makeClientWithProperty } = require('@condo/domains/property/utils/testSchema')
const { makeClientWithNewRegisteredAndLoggedInUser } = require('@condo/domains/user/utils/testSchema')

describe('createCreateTicketTool', () => {
    let keystone

    beforeAll(async () => {
        const ctx = getSchemaCtx('Ticket')
        keystone = ctx.keystone
    })

    test('creates a ticket when the property resolves to exactly one match', async () => {
        const client = await makeClientWithProperty()

        const tool = createCreateTicketTool({
            keystoneContext: keystone,
            actingUser: { id: client.user.id },
            organizationId: client.organization.id,
        })

        const result = await tool.run({
            propertySearchText: client.property.address,
            unitName: '4',
            details: 'The tenant says the heating isn\'t working.',
        })

        expect(result.ok).toBe(true)
        expect(result.ticketId).toEqual(expect.any(String))
        expect(result.propertyAddress).toEqual(client.property.address)
    })

    test('does not create a ticket and asks for clarification when no property matches', async () => {
        const client = await makeClientWithProperty()

        const tool = createCreateTicketTool({
            keystoneContext: keystone,
            actingUser: { id: client.user.id },
            organizationId: client.organization.id,
        })

        const result = await tool.run({
            propertySearchText: 'a completely nonexistent address, definitely not seeded 12345',
            details: 'heating problem',
        })

        expect(result.ok).toBe(false)
        expect(result.message).toMatch(/couldn't find a property/i)
    })

    test('refuses to create a ticket for a user with no permission in the organization', async () => {
        const client = await makeClientWithProperty()
        const unrelatedClient = await makeClientWithNewRegisteredAndLoggedInUser()

        const tool = createCreateTicketTool({
            keystoneContext: keystone,
            actingUser: { id: unrelatedClient.user.id },
            organizationId: client.organization.id,
        })

        const result = await tool.run({
            propertySearchText: client.property.address,
            details: 'heating problem',
        })

        expect(result.ok).toBe(false)
        expect(result.message).toMatch(/could not be created/i)
    })

    test('reports no organization context instead of guessing one', async () => {
        const client = await makeClientWithProperty()

        const tool = createCreateTicketTool({
            keystoneContext: keystone,
            actingUser: { id: client.user.id },
            organizationId: undefined,
        })

        const result = await tool.run({
            propertySearchText: client.property.address,
            details: 'heating problem',
        })

        expect(result.ok).toBe(false)
        expect(result.message).toMatch(/no organization/i)
    })
})
