"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  SettingsIcon,
  GlobeIcon,
  PaletteIcon,
  ShieldCheckIcon,
  MailIcon,
  ZapIcon,
  SlidersHorizontalIcon,
  BellIcon,
  HardDriveIcon,
  ScaleIcon,
  SaveIcon,
  CheckIcon,
  UploadIcon,
  EyeIcon,
  EyeOffIcon,
  RefreshCwIcon,
  AlertTriangleIcon,
  InfoIcon,
  LockIcon,
  UnlockIcon,
  MoonIcon,
  SunIcon,
  MonitorIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  CopyIcon,
  SendIcon,
  TestTubeIcon,
  DatabaseIcon,
  ClockIcon,
  KeyIcon,
  ImageIcon,
  FileTextIcon,
  UsersIcon,
  CreditCardIcon,
  SparklesIcon,
  WrenchIcon,
  HistoryIcon,
  XIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SettingsState {
  // General
  platformName: string;
  platformUrl: string;
  description: string;
  defaultLang: string;
  timezone: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  registrationOpen: boolean;
  // Appearance
  primaryColor: string;
  defaultTheme: string;
  loginTitle: string;
  loginSubtitle: string;
  footerText: string;
  // Security
  twoFactor: string;
  sessionDuration: string;
  maxLoginAttempts: string;
  lockoutDuration: string;
  ipWhitelist: string;
  passwordMinLength: string;
  passwordRequireUpper: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSpecial: boolean;
  passwordRenewalDays: string;
  maxSessions: string;
  // Email
  smtpHost: string;
  smtpPort: string;
  smtpEncryption: string;
  smtpUser: string;
  smtpPassword: string;
  senderEmail: string;
  senderName: string;
  // Integrations
  openaiKey: string;
  stripeKey: string;
  slackWebhook: string;
  gaId: string;
  // Limits
  maxUploadSize: string;
  allowedExtensions: string;
  globalRateLimit: string;
  maxStorageGlobal: string;
  logRetention: string;
  backupRetention: string;
  maxAiConversationLength: string;
  // Notifications
  notifyNewUser: boolean;
  notifyPaymentFailed: boolean;
  notifyContentReport: boolean;
  notifyQuotaReached: boolean;
  notifySystemError: boolean;
  notifyChannel: string;
  adminEmails: string;
  // Legal
  privacyUrl: string;
  tosUrl: string;
  cookieConsent: boolean;
  accountDeletionPolicy: string;
  dataRetentionDays: string;
  dpoEmail: string;
}

const defaultSettings: SettingsState = {
  platformName: "Jaido",
  platformUrl: "https://app.jaido.fr",
  description: "Votre plateforme de gestion intelligente",
  defaultLang: "fr",
  timezone: "Europe/Paris",
  maintenanceMode: false,
  maintenanceMessage: "Nous effectuons une maintenance. Nous serons de retour rapidement.",
  registrationOpen: true,
  primaryColor: "#7c3aed",
  defaultTheme: "system",
  loginTitle: "Bienvenue sur Jaido",
  loginSubtitle: "Connectez-vous pour accéder à votre espace de travail",
  footerText: "© 2026 Jaido — Tous droits réservés",
  twoFactor: "optional",
  sessionDuration: "24h",
  maxLoginAttempts: "5",
  lockoutDuration: "15min",
  ipWhitelist: "",
  passwordMinLength: "8",
  passwordRequireUpper: true,
  passwordRequireNumber: true,
  passwordRequireSpecial: false,
  passwordRenewalDays: "never",
  maxSessions: "5",
  smtpHost: "smtp.sendgrid.net",
  smtpPort: "587",
  smtpEncryption: "tls",
  smtpUser: "apikey",
  smtpPassword: "••••••••••••••••",
  senderEmail: "noreply@jaido.fr",
  senderName: "Jaido",
  openaiKey: "sk-••••••••••••••••••••••••",
  stripeKey: "sk_live_••••••••••••••••",
  slackWebhook: "https://hooks.slack.com/services/T00/B00/xxx",
  gaId: "G-XXXXXXXXXX",
  maxUploadSize: "100",
  allowedExtensions: ".pdf,.png,.jpg,.jpeg,.gif,.mp4,.mp3,.zip,.doc,.docx,.xls,.xlsx,.csv,.json,.svg",
  globalRateLimit: "1000",
  maxStorageGlobal: "500",
  logRetention: "90",
  backupRetention: "30",
  maxAiConversationLength: "100",
  notifyNewUser: true,
  notifyPaymentFailed: true,
  notifyContentReport: true,
  notifyQuotaReached: true,
  notifySystemError: true,
  notifyChannel: "both",
  adminEmails: "hello@tobybelhome.com, sofia.martin@gmail.com",
  privacyUrl: "https://jaido.fr/privacy",
  tosUrl: "https://jaido.fr/tos",
  cookieConsent: true,
  accountDeletionPolicy: "30days",
  dataRetentionDays: "365",
  dpoEmail: "dpo@jaido.fr",
};

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const settingsTabs = [
  { id: "general", label: "Général", icon: GlobeIcon },
  { id: "appearance", label: "Apparence", icon: PaletteIcon },
  { id: "security", label: "Sécurité", icon: ShieldCheckIcon },
  { id: "email", label: "Emails & SMTP", icon: MailIcon },
  { id: "integrations", label: "Intégrations", icon: ZapIcon },
  { id: "limits", label: "Limites", icon: SlidersHorizontalIcon },
  { id: "notifications", label: "Notifications", icon: BellIcon },
  { id: "legal", label: "Conformité", icon: ScaleIcon },
];

