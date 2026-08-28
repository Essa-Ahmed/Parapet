const Anthropic = require('@anthropic-ai/sdk')

const conf = require('@open-condo/config')
const { getSchemaCtx, getById } = require('@open-condo/keystone/schema')

const { AbstractAdapter } = require('./AbstractAdapter')

const { ASSISTANT_SYSTEM_PROMPT } = require('../prompts/assistantSystemPrompt')
const { getAssistantTools } = require('../tools')

// NOTE: kept separate from AI_ADAPTERS_CONFIG (used by Flowise/N8N) since this adapter talks
// directly to Anthropic's API rather than to an externally-hosted flow.
const ANTHROPIC_API_KEY = conf.ANTHROPIC_API_KEY
const ANTHROPIC_MODEL = conf.AI_ANTHROPIC_MODEL || 'claude-sonnet-5'
// NOTE: this is a tool-calling/extraction workload against a small, fixed tool surface,
// not open-ended coding/agentic work -- "medium" effort is the pragmatic default.
// Override per-deployment via AI_ANTHROPIC_EFFORT if evals show a different level is warranted.
const ANTHROPIC_EFFORT = conf.AI_ANTHROPIC_EFFORT || 'medium'
const ANTHROPIC_MAX_TOKENS = Number(conf.AI_ANTHROPIC_MAX_TOKENS) || 4096

/**
 * In-process LLM tool-calling adapter.
 *
 * Unlike FlowiseAdapter/N8NAdapter (which POST to an externally-hosted no-code flow),
 * this adapter runs the entire tool-calling loop in this process, using the Anthropic
 * Messages API's Tool Runner. Every tool the model can call is implemented in
 * `@condo/domains/ai/tools` and executes via `execGqlAsUser`, so every read/write the
 * assistant performs is subject to the SAME access-control rules (`access/*.js`) a human
 * staff member would face -- there is no separate "AI is admin" code path.
 */
class AnthropicToolCallingAdapter extends AbstractAdapter {
    #isConfigured = false
    #client = null

    constructor () {
        super()

        this.#isConfigured = !!ANTHROPIC_API_KEY
        if (!this.#isConfigured) {
            console.warn('AnthropicToolCallingAdapter not configured (missing ANTHROPIC_API_KEY)!')
        } else {
            this.#client = new Anthropic({ apiKey: ANTHROPIC_API_KEY })
        }
    }

    get isConfigured () {
        return this.#isConfigured
    }

    /**
     * @param {string} predictUrl - unused: this adapter never crosses an HTTP boundary
     * @param {{ userInput: string, userData: { userId: string, organizationId?: string }, locale?: string }} context
     * @param {string} flowType
     * @return {Promise<{result: object, _response: any}>}
     */
    async execute (predictUrl, context, flowType) {
        if (!this.isConfigured) {
            throw new Error('AnthropicToolCallingAdapter not configured!')
        }

        const { userInput, userData } = context || {}
        const userId = userData?.userId
        const organizationId = userData?.organizationId

        if (!userInput) throw new Error('AnthropicToolCallingAdapter: missing "userInput" in flow context')
        if (!userId) throw new Error('AnthropicToolCallingAdapter: missing "userData.userId" in flow context')

        const actingUser = await getById('User', userId)
        if (!actingUser || actingUser.deletedAt) {
            throw new Error(`AnthropicToolCallingAdapter: user "${userId}" not found`)
        }

        // NOTE: the raw keystone instance is the "context" transport `execGqlAsUser` expects (same
        // pattern as packages/webhooks/tasks/sendWebhook.js) -- it rebuilds an authenticated
        // execution context from `actingUser` internally with `skipAccessControl: false`, so the
        // actual authorization decision is made per-tool-call against the real `access/*.js` rules,
        // exactly as if `actingUser` made the call themselves.
        const { keystone } = getSchemaCtx('User')

        let toolCallCount = 0
        const tools = getAssistantTools({
            keystoneContext: keystone,
            actingUser,
            organizationId,
            onToolCall: () => { toolCallCount += 1 },
        })

        const runner = this.#client.beta.messages.toolRunner({
            model: ANTHROPIC_MODEL,
            max_tokens: ANTHROPIC_MAX_TOKENS,
            output_config: { effort: ANTHROPIC_EFFORT },
            system: ASSISTANT_SYSTEM_PROMPT,
            tools,
            messages: [{ role: 'user', content: userInput }],
        })

        const finalMessage = await runner

        const textBlock = (finalMessage.content || []).find((block) => block.type === 'text')
        const answer = textBlock?.text || ''

        return {
            result: {
                answer,
                toolCallCount,
                // NOTE: cheap, non-blocking grounding signal (see plan doc) -- a data-dependent
                // question answered with zero tool calls is worth flagging for review, not blocking.
                groundingWarning: toolCallCount === 0,
            },
            _response: {
                model: finalMessage.model,
                stopReason: finalMessage.stop_reason,
                usage: finalMessage.usage,
            },
        }
    }
}

module.exports = {
    AnthropicToolCallingAdapter,
}
