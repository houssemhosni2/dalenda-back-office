import {
  BrainCircuitIcon,
  MailIcon,
  MessageSquareIcon,
  CloudIcon,
  WrenchIcon,
  DatabaseIcon,
  SparklesIcon,
  ServerIcon,
} from "lucide-react";

export interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "password" | "number";
  defaultValue?: string;
}

export interface ServiceDef {
  id: string;
  name: string;
  slug: string;
  color: string;
  fields: FieldDef[];
}

export interface CategoryDef {
  id: string;
  titleKey: string;
  icon: React.ElementType;
  services: ServiceDef[];
}

export interface CloudConnectResponse {
  connected?: boolean;
  connection_error?: string;
  [key: string]: unknown;
}

function toBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value == null || value.trim() === "") return fallback;
  const normalized = value.trim().toLowerCase();
  if (["true", "1", "yes", "y", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "n", "off"].includes(normalized)) return false;
  return fallback;
}

function toNumber(value: string | undefined, fallback: number): number {
  if (value == null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toNullableNumber(value: string | undefined): number | null {
  if (value == null) return null;
  const trimmed = value.trim().toLowerCase();
  if (trimmed === "" || trimmed === "null" || trimmed === "none") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function getApiBaseUrl(): string {
  return "/api/rag";
}

export const CATEGORIES: CategoryDef[] = [
  {
    id: "ai",
    titleKey: "settings_connectivity.cat_ai",
    icon: BrainCircuitIcon,
    services: [
      { id: "groq", name: "Groq", slug: "groq", color: "bg-orange-500", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "openai", name: "OpenAI", slug: "openai", color: "bg-gray-900", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "anthropic", name: "Anthropic", slug: "anthropic", color: "bg-[#d4a27f]", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "google_gemini", name: "Google Gemini", slug: "googlegemini", color: "bg-blue-500", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "mistral", name: "Mistral", slug: "mistral", color: "bg-orange-600", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "cohere", name: "Cohere", slug: "cohere", color: "bg-teal-500", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
    ],
  },
  {
    id: "email",
    titleKey: "settings_connectivity.cat_email",
    icon: MailIcon,
    services: [
      { id: "gmail", name: "Gmail", slug: "gmail", color: "bg-red-500", fields: [
        { key: "email", label: "Email" },
        { key: "app_password", label: "App Password", type: "password" },
      ]},
      { id: "outlook", name: "Outlook", slug: "microsoftoutlook", color: "bg-blue-600", fields: [
        { key: "email", label: "Email" },
        { key: "password", label: "Password", type: "password" },
      ]},
      { id: "yahoo", name: "Yahoo Mail", slug: "yahoo", color: "bg-purple-600", fields: [
        { key: "email", label: "Email" },
        { key: "app_password", label: "App Password", type: "password" },
      ]},
      { id: "custom_imap", name: "Custom IMAP", slug: "mailboxdotorg", color: "bg-gray-600", fields: [
        { key: "email", label: "Email" },
        { key: "password", label: "Password", type: "password" },
        { key: "imap_server", label: "IMAP Server" },
        { key: "imap_port", label: "IMAP Port", type: "number", defaultValue: "993" },
        { key: "smtp_server", label: "SMTP Server" },
        { key: "smtp_port", label: "SMTP Port", type: "number", defaultValue: "587" },
      ]},
    ],
  },
  {
    id: "messaging",
    titleKey: "settings_connectivity.cat_messaging",
    icon: MessageSquareIcon,
    services: [
      { id: "telegram", name: "Telegram", slug: "telegram", color: "bg-sky-500", fields: [
        { key: "bot_token", label: "Bot Token", type: "password" },
        { key: "chat_id", label: "Chat ID" },
      ]},
      { id: "discord", name: "Discord", slug: "discord", color: "bg-[#5865F2]", fields: [
        { key: "bot_token", label: "Bot Token", type: "password" },
        { key: "guild_id", label: "Guild ID" },
      ]},
      { id: "slack", name: "Slack", slug: "slack", color: "bg-[#4A154B]", fields: [
        { key: "bot_token", label: "Bot Token", type: "password" },
        { key: "workspace", label: "Workspace" },
      ]},
      { id: "whatsapp", name: "WhatsApp Business", slug: "whatsapp", color: "bg-green-500", fields: [
        { key: "api_key", label: "API Key", type: "password" },
        { key: "phone_number_id", label: "Phone Number ID" },
      ]},
    ],
  },
  {
    id: "cloud",
    titleKey: "settings_connectivity.cat_cloud",
    icon: CloudIcon,
    services: [
      { id: "google_drive", name: "Google Drive", slug: "googledrive", color: "bg-[#4285F4]", fields: [
        { key: "client_id", label: "Client ID" },
        { key: "client_secret", label: "Client Secret", type: "password" },
      ]},
      { id: "onedrive", name: "OneDrive / SharePoint", slug: "onedrive", color: "bg-blue-500", fields: [
        { key: "access_token", label: "Access Token", type: "password" },
        { key: "client_id", label: "Client ID" },
        { key: "client_secret", label: "Client Secret", type: "password" },
        { key: "tenant_id", label: "Tenant ID" },
      ]},
      { id: "dropbox", name: "Dropbox", slug: "dropbox", color: "bg-[#0061FF]", fields: [
        { key: "access_token", label: "Access Token", type: "password" },
      ]},
      { id: "notion", name: "Notion", slug: "notion", color: "bg-gray-800", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "box", name: "Box", slug: "box", color: "bg-[#0061D5]", fields: [
        { key: "client_id", label: "Client ID" },
        { key: "client_secret", label: "Client Secret", type: "password" },
      ]},
      { id: "confluence", name: "Confluence", slug: "confluence", color: "bg-[#172B4D]", fields: [
        { key: "url", label: "URL" },
        { key: "username", label: "Username" },
        { key: "api_token", label: "API Token", type: "password" },
      ]},
      { id: "coda", name: "Coda", slug: "coda", color: "bg-[#F46A54]", fields: [
        { key: "api_token", label: "API Token", type: "password" },
      ]},
      { id: "airtable", name: "Airtable", slug: "airtable", color: "bg-[#FCB400]", fields: [
        { key: "api_token", label: "API Token", type: "password" },
        { key: "base_id", label: "Base ID" },
      ]},
    ],
  },
  {
    id: "productivity",
    titleKey: "settings_connectivity.cat_productivity",
    icon: WrenchIcon,
    services: [
      { id: "n8n", name: "n8n", slug: "n8n", color: "bg-[#EA4B71]", fields: [
        { key: "url", label: "URL", placeholder: "http://..." },
        { key: "email", label: "Email" },
        { key: "password", label: "Password", type: "password" },
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "airtable", name: "Airtable", slug: "airtable", color: "bg-[#18BFFF]", fields: [
        { key: "api_key", label: "API Key", type: "password" },
        { key: "base_id", label: "Base ID" },
      ]},
      { id: "trello", name: "Trello", slug: "trello", color: "bg-[#0052CC]", fields: [
        { key: "api_key", label: "API Key", type: "password" },
        { key: "token", label: "Token", type: "password" },
      ]},
      { id: "asana", name: "Asana", slug: "asana", color: "bg-[#F06A6A]", fields: [
        { key: "personal_access_token", label: "Personal Access Token", type: "password" },
      ]},
      { id: "jira", name: "Jira", slug: "jira", color: "bg-[#0052CC]", fields: [
        { key: "url", label: "URL" },
        { key: "email", label: "Email" },
        { key: "api_token", label: "API Token", type: "password" },
      ]},
      { id: "github", name: "GitHub", slug: "github", color: "bg-[#181717]", fields: [
        { key: "personal_access_token", label: "Personal Access Token", type: "password" },
      ]},
      { id: "gitlab", name: "GitLab", slug: "gitlab", color: "bg-[#FC6D26]", fields: [
        { key: "personal_access_token", label: "Personal Access Token", type: "password" },
      ]},
    ],
  },
  {
    id: "databases",
    titleKey: "settings_connectivity.cat_databases",
    icon: DatabaseIcon,
    services: [
      { id: "postgresql", name: "PostgreSQL", slug: "postgresql", color: "bg-[#4169E1]", fields: [
        { key: "host", label: "Host" },
        { key: "port", label: "Port", type: "number", defaultValue: "5432" },
        { key: "database", label: "Database" },
        { key: "user", label: "User" },
        { key: "password", label: "Password", type: "password" },
      ]},
      { id: "mysql", name: "MySQL", slug: "mysql", color: "bg-[#4479A1]", fields: [
        { key: "host", label: "Host" },
        { key: "port", label: "Port", type: "number", defaultValue: "3306" },
        { key: "database", label: "Database" },
        { key: "user", label: "User" },
        { key: "password", label: "Password", type: "password" },
      ]},
      { id: "mongodb", name: "MongoDB", slug: "mongodb", color: "bg-[#47A248]", fields: [
        { key: "connection_string", label: "Connection String", type: "password" },
      ]},
      { id: "redis", name: "Redis", slug: "redis", color: "bg-[#DC382D]", fields: [
        { key: "host", label: "Host" },
        { key: "port", label: "Port", type: "number", defaultValue: "6379" },
        { key: "password", label: "Password", type: "password" },
      ]},
      { id: "supabase", name: "Supabase", slug: "supabase", color: "bg-[#3FCF8E]", fields: [
        { key: "url", label: "URL" },
        { key: "anon_key", label: "Anon Key", type: "password" },
      ]},
    ],
  },
  {
    id: "other",
    titleKey: "settings_connectivity.cat_other",
    icon: SparklesIcon,
    services: [
      { id: "spotify", name: "Spotify", slug: "spotify", color: "bg-[#1DB954]", fields: [
        { key: "client_id", label: "Client ID" },
        { key: "client_secret", label: "Client Secret", type: "password" },
      ]},
      { id: "twitter", name: "Twitter / X", slug: "x", color: "bg-[#000000]", fields: [
        { key: "api_key", label: "API Key", type: "password" },
        { key: "api_secret", label: "API Secret", type: "password" },
        { key: "bearer_token", label: "Bearer Token", type: "password" },
      ]},
      { id: "openweather", name: "OpenWeather", slug: "openweathermap", color: "bg-[#EB6E4B]", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "google_maps", name: "Google Maps", slug: "googlemaps", color: "bg-[#4285F4]", fields: [
        { key: "api_key", label: "API Key", type: "password" },
      ]},
      { id: "stripe", name: "Stripe", slug: "stripe", color: "bg-[#635BFF]", fields: [
        { key: "secret_key", label: "Secret Key", type: "password" },
      ]},
      { id: "twilio", name: "Twilio", slug: "twilio", color: "bg-[#F22F46]", fields: [
        { key: "account_sid", label: "Account SID" },
        { key: "auth_token", label: "Auth Token", type: "password" },
        { key: "phone_number", label: "Phone Number" },
      ]},
    ],
  },
  {
    id: "servers",
    titleKey: "settings_connectivity.cat_servers",
    icon: ServerIcon,
    services: [
      {
        id: "dalenda_session_init",
        name: "Dalenda Session Init API",
        slug: "fastapi",
        color: "bg-emerald-600",
        fields: [
          { key: "repo_id", label: "Repo ID (or null)", defaultValue: "2", placeholder: "2 or null" },
          { key: "title", label: "Title", placeholder: "Mon analyse Q4" },
          { key: "save_data", label: "Save Data (true/false)", defaultValue: "true" },
          { key: "ephemeral", label: "Ephemeral (true/false)", defaultValue: "false" },
        ]
      },
      {
        id: "dalenda_chat_message",
        name: "Dalenda Chat Message API",
        slug: "openai",
        color: "bg-sky-700",
        fields: [
          { key: "session_id", label: "Session ID", type: "number" },
          { key: "message", label: "Message", defaultValue: "Bonjour, peux-tu m'aider ?" },
          { key: "model_preference", label: "Model Preference", defaultValue: "openai/gpt-oss-120b" },
          { key: "detail_level", label: "Detail Level", defaultValue: "compact" },
          { key: "save_data", label: "Save Data (true/false)", defaultValue: "true" },
          { key: "tone_id", label: "Tone ID (optional)", type: "number" },
          { key: "force_google", label: "Force Google (true/false)", defaultValue: "false" },
        ]
      },
      {
        id: "dalenda_session_save",
        name: "Dalenda Session Save API",
        slug: "vercel",
        color: "bg-lime-700",
        fields: [
          { key: "session_id", label: "Session ID", type: "number" },
        ]
      },
      {
        id: "dalenda_session_soft_delete",
        name: "Dalenda Session Soft Delete API",
        slug: "datadog",
        color: "bg-rose-700",
        fields: [
          { key: "session_id", label: "Session ID", type: "number" },
        ]
      },
      { id: "ssh_server", name: "SSH Server", slug: "gnometerminal", color: "bg-gray-700", fields: [
        { key: "host", label: "Host" },
        { key: "port", label: "Port", type: "number", defaultValue: "22" },
        { key: "user", label: "User" },
        { key: "key_path", label: "Key Path" },
      ]},
    ],
  },
];

/** POST credentials to RAG API */
export async function saveCredentials(
  service: ServiceDef,
  values: Record<string, string>,
  storageMode: "link_only" | "full_storage" = "link_only"
) {
  const apiBaseUrl = getApiBaseUrl();

  if (service.id === "google_drive" && values.credential_type && values.credential_value) {
    const payload = {
      provider: "google_drive",
      credential_type: values.credential_type,
      credential_value: values.credential_value,
      storage_mode: storageMode,
      extra_config: {},
      account_label: values.account_label?.trim() || "default",
    };
    const res = await fetch(`${apiBaseUrl}/rag/mcp-rag/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  if (service.id === "dalenda_session_init") {
    const requestedSaveData = toBoolean(values.save_data, true);
    const ephemeral = toBoolean(values.ephemeral, false);
    const payload = {
      repo_id: toNullableNumber(values.repo_id),
      title: values.title?.trim() ? values.title.trim() : null,
      save_data: ephemeral ? false : requestedSaveData,
      ephemeral,
    };
    const res = await fetch(`${apiBaseUrl}/sessions/init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  if (service.id === "dalenda_chat_message") {
    const sessionId = toNullableNumber(values.session_id);
    if (!sessionId) {
      throw new Error("session_id is required for chat message");
    }

    const form = new FormData();
    form.set("session_id", String(sessionId));
    form.set("message", values.message?.trim() || "Bonjour");
    form.set("model_preference", values.model_preference?.trim() || "openai/gpt-oss-120b");
    form.set("detail_level", values.detail_level?.trim() || "compact");
    form.set("save_data", String(toBoolean(values.save_data, true)));
    if (values.tone_id?.trim()) {
      form.set("tone_id", String(toNumber(values.tone_id, 0)));
    }
    form.set("force_google", String(toBoolean(values.force_google, false)));

    const res = await fetch(`${apiBaseUrl}/chat/message`, {
      method: "POST",
      body: form,
    });
    return res.json();
  }

  if (service.id === "dalenda_session_save") {
    const sessionId = toNullableNumber(values.session_id);
    if (!sessionId) {
      throw new Error("session_id is required to save a session");
    }
    const res = await fetch(`${apiBaseUrl}/sessions/${sessionId}/save`, {
      method: "PATCH",
    });
    return res.json();
  }

  if (service.id === "dalenda_session_soft_delete") {
    const sessionId = toNullableNumber(values.session_id);
    if (!sessionId) {
      throw new Error("session_id is required to delete a session");
    }
    const res = await fetch(`${apiBaseUrl}/sessions/soft/${sessionId}`, {
      method: "DELETE",
    });
    return res.json();
  }

  const res = await fetch(
    `${apiBaseUrl}/rag/mcp-rag/status`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: service.id,
        credential_type: (service.fields[0]?.key ?? "api_key").replace(/_/g, ""),
        credential_value: Object.values(values).length === 1
          ? Object.values(values)[0]
          : JSON.stringify(values),
        storage_mode: storageMode,
        extra_config: {},
      }),
    }
  );
  return res.json();
}

/** Services that connect via /rag/credentials/connect (no storage_mode) */
export const CREDENTIAL_CONNECT_SERVICES = new Set(["gmail", "outlook", "coda", "airtable"]);

export async function connectCloudAccount(
  service: ServiceDef,
  values: Record<string, string>,
  storageMode: "link_only" | "full_storage" = "link_only"
): Promise<CloudConnectResponse> {
  const apiBaseUrl = getApiBaseUrl();

  if (service.id === "gmail") {
    const payload = {
      service: "gmail",
      credentials: {
        "Email": values.email?.trim() || "",
        "App Password": values.app_password?.trim() || "",
      },
      account_label: values.account_label?.trim() || "default",
    };

    console.log("[connectCloudAccount] gmail payload:", JSON.stringify(payload, null, 2));
    console.log("[connectCloudAccount] URL:", `${apiBaseUrl}/rag/credentials/connect`);
    const res = await fetch(`${apiBaseUrl}/rag/credentials/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    console.log("[connectCloudAccount] gmail response:", res.status, JSON.stringify(json));
    return json;
  }

  if (service.id === "outlook") {
    const payload = {
      service: "outlook",
      credentials: {
        "Email": values.email?.trim() || "",
        "Password": values.password?.trim() || "",
      },
      account_label: values.account_label?.trim() || "default",
    };

    const res = await fetch(`${apiBaseUrl}/rag/credentials/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });

    return res.json();
  }

  if (service.id === "coda") {
    const payload = {
      service: "coda",
      credentials: {
        "API Token": values.api_token?.trim() || "",
      },
      account_label: values.account_label?.trim() || "default",
    };

    const res = await fetch(`${apiBaseUrl}/rag/credentials/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });

    return res.json();
  }

  if (service.id === "airtable") {
    const payload = {
      service: "airtable",
      credentials: {
        "API Token": values.api_token?.trim() || "",
        "Base ID": values.base_id?.trim() || "",
      },
      account_label: values.account_label?.trim() || "default",
    };

    const res = await fetch(`${apiBaseUrl}/rag/credentials/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });

    return res.json();
  }

  if (service.id === "google_drive") {
    const payload = {
      provider: "google_drive",
      credential_type: "oauth_token",
      credential_value: values.credential_value?.trim() || "",
      storage_mode: storageMode,
      extra_config: {
        refresh_token: values.refresh_token?.trim() || "",
        client_id: values.client_id?.trim() || "",
        client_secret: values.client_secret?.trim() || "",
      },
      account_label: values.account_label?.trim() || "default",
    };

    const res = await fetch(`${apiBaseUrl}/rag/cloud/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    return res.json();
  }

  if (service.id === "onedrive") {
    const payload = {
      provider: "onedrive",
      credential_type: "access_token",
      credential_value: values.access_token?.trim() || "",
      storage_mode: storageMode,
      extra_config: {
        client_id: values.client_id?.trim() || "",
        client_secret: values.client_secret?.trim() || "",
        tenant_id: values.tenant_id?.trim() || "",
      },
      account_label: values.account_label?.trim() || "default",
    };

    const res = await fetch(`${apiBaseUrl}/rag/cloud/connect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    return res.json();
  }

  const credentialType =
    values.credential_type ||
    (service.fields[0]?.key ?? "api_key").replace(/_/g, "");

  const credentialValue =
    values.credential_value ||
    (Object.values(values).length === 1
      ? Object.values(values)[0]
      : JSON.stringify(values));

  const payload = {
    provider: values.provider || service.id,
    credential_type: credentialType,
    credential_value: credentialValue,
    storage_mode: storageMode,
    extra_config: {},
    account_label: values.account_label?.trim() || "default",
  };

  const res = await fetch(`${apiBaseUrl}/rag/cloud/connect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return res.json();
}
