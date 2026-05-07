/**
 * Official brand icons for each LLM provider.
 * Uses @remixicon/react for providers that have official icons there,
 * and inline SVG for the rest (Mistral, Cohere, Llama).
 */

import React from "react";
import {
  RiOpenaiFill,
  RiAnthropicFill,
  RiClaudeFill,
  RiGeminiFill,
  RiMetaFill,
  RiDeepseekFill,
  RiPerplexityFill,
} from "@remixicon/react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LLMIconProps {
  /** Size in px — applied to width & height */
  size?: number;
  className?: string;
}

// ── Dalenda IA ──────────────────────────────────────────────────────────────────
export function DalendaIcon({ size = 16, className }: LLMIconProps) {
  return (
    <Sparkles
      style={{ width: size, height: size }}
      className={cn("text-amber-400", className)}
    />
  );
}

// ── OpenAI ────────────────────────────────────────────────────────────────────
export function OpenAIIcon({ size = 16, className }: LLMIconProps) {
  return (
    <RiOpenaiFill
      style={{ width: size, height: size }}
      className={cn("text-[#10b981]", className)}
    />
  );
}

// ── Anthropic ─────────────────────────────────────────────────────────────────
export function AnthropicIcon({ size = 16, className }: LLMIconProps) {
  return (
    <RiAnthropicFill
      style={{ width: size, height: size }}
      className={cn("text-[#f97316]", className)}
    />
  );
}

// ── Claude (used when we want to show "Claude" specifically) ──────────────────
export function ClaudeIcon({ size = 16, className }: LLMIconProps) {
  return (
    <RiClaudeFill
      style={{ width: size, height: size }}
      className={cn("text-[#f97316]", className)}
    />
  );
}

// ── Google Gemini ─────────────────────────────────────────────────────────────
export function GeminiIcon({ size = 16, className }: LLMIconProps) {
  return (
    <RiGeminiFill
      style={{ width: size, height: size }}
      className={cn("text-[#3b82f6]", className)}
    />
  );
}

// ── Mistral ───────────────────────────────────────────────────────────────────
// Official Mistral logo: coloured squares arranged in a stylised "M" grid
export function MistralIcon({ size = 16, className }: LLMIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Row 1 */}
      <rect x="0"  y="0"  width="6" height="6" fill="#f43f5e" />
      <rect x="9"  y="0"  width="6" height="6" fill="#f43f5e" />
      <rect x="18" y="0"  width="6" height="6" fill="#f43f5e" />
      {/* Row 2 */}
      <rect x="0"  y="9"  width="6" height="6" fill="#f43f5e" />
      <rect x="9"  y="9"  width="6" height="6" fill="#fb7185" />
      {/* Row 3 */}
      <rect x="0"  y="18" width="6" height="6" fill="#f43f5e" />
      <rect x="9"  y="18" width="6" height="6" fill="#f43f5e" />
      <rect x="18" y="18" width="6" height="6" fill="#f43f5e" />
    </svg>
  );
}

// ── Meta / Llama ──────────────────────────────────────────────────────────────
export function MetaIcon({ size = 16, className }: LLMIconProps) {
  return (
    <RiMetaFill
      style={{ width: size, height: size }}
      className={cn("text-[#1d4ed8]", className)}
    />
  );
}

// ── DeepSeek ──────────────────────────────────────────────────────────────────
export function DeepSeekIcon({ size = 16, className }: LLMIconProps) {
  return (
    <RiDeepseekFill
      style={{ width: size, height: size }}
      className={cn("text-[#4f46e5]", className)}
    />
  );
}

// ── Cohere ────────────────────────────────────────────────────────────────────
// Simple "C" coral circle (Cohere's brand)
export function CohereIcon({ size = 16, className }: LLMIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="12" cy="12" r="11" fill="#0d9488" />
      <circle cx="12" cy="8"  r="3.5" fill="white" />
      <circle cx="7"  cy="15" r="2.5" fill="white" opacity="0.85" />
      <circle cx="17" cy="15" r="2.5" fill="white" opacity="0.7" />
    </svg>
  );
}

// ── Perplexity ────────────────────────────────────────────────────────────────
export function PerplexityIcon({ size = 16, className }: LLMIconProps) {
  return (
    <RiPerplexityFill
      style={{ width: size, height: size }}
      className={cn("text-[#06b6d4]", className)}
    />
  );
}

// ── Icon map — keyed by model id prefix ──────────────────────────────────────

export function getLLMIcon(modelId: string, size = 16, className?: string): React.ReactNode {
  if (modelId === "dalenda-ia")                              return <DalendaIcon     size={size} className={className} />;
  if (modelId.startsWith("gpt-") || modelId === "o1" || modelId === "o3" || modelId.startsWith("openai"))
                                                           return <OpenAIIcon    size={size} className={className} />;
  if (modelId.startsWith("claude-"))                      return <ClaudeIcon    size={size} className={className} />;
  if (modelId.startsWith("gemini-"))                      return <GeminiIcon    size={size} className={className} />;
  if (modelId.startsWith("mistral-"))                     return <MistralIcon   size={size} className={className} />;
  if (modelId.startsWith("llama-")||modelId.startsWith("meta-llama"))                       return <MetaIcon      size={size} className={className} />;
  if (modelId === "deepseek-r1")                          return <DeepSeekIcon  size={size} className={className} />;
  if (modelId === "command-r-plus")                       return <CohereIcon    size={size} className={className} />;
  if (modelId === "perplexity")                           return <PerplexityIcon size={size} className={className} />;
  // fallback
  return <span style={{ width: size, height: size, background: "#888", borderRadius: "50%", display: "inline-block" }} />;
}
