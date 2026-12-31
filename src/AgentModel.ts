import Anthropic from '@anthropic-ai/sdk';
import type { BetaMessage, BetaMessageStreamParams } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { costOf, pinnedTransport, transportFetch } from '@punyts/statenet/edge';

export type ModelRequest = BetaMessageStreamParams;
export type ModelMessage = BetaMessage;

/** What the model says while a request streams */
export interface ModelListener {
    /** A piece of the visible answer */
    text(delta: string): void;
    /** A progress note between tool calls (`thinking.display: "updates"`) */
    note(delta: string): void;
}

/** What a request that failed or was stopped had streamed: the model and the usage of its answer so far */
export interface PartialAnswer {
    readonly model: string;
    readonly usage: ModelMessage['usage'];
}

const partials = new WeakMap<object, PartialAnswer>();

/** Marks the error a request rejected with with what it had streamed, which the API bills */
export function withPartialAnswer<T>(error: T, partial: PartialAnswer): T {
    if (typeof error === 'object' && error !== null) partials.set(error, partial);
    return error;
}

/** What the request that rejected with this error had streamed, if it had started an answer */
export function partialAnswerOf(error: unknown): PartialAnswer | undefined {
    return typeof error === 'object' && error !== null ? partials.get(error) : undefined;
}

/**
 * One request to the model, streamed. The port the agent loop talks to, so tests can play recorded answers instead
 * of calling the API
 */
export interface AgentModel {
    request(params: ModelRequest, listener: ModelListener, signal: AbortSignal): Promise<ModelMessage>;
}

/** How long the Claude API may take to start its answer; the stream then runs as long as it needs */
const ANSWER_START_MS = 600_000;

/**
 * The Claude API, through the official SDK. Credentials come from the environment (`ANTHROPIC_API_KEY` and the rest);
 * the client is made at the first request, so a server without them starts and only its agent turns fail. The SDK's
 * requests go out through the http primitive's pinned transport (`transportFetch`), so it holds no network of its own
 */
export class ClaudeModel implements AgentModel {
    private client: Anthropic | undefined;

    constructor(private readonly given?: Anthropic) {}

    async request(params: ModelRequest, listener: ModelListener, signal: AbortSignal): Promise<ModelMessage> {
        this.client ??= this.given ?? new Anthropic({ fetch: transportFetch(pinnedTransport(), { timeoutMs: ANSWER_START_MS }) });
        const stream = this.client.beta.messages.stream(params, { signal });
        // The model the answer started on: after a fallback block the stream's message names the fallback model
        let started: string | undefined;
        stream.on('streamEvent', (event) => {
            if (event.type === 'message_start') started = event.message.model;
        });
        stream.on('text', (delta) => listener.text(delta));
        stream.on('thinking', (delta) => listener.note(delta));
        try {
            return await stream.finalMessage();
        } catch (error) {
            // The usage of the answer so far: its input from the start, its output as of the last usage the stream sent
            const snapshot = stream.currentMessage;
            throw snapshot === undefined ? error : withPartialAnswer(error, { model: partialModel(started ?? snapshot.model, snapshot.model, snapshot.usage), usage: snapshot.usage });
        }
    }
}

/**
 * The model a partial answer is priced at. With `usage.iterations` each entry names its model, and an entry without one
 * is the request's, the model the answer started on. Without them the usage mixes the started model's input with what
 * a fallback model may have written since, so it is priced at the dearer of the two: a budget never runs long
 */
export function partialModel(started: string, served: string, usage: ModelMessage['usage']): string {
    if (started === served || (usage.iterations ?? []).length > 0) return started;
    return costOf(served, usage) > costOf(started, usage) ? served : started;
}

/**
 * A tool input the model streamed that is not JSON: the SDK rejects the stream with a SyntaxError, or with its own
 * error naming the tool parameter JSON. Never an API error
 */
export function isBadToolJson(error: unknown): boolean {
    if (error instanceof Anthropic.APIError || !(error instanceof Error)) return false;
    return error instanceof SyntaxError || /tool parameter JSON/i.test(error.message);
}

/** No usable API key: an authentication error from the API, or the SDK finding no key. The message is not searched further, as it may quote the model's text */
export function isMissingKey(error: unknown): boolean {
    if (error instanceof Anthropic.AuthenticationError) return true;
    return !(error instanceof Anthropic.APIError) && error instanceof Error && !isBadToolJson(error) && error.message.startsWith('Could not resolve authentication method');
}

/** The API refused the request for its rate limit */
export function isRateLimited(error: unknown): boolean {
    return error instanceof Anthropic.RateLimitError;
}
