import "server-only";
import type { AIProvider } from "./types";
import { FallbackProvider } from "./fallback";
import { AnthropicProvider } from "./anthropic";
import { OpenAIProvider } from "./openai";

let cached: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (cached) return cached;

  const configured = (process.env.AI_PROVIDER || "none").toLowerCase();
  if (configured === "anthropic" && process.env.ANTHROPIC_API_KEY) {
    cached = new AnthropicProvider();
  } else if (configured === "openai" && process.env.OPENAI_API_KEY) {
    cached = new OpenAIProvider();
  } else {
    cached = new FallbackProvider();
  }
  return cached;
}

export function isGenerativeAIEnabled(): boolean {
  return getAIProvider().name !== "none";
}

export * from "./types";
