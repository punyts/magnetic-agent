# Changelog

## Unreleased
- **`webTools` names its web fetch tool `fetchTool`.** A local named `fetch` read as a network call to the hard IP scan
  (statenet-server's `src/hardipGuarantees.test.ts`).
- **Only `AgentModel.ts` imports the Claude SDK as a value.** `isBadToolJson`, `isMissingKey` and the new `isRateLimited` moved from `AgentTurns.ts` to `AgentModel.ts`, whose `ClaudeModel` gives its client the http transport; `AgentTurns.ts` imports the SDK's types only, as statenet-server's `src/hardipGuarantees.test.ts` requires. Test: `npm test`.
- **The Claude API's requests go through the http primitive.** `ClaudeModel` makes its SDK client with `fetch: transportFetch(pinnedTransport())`, so the SDK holds no network of its own. Covered by statenet-server's `src/hardipGuarantees.test.ts`.
- **`ClaudeAskModel` is an `EdgeModelProvider`.** Breaking. It takes stateui-app's `ModelPrompt`, answers a `ModelAnswer` and fails with stateui-app's `ModelFailed`. Test: `src/askModel.test.ts`.
- **`ClaudeAskModel`, the model of statenet's `ask` effect.** An `EdgeModel` over `AgentModel`: the prompt's strength picks Haiku 5.5, Sonnet 5.5 or Opus 5.5 (`ASK_MODELS`), the instructions are the system prompt, the input is the user message as JSON, the answer schema is structured output (`output_config.format`) with adaptive thinking at low effort, and Sonnet and Opus fall back server-side on a refusal. A refusal, an answer cut at its token limit or a partial answer fails as `ModelFailed` with what was billed. Test: `src/askModel.test.ts`.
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
