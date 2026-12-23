import { describe, expect, it } from 'vitest';
import { KNOWLEDGE_INSTRUCTIONS } from '@punyts/statenet/edge';
import { agentSystemPrompt, magneticInstructions } from './instructions.js';

describe("The agent's instructions", () => {
    it('should tell an agent with a browser to look at what it built, and one without that it cannot', () => {
        // Act
        const withBrowser = magneticInstructions(true, 40);
        const without = magneticInstructions(false, 40);

        // Assert
        expect(withBrowser).toContain('then ui_screenshot each screen you changed');
        expect(withBrowser).not.toContain('are not available here');
        expect(without).toContain('ui_preview, ui_screenshot and ui_interact are not available here');
    });

    it('should tell the agent that the person already watches the live view, which an MCP client is told to open', () => {
        // Act
        const instructions = agentSystemPrompt({ categoryIndex: [], presets: [] }, true, 40);

        // Assert
        expect(instructions).toContain('open its url in a browser for the user');
        expect(instructions).toContain('which the person already watches: do not open one for them');
    });

    it('should tell the agent the tool-call limit of a turn from the limits', () => {
        // Act
        const instructions = magneticInstructions(false, 25);

        // Assert
        expect(instructions).toContain('Each turn has a limit of 25 tool calls');
        expect(instructions).not.toContain('{toolCalls}');
    });

    it('should tell the agent how to use knowledge_search only when the server has it', () => {
        // Act
        const withKnowledge = agentSystemPrompt({ categoryIndex: [], presets: [] }, false, 40, true);
        const without = agentSystemPrompt({ categoryIndex: [], presets: [] }, false, 40);

        // Assert
        expect(withKnowledge).toContain(KNOWLEDGE_INSTRUCTIONS);
        expect(without).not.toContain('knowledge_search');
    });
});
