import type { AgentHost, EdgeAgent, EdgeAgentFactory } from '@punyts/statenet/edge';
import { ClaudeModel } from './AgentModel.js';
import type { AgentModel } from './AgentModel.js';
import { AgentTurns, DEFAULT_TURN_LIMITS } from './AgentTurns.js';
import type { TurnLimits, TurnWorkspace } from './AgentTurns.js';
import { agentSystemPrompt } from './instructions.js';
import { AGENT_MODELS, DEFAULT_AGENT_MODEL, modelChoice } from './models.js';

export type AgentEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

export interface MagneticAgentOptions {
    /** Replaces the Claude API, for tests and `--mock-agent` */
    readonly model?: AgentModel;
    /** The model of a turn that names none; default `claude-haiku-5-5` */
    readonly modelName?: string;
    /** The models people may pick in the editor; default Haiku, Sonnet and Opus 5.5 (`AGENT_MODELS`) */
    readonly models?: readonly string[];
    /** Default `high` */
    readonly effort?: AgentEffort;
    readonly limits?: TurnLimits;
}

/**
 * Magnetic's agent for the edge (statenet's `EdgeAgent` port): the turn loop over the Claude API with Magnetic's
 * system prompt, built once and the same for every person, so it is cached
 */
export function magneticAgent(options: MagneticAgentOptions = {}): EdgeAgentFactory {
    return (host: AgentHost): EdgeAgent => {
        const limits = options.limits ?? DEFAULT_TURN_LIMITS;
        let system: string | undefined;
        const turns = new AgentTurns({
            model: options.model ?? new ClaudeModel(),
            modelName: options.modelName ?? DEFAULT_AGENT_MODEL,
            models: options.models ?? AGENT_MODELS.map((model) => model.id),
            effort: options.effort ?? 'high',
            budgets: host.budgets,
            chats: host.chats,
            browser: host.browser,
            limits,
            report: host.report,
            workspaceRefusal: (workspaceId) => host.workspaceRefusal(workspaceId),
            connectionFacts: (workspaceId) => host.connectionFacts(workspaceId),
            workspace: async (userId, workspaceId): Promise<TurnWorkspace> => {
                const lent = await host.workspace(userId, workspaceId);
                try {
                    system ??= agentSystemPrompt(lent.services, host.browser, limits.toolCalls, lent.tools.some((tool) => tool.name === 'knowledge_search'));
                    return { tools: lent.tools, kits: lent.kits, system, release: () => lent.release() };
                } catch (error) {
                    lent.release();
                    throw error;
                }
            }
        });
        return {
            models: turns.models.map(modelChoice),
            start: (...args) => turns.start(...args),
            refusal: (userId, app) => turns.refusal(userId, app),
            stop: (userId) => turns.stop(userId),
            isRunning: (userId) => turns.isRunning(userId),
            subscribe: (...args) => turns.subscribe(...args),
            stopAll: () => turns.stopAll()
        };
    };
}