// ─── Reusable Components ──────────────────────────────────────────────────────

function FieldGroup({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
      {children}
    </div>
  );
}

function ToggleRow({ label, description, checked, onChange, warning }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void; warning?: boolean }) {
  return (
    <div className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${warning && checked ? "border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-900/10" : ""}`}>
      <div className="flex-1 mr-4">
        <p className="text-sm font-medium flex items-center gap-2">
          {label}
          {warning && checked && <AlertTriangleIcon className="h-3.5 w-3.5 text-red-500" />}
        </p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-primary" : "bg-muted"}`}
      >
        <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5.5" : "translate-x-0.5"}`} />
      </button>
    </div>
  );
}

function SecretField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input type={visible ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="pr-10 font-mono text-xs" />
      <button onClick={() => setVisible(!visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
        {visible ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
      </button>
    </div>
  );
}

// ─── Tab Content Components ───────────────────────────────────────────────────

function GeneralTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FieldGroup label="Nom de la plateforme" description="Affiché dans le header, emails et factures">
          <Input value={s.platformName} onChange={e => set("platformName", e.target.value)} />
        </FieldGroup>
        <FieldGroup label="URL de la plateforme">
          <Input value={s.platformUrl} onChange={e => set("platformUrl", e.target.value)} />
        </FieldGroup>
      </div>
      <FieldGroup label="Description" description="Tagline affichée sur la page de login">
        <Input value={s.description} onChange={e => set("description", e.target.value)} />
      </FieldGroup>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FieldGroup label="Langue par défaut">
          <Select value={s.defaultLang} onValueChange={v => set("defaultLang", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="fr">Français</SelectItem>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="ar">العربية</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="Fuseau horaire">
          <Select value={s.timezone} onValueChange={v => set("timezone", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Europe/Paris">Europe/Paris (UTC+1)</SelectItem>
              <SelectItem value="Europe/London">Europe/London (UTC+0)</SelectItem>
              <SelectItem value="America/New_York">America/New_York (UTC-5)</SelectItem>
              <SelectItem value="Africa/Tunis">Africa/Tunis (UTC+1)</SelectItem>
              <SelectItem value="Africa/Algiers">Africa/Algiers (UTC+1)</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
      </div>

      <div className="space-y-3">
        <ToggleRow label="Inscriptions ouvertes" description="Autoriser les nouvelles inscriptions sur la plateforme" checked={s.registrationOpen} onChange={v => set("registrationOpen", v)} />
        <ToggleRow label="Mode maintenance" description="Active une page de maintenance pour tous les utilisateurs. Seuls les admins peuvent accéder." checked={s.maintenanceMode} onChange={v => set("maintenanceMode", v)} warning />
      </div>

      <AnimatePresence>
        {s.maintenanceMode && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <FieldGroup label="Message de maintenance" description="Ce message sera affiché aux utilisateurs">
              <Textarea value={s.maintenanceMessage} onChange={e => set("maintenanceMessage", e.target.value)} rows={3} />
            </FieldGroup>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AppearanceTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  const colors = ["#7c3aed", "#2563eb", "#059669", "#dc2626", "#ea580c", "#d946ef", "#0891b2", "#4f46e5"];
  return (
    <div className="space-y-6">
      <FieldGroup label="Couleur primaire" description="Couleur principale de l'interface">
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            {colors.map(c => (
              <button key={c} onClick={() => set("primaryColor", c)} className={`h-8 w-8 rounded-full transition-all ${s.primaryColor === c ? "ring-2 ring-offset-2 ring-primary scale-110" : "hover:scale-105"}`} style={{ backgroundColor: c }} />
            ))}
          </div>
          <Input value={s.primaryColor} onChange={e => set("primaryColor", e.target.value)} className="w-28 font-mono text-xs" />
        </div>
      </FieldGroup>

      <FieldGroup label="Thème par défaut">
        <div className="flex gap-3">
          {[
            { value: "light", label: "Clair", icon: SunIcon },
            { value: "dark", label: "Sombre", icon: MoonIcon },
            { value: "system", label: "Système", icon: MonitorIcon },
          ].map(t => (
            <button key={t.value} onClick={() => set("defaultTheme", t.value)}
              className={`flex items-center gap-2 rounded-lg border px-4 py-3 transition-all ${s.defaultTheme === t.value ? "border-primary bg-primary/5 text-primary" : "hover:border-primary/30"}`}
            >
              <t.icon className="h-4 w-4" />
              <span className="text-sm font-medium">{t.label}</span>
            </button>
          ))}
        </div>
      </FieldGroup>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FieldGroup label="Titre page de login"><Input value={s.loginTitle} onChange={e => set("loginTitle", e.target.value)} /></FieldGroup>
        <FieldGroup label="Sous-titre page de login"><Input value={s.loginSubtitle} onChange={e => set("loginSubtitle", e.target.value)} /></FieldGroup>
      </div>
      <FieldGroup label="Footer personnalisé"><Input value={s.footerText} onChange={e => set("footerText", e.target.value)} /></FieldGroup>

      {/* Preview */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider mb-3">APERÇU EN DIRECT</h4>
          <div className="rounded-xl border p-6 bg-muted/20 text-center space-y-2">
            <div className="h-8 w-8 rounded-lg mx-auto" style={{ backgroundColor: s.primaryColor }} />
            <h3 className="font-bold text-lg">{s.loginTitle}</h3>
            <p className="text-sm text-muted-foreground">{s.loginSubtitle}</p>
            <button className="mt-2 rounded-lg px-6 py-2 text-sm font-medium text-white" style={{ backgroundColor: s.primaryColor }}>Se connecter</button>
            <p className="text-[10px] text-muted-foreground mt-4">{s.footerText}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SecurityTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  const planColors: Record<string, { label: string; color: string; bg: string; border: string; icon: string }> = {
    free: { label: "Free", color: "text-slate-600", bg: "bg-slate-50 dark:bg-slate-900/30", border: "border-slate-200 dark:border-slate-800", icon: "bg-slate-500" },
    starter: { label: "Starter", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20", border: "border-blue-200 dark:border-blue-900/50", icon: "bg-blue-500" },
    pro: { label: "Pro", color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/20", border: "border-violet-200 dark:border-violet-900/50", icon: "bg-violet-500" },
    enterprise: { label: "Enterprise", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20", border: "border-amber-200 dark:border-amber-900/50", icon: "bg-amber-500" },
  };

  type PlanSecurity = {
    twoFactor: string;
    sessionDuration: string;
    maxLoginAttempts: string;
    lockoutDuration: string;
    maxSessions: string;
    passwordMinLength: string;
    passwordRenewalDays: string;
    passwordRequireUpper: boolean;
    passwordRequireNumber: boolean;
    passwordRequireSpecial: boolean;
  };

  const [planConfigs, setPlanConfigs] = useState<Record<string, PlanSecurity>>({
    free: { twoFactor: "disabled", sessionDuration: "1", maxLoginAttempts: "5", lockoutDuration: "15", maxSessions: "1", passwordMinLength: "6", passwordRenewalDays: "", passwordRequireUpper: false, passwordRequireNumber: false, passwordRequireSpecial: false },
    starter: { twoFactor: "optional", sessionDuration: "8", maxLoginAttempts: "5", lockoutDuration: "15", maxSessions: "3", passwordMinLength: "8", passwordRenewalDays: "", passwordRequireUpper: true, passwordRequireNumber: true, passwordRequireSpecial: false },
    pro: { twoFactor: "optional", sessionDuration: "24", maxLoginAttempts: "10", lockoutDuration: "5", maxSessions: "5", passwordMinLength: "8", passwordRenewalDays: "90", passwordRequireUpper: true, passwordRequireNumber: true, passwordRequireSpecial: false },
    enterprise: { twoFactor: "required", sessionDuration: "168", maxLoginAttempts: "10", lockoutDuration: "5", maxSessions: "10", passwordMinLength: "12", passwordRenewalDays: "60", passwordRequireUpper: true, passwordRequireNumber: true, passwordRequireSpecial: true },
  });

  const [activePlan, setActivePlan] = useState("free");

  const updatePlan = (key: keyof PlanSecurity, value: any) => {
    setPlanConfigs(prev => ({ ...prev, [activePlan]: { ...prev[activePlan], [key]: value } }));
    set("twoFactor", value); // trigger hasChanges
  };

  const cfg = planConfigs[activePlan];
  const pcfg = planColors[activePlan];

  return (
    <div className="space-y-6">
      {/* Plan selector */}
      <div>
        <p className="text-sm font-medium mb-3">Configuration par plan</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(planColors).map(([key, plan]) => (
            <button
              key={key}
              onClick={() => setActivePlan(key)}
              className={`relative rounded-xl border-2 p-4 text-left transition-all ${
                activePlan === key
                  ? `${plan.border} ${plan.bg} shadow-sm`
                  : "border-transparent bg-muted/30 hover:bg-muted/50"
              }`}
            >
              {activePlan === key && (
                <motion.div layoutId="plan-indicator" className={`absolute top-2 right-2 h-2 w-2 rounded-full ${plan.icon}`} />
              )}
              <div className={`h-8 w-8 rounded-lg ${plan.icon} flex items-center justify-center mb-2`}>
                <ShieldCheckIcon className="h-4 w-4 text-white" />
              </div>
              <p className={`text-sm font-semibold ${plan.color}`}>{plan.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {planConfigs[key].twoFactor === "required" ? "2FA obligatoire" : planConfigs[key].twoFactor === "optional" ? "2FA optionnel" : "2FA désactivé"}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Plan-specific config */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activePlan}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          <Card className={`${pcfg.border} border-2 overflow-hidden`}>
            <div className={`h-1.5 ${pcfg.icon}`} />
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center gap-2">
                <div className={`h-6 w-6 rounded-lg ${pcfg.icon} flex items-center justify-center`}>
                  <ShieldCheckIcon className="h-3.5 w-3.5 text-white" />
                </div>
                <h3 className={`font-semibold ${pcfg.color}`}>Sécurité — {pcfg.label}</h3>
              </div>

              {/* Auth section */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">AUTHENTIFICATION</h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <FieldGroup label="2FA">
                    <Select value={cfg.twoFactor} onValueChange={v => updatePlan("twoFactor", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="disabled">Désactivé</SelectItem>
                        <SelectItem value="optional">Optionnel</SelectItem>
                        <SelectItem value="required">Obligatoire</SelectItem>
                      </SelectContent>
                    </Select>
                  </FieldGroup>
                  <FieldGroup label="Durée de session">
                    <div className="flex items-center gap-2">
                      <Input type="number" value={cfg.sessionDuration} onChange={e => updatePlan("sessionDuration", e.target.value)} className="w-20" />
                      <span className="text-xs text-muted-foreground">heures</span>
                    </div>
                  </FieldGroup>
                  <FieldGroup label="Sessions simultanées">
                    <Input type="number" value={cfg.maxSessions} onChange={e => updatePlan("maxSessions", e.target.value)} placeholder="Illimité si vide" />
                  </FieldGroup>
                </div>
              </div>

              {/* Protection section */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">PROTECTION</h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FieldGroup label="Tentatives max avant verrouillage">
                    <Input type="number" value={cfg.maxLoginAttempts} onChange={e => updatePlan("maxLoginAttempts", e.target.value)} />
                  </FieldGroup>
                  <FieldGroup label="Durée de verrouillage">
                    <div className="flex items-center gap-2">
                      <Input type="number" value={cfg.lockoutDuration} onChange={e => updatePlan("lockoutDuration", e.target.value)} className="w-20" />
                      <span className="text-xs text-muted-foreground">minutes</span>
                    </div>
                  </FieldGroup>
                </div>
              </div>

              {/* Password section */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">MOT DE PASSE</h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FieldGroup label="Longueur minimum">
                    <div className="flex items-center gap-2">
                      <Input type="number" value={cfg.passwordMinLength} onChange={e => updatePlan("passwordMinLength", e.target.value)} className="w-20" />
                      <span className="text-xs text-muted-foreground">caractères</span>
                    </div>
                  </FieldGroup>
                  <FieldGroup label="Renouvellement obligatoire">
                    <div className="flex items-center gap-2">
                      <Input type="number" value={cfg.passwordRenewalDays} onChange={e => updatePlan("passwordRenewalDays", e.target.value)} className="w-20" placeholder="—" />
                      <span className="text-xs text-muted-foreground">jours (vide = jamais)</span>
                    </div>
                  </FieldGroup>
                </div>
                <div className="space-y-2">
                  <ToggleRow label="Majuscules requises" description="Au moins une lettre majuscule" checked={cfg.passwordRequireUpper} onChange={v => updatePlan("passwordRequireUpper", v)} />
                  <ToggleRow label="Chiffres requis" description="Au moins un chiffre" checked={cfg.passwordRequireNumber} onChange={v => updatePlan("passwordRequireNumber", v)} />
                  <ToggleRow label="Caractères spéciaux requis" description="Au moins un caractère spécial (!@#$...)" checked={cfg.passwordRequireSpecial} onChange={v => updatePlan("passwordRequireSpecial", v)} />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Comparison table */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider mb-4">COMPARAISON DES PLANS</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Paramètre</th>
                  {Object.entries(planColors).map(([key, p]) => (
                    <th key={key} className={`text-center py-2 px-3 font-semibold ${p.color}`}>{p.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "2FA", key: "twoFactor" },
                  { label: "Session (h)", key: "sessionDuration" },
                  { label: "Sessions max", key: "maxSessions" },
                  { label: "Tentatives max", key: "maxLoginAttempts" },
                  { label: "Verrouillage (min)", key: "lockoutDuration" },
                  { label: "MDP min (car.)", key: "passwordMinLength" },
                  { label: "Renouvellement (j)", key: "passwordRenewalDays" },
                ].map(row => (
                  <tr key={row.key} className="border-b last:border-0">
                    <td className="py-2 pr-4 text-muted-foreground">{row.label}</td>
                    {Object.keys(planColors).map(plan => {
                      const val = (planConfigs[plan] as any)[row.key];
                      const display = val === "" || val === undefined ? "—" : val === "disabled" ? "Non" : val === "optional" ? "Optionnel" : val === "required" ? "Obligatoire" : String(val);
                      return <td key={plan} className="text-center py-2 px-3 font-medium">{display}</td>;
                    })}
                  </tr>
                ))}
                {[
                  { label: "Majuscules", key: "passwordRequireUpper" },
                  { label: "Chiffres", key: "passwordRequireNumber" },
                  { label: "Spéciaux", key: "passwordRequireSpecial" },
                ].map(row => (
                  <tr key={row.key} className="border-b last:border-0">
                    <td className="py-2 pr-4 text-muted-foreground">{row.label}</td>
                    {Object.keys(planColors).map(plan => {
                      const val = (planConfigs[plan] as any)[row.key];
                      return (
                        <td key={plan} className="text-center py-2 px-3">
                          {val ? <CheckIcon className="h-3.5 w-3.5 text-green-500 mx-auto" /> : <XIcon className="h-3.5 w-3.5 text-muted-foreground/30 mx-auto" />}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* IP Whitelist */}
      <FieldGroup label="IP Whitelist (optionnel)" description="Seules ces IPs pourront accéder au panneau admin. Une par ligne. S'applique à tous les plans.">
        <Textarea value={s.ipWhitelist} onChange={e => set("ipWhitelist", e.target.value)} placeholder="192.168.1.1&#10;10.0.0.0/24" rows={3} className="font-mono text-xs" />
      </FieldGroup>
    </div>
  );
}

function EmailTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  return (
    <div className="space-y-6">
      <Card className="border-border/50">
        <CardContent className="p-5 space-y-5">
          <h3 className="text-sm font-semibold flex items-center gap-2"><MailIcon className="h-4 w-4" /> Configuration SMTP</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldGroup label="Serveur SMTP"><Input value={s.smtpHost} onChange={e => set("smtpHost", e.target.value)} /></FieldGroup>
            <div className="grid grid-cols-2 gap-3">
              <FieldGroup label="Port"><Input value={s.smtpPort} onChange={e => set("smtpPort", e.target.value)} /></FieldGroup>
              <FieldGroup label="Encryption">
                <Select value={s.smtpEncryption} onValueChange={v => set("smtpEncryption", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="tls">TLS</SelectItem><SelectItem value="ssl">SSL</SelectItem><SelectItem value="none">Aucun</SelectItem></SelectContent>
                </Select>
              </FieldGroup>
            </div>
            <FieldGroup label="Utilisateur SMTP"><Input value={s.smtpUser} onChange={e => set("smtpUser", e.target.value)} /></FieldGroup>
            <FieldGroup label="Mot de passe SMTP"><SecretField value={s.smtpPassword} onChange={v => set("smtpPassword", v)} /></FieldGroup>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldGroup label="Email expéditeur"><Input value={s.senderEmail} onChange={e => set("senderEmail", e.target.value)} /></FieldGroup>
            <FieldGroup label="Nom expéditeur"><Input value={s.senderName} onChange={e => set("senderName", e.target.value)} /></FieldGroup>
          </div>
          <Button variant="outline" className="gap-2" onClick={() => toast.success("Email test envoyé avec succès à " + s.adminEmails.split(",")[0]?.trim())}>
            <SendIcon className="h-4 w-4" /> Envoyer un email test
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold mb-3">Templates d'email</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {["Bienvenue", "Reset mot de passe", "Facture", "Relance impayé", "Alerte quota", "Invitation workspace", "Suspension compte", "Rapport hebdomadaire"].map(tpl => (
              <div key={tpl} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/30 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  <MailIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-sm">{tpl}</span>
                </div>
                <Button variant="ghost" size="sm" className="h-7 text-xs">Modifier</Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function IntegrationsTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  const integrations = [
    { key: "openaiKey" as const, label: "OpenAI API Key", description: "Pour les fonctionnalités AI Chat et AI Images", icon: SparklesIcon, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20", connected: true },
    { key: "stripeKey" as const, label: "Stripe Secret Key", description: "Pour les paiements et abonnements", icon: CreditCardIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-900/20", connected: true },
    { key: "slackWebhook" as const, label: "Slack Webhook URL", description: "Pour les notifications admin dans Slack", icon: BellIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20", connected: true },
    { key: "gaId" as const, label: "Google Analytics ID", description: "Pour le tracking et analytics", icon: GlobeIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20", connected: !!s.gaId },
  ];

  return (
    <div className="space-y-4">
      {integrations.map(integ => (
        <Card key={integ.key} className="border-border/50">
          <CardContent className="p-5">
            <div className="flex items-start gap-4">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${integ.bg} flex-shrink-0`}>
                <integ.icon className={`h-5 w-5 ${integ.color}`} />
              </div>
              <div className="flex-1 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold">{integ.label}</h4>
                    <p className="text-xs text-muted-foreground">{integ.description}</p>
                  </div>
                  <Badge className={integ.connected ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-slate-100 text-slate-500"}>
                    {integ.connected ? "Connecté" : "Non configuré"}
                  </Badge>
                </div>
                <SecretField value={s[integ.key]} onChange={v => set(integ.key, v)} placeholder={`Entrez votre ${integ.label}...`} />
                <Button variant="outline" size="sm" className="gap-1 h-7 text-xs" onClick={() => toast.success(`Connexion ${integ.label} vérifiée`)}>
                  <RefreshCwIcon className="h-3 w-3" /> Tester la connexion
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function LimitsTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  const planColors: Record<string, { label: string; color: string; bg: string; border: string; icon: string }> = {
    free: { label: "Free", color: "text-slate-600", bg: "bg-slate-50 dark:bg-slate-900/30", border: "border-slate-200 dark:border-slate-800", icon: "bg-slate-500" },
    starter: { label: "Starter", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20", border: "border-blue-200 dark:border-blue-900/50", icon: "bg-blue-500" },
    pro: { label: "Pro", color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/20", border: "border-violet-200 dark:border-violet-900/50", icon: "bg-violet-500" },
    enterprise: { label: "Enterprise", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20", border: "border-amber-200 dark:border-amber-900/50", icon: "bg-amber-500" },
  };

  type PlanLimits = {
    maxUpload: string;
    rateLimit: string;
    storage: string;
    aiChat: string;
    aiImages: string;
    automations: string;
    apiCalls: string;
    workspaces: string;
    members: string;
    maxAiMessages: string;
  };

  const [planLimits, setPlanLimits] = useState<Record<string, PlanLimits>>({
    free: { maxUpload: "10", rateLimit: "10", storage: "0.5", aiChat: "150", aiImages: "10", automations: "0", apiCalls: "0", workspaces: "1", members: "1", maxAiMessages: "20" },
    starter: { maxUpload: "50", rateLimit: "30", storage: "5", aiChat: "3000", aiImages: "100", automations: "10", apiCalls: "0", workspaces: "3", members: "5", maxAiMessages: "50" },
    pro: { maxUpload: "100", rateLimit: "100", storage: "25", aiChat: "", aiImages: "500", automations: "50", apiCalls: "10000", workspaces: "10", members: "25", maxAiMessages: "100" },
    enterprise: { maxUpload: "500", rateLimit: "", storage: "100", aiChat: "", aiImages: "", automations: "", apiCalls: "", workspaces: "", members: "", maxAiMessages: "500" },
  });

  const [activePlan, setActivePlan] = useState("free");

  const updatePlan = (key: keyof PlanLimits, value: string) => {
    setPlanLimits(prev => ({ ...prev, [activePlan]: { ...prev[activePlan], [key]: value } }));
    set("maxUploadSize", value); // trigger hasChanges
  };

  const cfg = planLimits[activePlan];
  const pcfg = planColors[activePlan];

  const limitFields: { key: keyof PlanLimits; label: string; unit: string; description: string; icon: React.ElementType; color: string }[] = [
    { key: "maxUpload", label: "Taille max upload", unit: "Mo", description: "Par fichier", icon: UploadIcon, color: "text-blue-500" },
    { key: "rateLimit", label: "Rate limit", unit: "req/h", description: "Requêtes par heure", icon: ZapIcon, color: "text-amber-500" },
    { key: "storage", label: "Stockage", unit: "Go", description: "Espace total", icon: HardDriveIcon, color: "text-emerald-500" },
    { key: "aiChat", label: "AI Chat", unit: "req/mois", description: "Requêtes par mois", icon: SparklesIcon, color: "text-violet-500" },
    { key: "aiImages", label: "AI Images", unit: "/mois", description: "Générations par mois", icon: ImageIcon, color: "text-pink-500" },
    { key: "automations", label: "Automatisations", unit: "workflows", description: "Workflows actifs", icon: ZapIcon, color: "text-orange-500" },
    { key: "apiCalls", label: "Appels API", unit: "/jour", description: "Requêtes API par jour", icon: GlobeIcon, color: "text-cyan-500" },
    { key: "workspaces", label: "Workspaces", unit: "espaces", description: "Espaces de travail", icon: DatabaseIcon, color: "text-indigo-500" },
    { key: "members", label: "Membres", unit: "utilisateurs", description: "Par workspace", icon: UsersIcon, color: "text-rose-500" },
    { key: "maxAiMessages", label: "Messages AI", unit: "/conv.", description: "Par conversation", icon: SparklesIcon, color: "text-purple-500" },
  ];

  return (
    <div className="space-y-6">
      {/* Plan selector */}
      <div>
        <p className="text-sm font-medium mb-3">Limites par plan</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(planColors).map(([key, plan]) => (
            <button
              key={key}
              onClick={() => setActivePlan(key)}
              className={`relative rounded-xl border-2 p-4 text-left transition-all ${
                activePlan === key
                  ? `${plan.border} ${plan.bg} shadow-sm`
                  : "border-transparent bg-muted/30 hover:bg-muted/50"
              }`}
            >
              {activePlan === key && (
                <motion.div layoutId="limits-plan-indicator" className={`absolute top-2 right-2 h-2 w-2 rounded-full ${plan.icon}`} />
              )}
              <div className={`h-8 w-8 rounded-lg ${plan.icon} flex items-center justify-center mb-2`}>
                <SlidersHorizontalIcon className="h-4 w-4 text-white" />
              </div>
              <p className={`text-sm font-semibold ${plan.color}`}>{plan.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {planLimits[key].storage === "" ? "∞ Stockage" : planLimits[key].storage + " Go"}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Plan-specific limits */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activePlan}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          <Card className={`${pcfg.border} border-2 overflow-hidden`}>
            <div className={`h-1.5 ${pcfg.icon}`} />
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center gap-2">
                <div className={`h-6 w-6 rounded-lg ${pcfg.icon} flex items-center justify-center`}>
                  <SlidersHorizontalIcon className="h-3.5 w-3.5 text-white" />
                </div>
                <h3 className={`font-semibold ${pcfg.color}`}>Limites — {pcfg.label}</h3>
                <span className="text-[10px] text-muted-foreground ml-auto">Vide = illimité</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {limitFields.map(field => {
                  const val = cfg[field.key];
                  const isUnlimited = val === "";
                  return (
                    <div key={field.key} className={`rounded-lg border p-3 transition-colors ${isUnlimited ? "bg-green-50/50 dark:bg-green-900/10 border-green-200 dark:border-green-900/30" : ""}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <field.icon className={`h-3.5 w-3.5 ${field.color}`} />
                        <span className="text-xs font-medium">{field.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={val}
                          onChange={e => updatePlan(field.key, e.target.value)}
                          placeholder="∞"
                          className={`w-24 text-sm font-semibold ${isUnlimited ? "placeholder:text-green-500" : ""}`}
                        />
                        <span className="text-xs text-muted-foreground">{field.unit}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {isUnlimited ? <span className="text-green-600 font-medium">∞ Illimité</span> : field.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Global settings */}
      <Card className="border-border/50">
        <CardContent className="p-5 space-y-4">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">PARAMÈTRES GLOBAUX (TOUS LES PLANS)</h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FieldGroup label="Rétention des logs" description="Durée de conservation">
              <div className="flex items-center gap-2">
                <Input value={s.logRetention} onChange={e => set("logRetention", e.target.value)} className="w-24" type="number" />
                <span className="text-xs text-muted-foreground">jours</span>
              </div>
            </FieldGroup>
            <FieldGroup label="Rétention backups" description="Nombre de jours gardés">
              <div className="flex items-center gap-2">
                <Input value={s.backupRetention} onChange={e => set("backupRetention", e.target.value)} className="w-24" type="number" />
                <span className="text-xs text-muted-foreground">jours</span>
              </div>
            </FieldGroup>
            <FieldGroup label="Stockage global max" description="Capacité totale plateforme">
              <div className="flex items-center gap-2">
                <Input value={s.maxStorageGlobal} onChange={e => set("maxStorageGlobal", e.target.value)} className="w-24" type="number" />
                <span className="text-xs text-muted-foreground">Go</span>
              </div>
            </FieldGroup>
          </div>
          <FieldGroup label="Extensions de fichiers autorisées" description="Séparées par des virgules. Les fichiers avec d'autres extensions seront rejetés.">
            <Textarea value={s.allowedExtensions} onChange={e => set("allowedExtensions", e.target.value)} rows={2} className="font-mono text-xs" />
          </FieldGroup>
        </CardContent>
      </Card>

      {/* Comparison table */}
      <Card className="border-border/50">
        <CardContent className="p-5">
          <h4 className="text-xs font-semibold text-muted-foreground tracking-wider mb-4">COMPARAISON DES PLANS</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Ressource</th>
                  {Object.entries(planColors).map(([key, p]) => (
                    <th key={key} className={`text-center py-2 px-3 font-semibold ${p.color}`}>{p.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {limitFields.map(field => (
                  <tr key={field.key} className="border-b last:border-0">
                    <td className="py-2 pr-4 text-muted-foreground flex items-center gap-1.5">
                      <field.icon className={`h-3 w-3 ${field.color}`} />
                      {field.label}
                    </td>
                    {Object.keys(planColors).map(plan => {
                      const val = planLimits[plan][field.key];
                      return (
                        <td key={plan} className="text-center py-2 px-3 font-medium">
                          {val === "" ? <span className="text-green-600 font-bold">∞</span> : <span>{val} {field.unit}</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function NotificationsTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  return (
    <div className="space-y-6">
      <FieldGroup label="Canal de notification">
        <Select value={s.notifyChannel} onValueChange={v => set("notifyChannel", v)}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="email">Email uniquement</SelectItem>
            <SelectItem value="slack">Slack uniquement</SelectItem>
            <SelectItem value="both">Email + Slack</SelectItem>
          </SelectContent>
        </Select>
      </FieldGroup>

      <FieldGroup label="Emails admin" description="Adresses qui reçoivent les alertes (séparées par des virgules)">
        <Input value={s.adminEmails} onChange={e => set("adminEmails", e.target.value)} />
      </FieldGroup>

      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">ÉVÉNEMENTS À NOTIFIER</h4>
        <ToggleRow label="Nouveau utilisateur" description="Notification quand quelqu'un s'inscrit sur la plateforme" checked={s.notifyNewUser} onChange={v => set("notifyNewUser", v)} />
        <ToggleRow label="Paiement échoué" description="Alerte quand un paiement ne passe pas (carte refusée, solde insuffisant)" checked={s.notifyPaymentFailed} onChange={v => set("notifyPaymentFailed", v)} />
        <ToggleRow label="Signalement contenu" description="Alerte quand un contenu est signalé par un utilisateur (priorité critique)" checked={s.notifyContentReport} onChange={v => set("notifyContentReport", v)} />
        <ToggleRow label="Quota atteint" description="Notification quand un utilisateur atteint 90% de son quota (AI, stockage)" checked={s.notifyQuotaReached} onChange={v => set("notifyQuotaReached", v)} />
        <ToggleRow label="Erreur système" description="Alerte quand un service tombe (API, base de données, AI, stockage)" checked={s.notifySystemError} onChange={v => set("notifySystemError", v)} />
      </div>
    </div>
  );
}

function LegalTab({ s, set }: { s: SettingsState; set: (k: keyof SettingsState, v: any) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FieldGroup label="URL Politique de confidentialité"><Input value={s.privacyUrl} onChange={e => set("privacyUrl", e.target.value)} /></FieldGroup>
        <FieldGroup label="URL Conditions générales"><Input value={s.tosUrl} onChange={e => set("tosUrl", e.target.value)} /></FieldGroup>
        <FieldGroup label="Email DPO" description="Délégué à la protection des données"><Input value={s.dpoEmail} onChange={e => set("dpoEmail", e.target.value)} /></FieldGroup>
        <FieldGroup label="Politique suppression compte">
          <Select value={s.accountDeletionPolicy} onValueChange={v => set("accountDeletionPolicy", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="immediate">Immédiate</SelectItem>
              <SelectItem value="30days">Après 30 jours</SelectItem>
              <SelectItem value="admin_only">Sur demande admin uniquement</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="Durée conservation données" description="Après suppression du compte">
          <div className="flex items-center gap-2">
            <Input value={s.dataRetentionDays} onChange={e => set("dataRetentionDays", e.target.value)} className="w-24" type="number" />
            <span className="text-sm text-muted-foreground">jours</span>
          </div>
        </FieldGroup>
      </div>

      <ToggleRow label="Bannière consentement cookies" description="Afficher la bannière de consentement aux cookies pour les nouveaux visiteurs" checked={s.cookieConsent} onChange={v => set("cookieConsent", v)} />

      <Card className="border-border/50 bg-muted/30">
        <CardContent className="p-5 space-y-3">
          <h4 className="text-sm font-semibold flex items-center gap-2"><DatabaseIcon className="h-4 w-4" /> Actions RGPD</h4>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="outline" className="justify-start gap-2 h-10" onClick={() => toast.success("Export RGPD lancé — vous recevrez un email avec le fichier")}>
              <FileTextIcon className="h-4 w-4" /> Exporter toutes les données utilisateur
            </Button>
            <Button variant="outline" className="justify-start gap-2 h-10" onClick={() => toast.info("Audit RGPD : 100% conforme — dernier scan il y a 2h")}>
              <ShieldCheckIcon className="h-4 w-4" /> Lancer un audit RGPD
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Change History ───────────────────────────────────────────────────────────

const changeHistory = [
  { date: "Aujourd'hui 14:32", user: "Toby Belhome", field: "Mode maintenance", from: "Désactivé", to: "Activé" },
  { date: "Hier 09:15", user: "Sofia Martin", field: "Couleur primaire", from: "#2563eb", to: "#7c3aed" },
  { date: "Il y a 3 jours", user: "Toby Belhome", field: "2FA", from: "Désactivé", to: "Optionnel" },
  { date: "Il y a 1 semaine", user: "Toby Belhome", field: "Taille max upload", from: "50 Mo", to: "100 Mo" },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState<SettingsState>(defaultSettings);
  const [hasChanges, setHasChanges] = useState(false);

  const updateSetting = useCallback((key: keyof SettingsState, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  }, []);

  const handleSave = useCallback(() => {
    setHasChanges(false);
    toast.success("Paramètres sauvegardés avec succès");
  }, []);

  const handleReset = useCallback(() => {
    setSettings(defaultSettings);
    setHasChanges(false);
    toast.info("Paramètres réinitialisés aux valeurs par défaut");
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <SettingsIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Paramètres</h1>
            <p className="text-sm text-muted-foreground">Configuration globale de la plateforme Jaido</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 gap-1">
                <AlertTriangleIcon className="h-3 w-3" /> Modifications non sauvegardées
              </Badge>
            </motion.div>
          )}
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1"><RefreshCwIcon className="h-3.5 w-3.5" /> Réinitialiser</Button>
          <Button size="sm" onClick={handleSave} disabled={!hasChanges} className="gap-1"><SaveIcon className="h-3.5 w-3.5" /> Sauvegarder</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar nav */}
        <div className="lg:col-span-3">
          <Card className="border-border/50 sticky top-4">
            <CardContent className="p-2">
              <nav className="space-y-0.5">
                {settingsTabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 w-full rounded-lg px-3 py-2 text-sm font-medium transition-colors text-left ${
                      activeTab === tab.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                ))}
              </nav>

              {/* Change history */}
              <div className="mt-4 border-t pt-4 px-2">
                <h4 className="text-[10px] font-semibold text-muted-foreground tracking-wider mb-2 flex items-center gap-1"><HistoryIcon className="h-3 w-3" /> HISTORIQUE</h4>
                <div className="space-y-2">
                  {changeHistory.slice(0, 3).map((ch, i) => (
                    <div key={i} className="text-[10px]">
                      <p className="text-muted-foreground">{ch.date}</p>
                      <p><span className="font-medium">{ch.user}</span> : {ch.field}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content */}
        <div className="lg:col-span-9">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              <Card className="border-border/50">
                <CardContent className="p-6">
                  {/* Tab title */}
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold">{settingsTabs.find(t => t.id === activeTab)?.label}</h2>
                    <p className="text-sm text-muted-foreground">
                      {activeTab === "general" && "Informations générales et mode de fonctionnement de la plateforme"}
                      {activeTab === "appearance" && "Personnalisez l'apparence de votre plateforme"}
                      {activeTab === "security" && "Protégez les comptes et contrôlez les accès"}
                      {activeTab === "email" && "Configuration du serveur email et templates"}
                      {activeTab === "integrations" && "Connectez vos services externes"}
                      {activeTab === "limits" && "Définissez les limites et quotas globaux"}
                      {activeTab === "notifications" && "Choisissez quand et comment être alerté"}
                      {activeTab === "legal" && "Conformité RGPD et obligations légales"}
                    </p>
                  </div>

                  {activeTab === "general" && <GeneralTab s={settings} set={updateSetting} />}
                  {activeTab === "appearance" && <AppearanceTab s={settings} set={updateSetting} />}
                  {activeTab === "security" && <SecurityTab s={settings} set={updateSetting} />}
                  {activeTab === "email" && <EmailTab s={settings} set={updateSetting} />}
                  {activeTab === "integrations" && <IntegrationsTab s={settings} set={updateSetting} />}
                  {activeTab === "limits" && <LimitsTab s={settings} set={updateSetting} />}
                  {activeTab === "notifications" && <NotificationsTab s={settings} set={updateSetting} />}
                  {activeTab === "legal" && <LegalTab s={settings} set={updateSetting} />}
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Floating save bar */}
      <AnimatePresence>
        {hasChanges && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
          >
            <div className="flex items-center gap-3 rounded-full border bg-background px-6 py-3 shadow-2xl">
              <AlertTriangleIcon className="h-4 w-4 text-amber-500" />
              <span className="text-sm font-medium">Modifications non sauvegardées</span>
              <Button size="sm" variant="outline" onClick={handleReset}>Annuler</Button>
              <Button size="sm" onClick={handleSave} className="gap-1"><SaveIcon className="h-3.5 w-3.5" /> Sauvegarder</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
