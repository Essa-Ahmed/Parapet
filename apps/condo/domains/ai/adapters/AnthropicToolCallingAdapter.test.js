const TEST_API_KEY = 'test-anthropic-api-key'
const TEST_USER_ID = 'test-user-id'
const TEST_ORGANIZATION_ID = 'test-organization-id'

const createAdapter = async ({
    config = { ANTHROPIC_API_KEY: TEST_API_KEY },
    toolRunnerResult = { content: [{ type: 'text', text: 'mocked answer' }], model: 'claude-sonnet-5', stop_reason: 'end_turn', usage: {} },
    getByIdResult = { id: TEST_USER_ID, deletedAt: null },
} = {}) => {
    jest.resetModules()

    const toolRunnerMock = jest.fn().mockReturnValue(Promise.resolve(toolRunnerResult))
    const anthropicConstructorMock = jest.fn()
    const keystoneMock = { executeGraphQL: jest.fn(), createContext: jest.fn() }
    const getByIdMock = jest.fn().mockResolvedValue(getByIdResult)
    const getSchemaCtxMock = jest.fn().mockReturnValue({ keystone: keystoneMock })
    const getAssistantToolsMock = jest.fn().mockReturnValue([])

    jest.doMock('@open-condo/config', () => config, { virtual: true })
    jest.doMock('@open-condo/keystone/schema', () => ({
        getSchemaCtx: getSchemaCtxMock,
        getById: getByIdMock,
    }), { virtual: true })
    jest.doMock('../tools', () => ({ getAssistantTools: getAssistantToolsMock }), { virtual: true })
    jest.doMock('@anthropic-ai/sdk', () => {
        return jest.fn().mockImplementation((...args) => {
            anthropicConstructorMock(...args)
            return {
                beta: { messages: { toolRunner: toolRunnerMock } },
            }
        })
    }, { virtual: true })

    const { AnthropicToolCallingAdapter } = require('./AnthropicToolCallingAdapter')

    return { adapter: new AnthropicToolCallingAdapter(), toolRunnerMock, anthropicConstructorMock, getByIdMock, getAssistantToolsMock }
}

describe('AnthropicToolCallingAdapter', () => {
    let consoleWarnSpy

    beforeEach(() => {
        consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        consoleWarnSpy.mockRestore()
    })

    test('marks adapter as not configured when ANTHROPIC_API_KEY is missing', async () => {
        const { adapter } = await createAdapter({ config: {} })

        expect(adapter.isConfigured).toBe(false)
        await expect(adapter.execute('', { userInput: 'hi', userData: { userId: TEST_USER_ID } })).rejects.toThrow('not configured')
    })

    test('marks adapter as configured when ANTHROPIC_API_KEY is provided', async () => {
        const { adapter, anthropicConstructorMock } = await createAdapter()

        expect(adapter.isConfigured).toBe(true)
        expect(anthropicConstructorMock).toHaveBeenCalledWith(expect.objectContaining({ apiKey: TEST_API_KEY }))
    })

    test('throws when userInput is missing from flow context', async () => {
        const { adapter } = await createAdapter()

        await expect(adapter.execute('', { userData: { userId: TEST_USER_ID } })).rejects.toThrow('userInput')
    })

    test('throws when userData.userId is missing from flow context', async () => {
        const { adapter } = await createAdapter()

        await expect(adapter.execute('', { userInput: 'hi', userData: {} })).rejects.toThrow('userId')
    })

    test('throws when the acting user cannot be found', async () => {
        const { adapter } = await createAdapter({ getByIdResult: null })

        await expect(adapter.execute('', {
            userInput: 'hi',
            userData: { userId: TEST_USER_ID, organizationId: TEST_ORGANIZATION_ID },
        })).rejects.toThrow('not found')
    })

    test('runs the tool-calling loop and returns the final text answer', async () => {
        const { adapter, toolRunnerMock } = await createAdapter({
            toolRunnerResult: {
                content: [{ type: 'text', text: 'Here is the answer' }],
                model: 'claude-sonnet-5',
                stop_reason: 'end_turn',
                usage: { input_tokens: 10, output_tokens: 5 },
            },
        })

        const result = await adapter.execute('', {
            userInput: 'Show me all maintenance issues for this property',
            userData: { userId: TEST_USER_ID, organizationId: TEST_ORGANIZATION_ID },
        })

        expect(toolRunnerMock).toHaveBeenCalledWith(expect.objectContaining({
            model: expect.any(String),
            messages: [{ role: 'user', content: 'Show me all maintenance issues for this property' }],
        }))
        expect(result.result.answer).toBe('Here is the answer')
        // no tool was called in this mocked run (getAssistantTools returns []), so the
        // grounding-warning signal should flag it for review
        expect(result.result.toolCallCount).toBe(0)
        expect(result.result.groundingWarning).toBe(true)
        expect(result._response).toEqual(expect.objectContaining({ stopReason: 'end_turn' }))
    })

    test('returns an empty answer without throwing when no text block is present', async () => {
        const { adapter } = await createAdapter({
            toolRunnerResult: { content: [{ type: 'tool_use', name: 'create_ticket', input: {} }], model: 'claude-sonnet-5', stop_reason: 'tool_use', usage: {} },
        })

        const result = await adapter.execute('', {
            userInput: 'Add a maintenance request for Flat 4. The tenant says the heating isn\'t working.',
            userData: { userId: TEST_USER_ID, organizationId: TEST_ORGANIZATION_ID },
        })

        expect(result.result.answer).toBe('')
    })
})
