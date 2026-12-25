# Changelog

## Unreleased
- **The short path chooses a presentation facet.** Its first step makes the theme from a preset, then a presentation
  facet that suits the subject (`ui_guide presentation`). Test: `npm test`.
- **Magnetic's agent in its own repo.** The turn loop (`AgentTurns`), the Claude API port (`AgentModel`,
  `ClaudeModel`), Magnetic's system prompt (`instructions.ts`), the model menu (`models.ts`), the API's web tools
  (`webTools.ts`), the image-host rule after a web call (`imageHosts.ts`) and the scripted `MockAgentModel`
  (`./testing`) moved here from statenet's edge, under FSL-1.1-ALv2 (docs/design/magnetic-agent-repo.md).
  `magneticAgent(options)` makes the edge's agent (statenet's `EdgeAgentFactory`) from the model, models, effort and
  limits, and builds the system prompt once from the first workspace it is lent. Tests: `src/AgentTurns.test.ts`,
  `src/AgentModel.test.ts`, `src/webTools.test.ts`, `src/imageHosts.test.ts`, `src/instructions.test.ts`,
  `src/testing/mockAgentModel.test.ts`; the routes through HTTP in statenet-server's `src/server/agentRoutes.test.ts`.
