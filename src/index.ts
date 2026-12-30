/**
 * Magnetic's agent: the turn loop, system prompt, model and web tools behind statenet's `EdgeAgent` port. A provider
 * passes `magneticAgent(...)` to the edge as `agent.make` (docs/design/magnetic-agent-repo.md)
 */
export * from './AgentModel.js';
export * from './AgentTurns.js';
export * from './imageHosts.js';
export * from './instructions.js';
export * from './magneticAgent.js';
export * from './models.js';
export * from './webTools.js';
export * from './askModel.js';
