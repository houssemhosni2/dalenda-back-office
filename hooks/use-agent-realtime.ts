"use client";

/**
 * Minimal stub for the agent realtime WebSocket hook used by Achref's
 * permission-modal. The real version opens a socket to the brain backend
 * and pushes permission requests in real time. We don't have the brain
 * realtime stack wired in the back-office yet, so this returns an idle
 * connection with no pending permissions — every call is a no-op.
 *
 * Plug the full implementation here once we have:
 *   - lib/api-client.ts (brainClient)
 *   - NEXT_PUBLIC_BRAIN_WS_URL env var
 *   - JWT-based WS auth token
 */

import { useCallback } from "react";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type AgentEvent =
  | { type: "connected"; user_id: number; timestamp: string }
  | { type: "ping"; timestamp: string }
  | { type: "agent_online"; agent_id: string; timestamp: string }
  | { type: "agent_offline"; agent_id: string; timestamp: string }
  | { type: "permission_request"; agent_id: string; command_id: string; skill_name: string; description: string; risk_level: RiskLevel }
  | { type: "skill_result"; agent_id: string; command_id: string; success: boolean; data?: unknown; error?: string | null; execution_time_ms: number; timestamp: string }
  | { type: "skills_updated"; agent_id: string; skills_count: number }
  | { type: "email_reminder_triggered"; reminder_id: number; email_id: string; account_id: number; email_subject: string; note?: string; remind_at: string; triggered_at: string };

export type PermissionRequest = Extract<AgentEvent, { type: "permission_request" }>;
export type SkillResult = Extract<AgentEvent, { type: "skill_result" }>;
export type EmailReminderTriggered = Extract<AgentEvent, { type: "email_reminder_triggered" }>;

export const EMAIL_REMINDER_EVENT = "email-reminder-triggered" as const;

export type ConnectionStatus = "idle" | "connecting" | "open" | "reconnecting" | "closed" | "unauthorized";

interface UseAgentRealtimeOptions {
  enabled?: boolean;
  onEvent?: (evt: AgentEvent) => void;
  onPermissionRequest?: (evt: PermissionRequest) => void;
  onSkillResult?: (evt: SkillResult) => void;
}

interface UseAgentRealtimeResult {
  status: ConnectionStatus;
  isConnected: boolean;
  onlineAgents: Set<string>;
  pendingPermissions: PermissionRequest[];
  respondPermission: (agentId: string, commandId: string, granted: boolean) => Promise<boolean>;
  dismissPermission: (commandId: string) => void;
  reconnect: () => void;
}

export function useAgentRealtime(_options: UseAgentRealtimeOptions = {}): UseAgentRealtimeResult {
  const respondPermission = useCallback(async (_a: string, _c: string, _g: boolean) => false, []);
  const dismissPermission = useCallback((_id: string) => {}, []);
  const reconnect = useCallback(() => {}, []);
  return {
    status: "idle",
    isConnected: false,
    onlineAgents: new Set<string>(),
    pendingPermissions: [],
    respondPermission,
    dismissPermission,
    reconnect,
  };
}
