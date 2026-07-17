import type { ExtensionSettings } from "../types";

const SYSTEM_PROMPT = `You are a translator and dictionary. The user will give you a word or phrase in any language. Reply with ONLY a brief, plain-English meaning in 1-2 sentences. No labels, no formatting, no preamble — just the meaning. IMPORTANT! REPLY IN ENGLISH ONLY.`;

export interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onDone: (fullText: string) => void;
  onError: (error: string) => void;
}

export function translateStream(
  text: string,
  settings: ExtensionSettings,
  callbacks: StreamCallbacks,
  signal: AbortSignal,
): void {
  if (settings.model.startsWith("gemini")) {
    streamGemini(text, settings, callbacks, signal);
  } else {
    streamOpenAI(text, settings, callbacks, signal);
  }
}

async function streamOpenAI(
  text: string,
  settings: ExtensionSettings,
  { onChunk, onDone, onError }: StreamCallbacks,
  signal: AbortSignal,
): Promise<void> {
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
        stream: true,
        max_tokens: 150,
        temperature: 0.3,
      }),
      signal,
    });

    if (!res.ok) {
      const body = await res.text();
      onError(parseAPIError(res.status, body));
      return;
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let full = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = decoder.decode(value, { stream: true });
      const lines = text.split("\n").filter((l) => l.startsWith("data: "));

      for (const line of lines) {
        const data = line.slice(6);
        if (data === "[DONE]") continue;

        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) {
            full += delta;
            onChunk(delta);
          }
        } catch {
          // partial JSON line, skip
        }
      }
    }

    onDone(full);
  } catch (err: unknown) {
    if (signal.aborted) return;
    onError(errorMessage(err));
  }
}

async function streamGemini(
  text: string,
  settings: ExtensionSettings,
  { onChunk, onDone, onError }: StreamCallbacks,
  signal: AbortSignal,
): Promise<void> {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${settings.model}:streamGenerateContent?alt=sse&key=${settings.apiKey}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          { role: "user", parts: [{ text: `${SYSTEM_PROMPT}\n\n${text}` }] },
        ],
        generationConfig: {
          maxOutputTokens: 150,
          temperature: 0.3,
        },
      }),
      signal,
    });

    if (!res.ok) {
      const body = await res.text();
      onError(parseAPIError(res.status, body));
      return;
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let full = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

      for (const line of lines) {
        try {
          const json = JSON.parse(line.slice(6));
          const part = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (part) {
            full += part;
            onChunk(part);
          }
        } catch {
          // partial JSON, skip
        }
      }
    }

    onDone(full);
  } catch (err: unknown) {
    if (signal.aborted) return;
    onError(errorMessage(err));
  }
}

function parseAPIError(status: number, body: string): string {
  if (status === 401 || status === 403) {
    return "Invalid API key. Check your key in extension settings.";
  }
  if (status === 429) {
    return "Rate limited. Please try again in a moment.";
  }
  try {
    const json = JSON.parse(body);
    return json.error?.message || `API error (${status})`;
  } catch {
    return `API error (${status})`;
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Unknown error occurred.";
}
