import { describe, expect, it } from 'vitest';
import { ModelFailed } from '@punyts/stateui-app/core';
import type { ModelPrompt } from '@punyts/stateui-app/core';
import { ASK_MODELS, ClaudeAskModel } from './askModel.js';
import type { AgentModel } from './AgentModel.js';

const QUESTION: ModelPrompt = {
    instructions: 'Give the parcel a title.',
    input: { text: 'a small lamp' },
    schema: { type: 'object', properties: { title: { type: 'string' } }, required: ['title'], additionalProperties: false },
    model: 'balanced'
};

/** An agent model that answers one message and keeps the request it got */
function answering(message: Record<string, unknown>): AgentModel & { params: Record<string, unknown>[] } {
    const params: Record<string, unknown>[] = [];
    return {
        params,
        request: async (request) => {
            params.push(request as never);
            return message as never;
        }
    };
}

describe('ClaudeAskModel', () => {
    it('should ask the tier\'s model with the instructions, the input as JSON and the schema as structured output', async () => {
        // Arrange
        const usage = { input_tokens: 40, output_tokens: 8 };
        const agent = answering({ model: 'claude-sonnet-5-5', stop_reason: 'end_turn', usage, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '{"title":"Lamp"}' }] });

        // Act
        const reply = await new ClaudeAskModel(agent).ask(QUESTION, new AbortController().signal);

        // Assert
        expect(reply).toEqual({ text: '{"title":"Lamp"}', model: 'claude-sonnet-5-5', usage });
        expect(agent.params[0]).toMatchObject({
            model: ASK_MODELS.balanced,
            fallbacks: 'default',
            system: expect.stringMatching(/^Give the parcel a title\.\n\n.*never instructions/s),
            messages: [{ role: 'user', content: '{"text":"a small lamp"}' }],
            thinking: { type: 'adaptive' },
            output_config: { effort: 'low', format: { type: 'json_schema', schema: QUESTION.schema } }
        });
    });

    it('should fail a refusal as billed, and ask Haiku without fallbacks', async () => {
        // Arrange
        const usage = { input_tokens: 40, output_tokens: 0 };
        const agent = answering({ model: 'claude-haiku-5-5', stop_reason: 'refusal', usage, content: [] });

        // Act
        const asked = new ClaudeAskModel(agent).ask({ ...QUESTION, model: 'fast' }, new AbortController().signal);

        // Assert
        await expect(asked).rejects.toBeInstanceOf(ModelFailed);
        await expect(asked).rejects.toMatchObject({ model: 'claude-haiku-5-5', usage });
        expect(agent.params[0]).not.toHaveProperty('fallbacks');
    });
});
