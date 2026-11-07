import { createGeminiProvider } from "./gemini";
import { createOpenAIProvider } from "./openai";
import type { LLMProvider, ProviderName } from "./types";

export type { LLMProvider, ProviderName } from "./types";
export { ProviderError } from "./types";

/**
 * Resolves the configured provider from the environment, or `null` when no key is set
 * (KAI then answers in deterministic fallback mode).
 *
 *  - KAI_PROVIDER picks gemini | openai explicitly. If that provider's key is missing, the
 *    other configured provider is used with its own defaults.
 *  - Unset KAI_PROVIDER → Gemini if GEMINI_API_KEY is set, else OpenAI.
 *  - KAI_MODEL / KAI_EMBED_MODEL override the model ids of the provider they were meant for.
 *
 * Env is read on every call (cheap) so key rotation needs no redeploy and tests can toggle it.
 */
export function getProvider(env: Record<string, string | undefined> = process.env): LLMProvider | null {
  const keys: Record<ProviderName, string | undefined> = {
    gemini: env.GEMINI_API_KEY?.trim() || undefined,
    openai: env.OPENAI_API_KEY?.trim() || undefined,
  };
  const requested = env.KAI_PROVIDER?.trim().toLowerCase();
  const preferred: ProviderName | undefined =
    requested === "gemini" || requested === "openai" ? requested : undefined;

  let name: ProviderName | undefined;
  if (preferred && keys[preferred]) name = preferred;
  else if (keys.gemini) name = "gemini";
  else if (keys.openai) name = "openai";
  if (!name) return null;

  // Only honour model overrides when they were aimed at the provider we ended up with.
  const overridesApply = !preferred || preferred === name;
  const model = overridesApply ? env.KAI_MODEL?.trim() || undefined : undefined;
  const embedModel = overridesApply ? env.KAI_EMBED_MODEL?.trim() || undefined : undefined;
  const apiKey = keys[name] as string;

  return name === "gemini"
    ? createGeminiProvider({ apiKey, model, embedModel })
    : createOpenAIProvider({ apiKey, model, embedModel });
}
