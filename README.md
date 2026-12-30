# @punyts/magnetic-agent

Magnetic's agent: the builder a person talks to in the editor's chat. It runs a turn as a tool loop over the Claude
API, calling the StateUI tools of the app's workspace in process, and streams what it says and does to the editor.

It plugs into statenet's browser edge through the `EdgeAgent` port (`@punyts/statenet/edge`). statenet-server passes
it to the edge; statenet itself never imports it. Design: `docs/design/magnetic-agent-repo.md` for the split,
`docs/design/magnetic-agent-orchestration.md` for how a turn runs.

Licensed under FSL-1.1-ALv2 (`LICENSE`).

## API

- `magneticAgent(options)`: the edge's agent factory, passed as `startEdge`'s `agent.make`. Options: `model` (an
  `AgentModel`, default `ClaudeModel`), `modelName` (default `claude-haiku-5-5`), `models` (default `AGENT_MODELS`),
  `effort` (default `high`) and `limits` (default `DEFAULT_TURN_LIMITS`: 40 tool calls, 5 minutes, 32,000 tokens a
  request). The system prompt is built once, from the first workspace the edge lends, and is the same for everyone so
  it is cached.
- `AgentTurns`: the loop. One turn per person and one per app; the first message holds the earlier chat as text, the
  last turn's tool lines, the facts the person asked for and the request; each answer is charged to the ledger and the
  budgets checked again; the server runs `ui_validate` when a turn ends with unchecked writes; near a limit the model
  is told to finish, and at it one last request asks for the closing answer.
- `AgentModel`, `ClaudeModel`: one streamed request to the Claude API, with the model's text and progress notes as
  they come.
- `agentSystemPrompt`, `magneticInstructions`, `WEB_INSTRUCTIONS`: Magnetic's instructions, then statenet's StateUI
  guide (`buildServerInstructions`).
- `AGENT_MODELS`, `DEFAULT_AGENT_MODEL`, `modelChoice`: the models the editor offers.
- `webTools`, `WEB_TOOL_VERSIONS`: the API's `web_fetch` and `web_search` per model and turn.
- `TurnImageHosts`, `imageHostRefusal`: after a web call, an image loads only from a host the person named.
- `ClaudeAskModel`, `ASK_MODELS`: statenet's `EdgeModel` for the `$.functions.host.ask` effect of app logic, over an
  `AgentModel`: the prompt's strength (fast, balanced, strong) picks Haiku 5.5, Sonnet 5.5 or Opus 5.5; the answer
  model's schema is the structured output, at low effort with adaptive thinking; a refusal or a cut answer fails as
  `ModelFailed` with what was billed.
- `@punyts/magnetic-agent/testing`: `MockAgentModel`, a scripted model for `--mock-agent` and tests; no request leaves
  the machine.

## Commands

```
npm run build
npm run typecheck
npm test
```

The tests need no database or API key. The routes are tested through HTTP in statenet-server.
