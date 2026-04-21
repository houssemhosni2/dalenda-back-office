"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { PencilIcon, Trash2Icon, SparklesIcon, CheckIcon, XIcon, Loader2Icon } from "lucide-react";
import { useCustomDashboards, widgetStorageKey } from "@/lib/custom-dashboards";
import { getDashboardIcon, getDashboardColor } from "@/lib/dashboard-icons";
import { DashboardGrid } from "@/app/dashboard/(auth)/default/components/dashboard-grid";
import { defaultEnabledWidgets } from "@/app/dashboard/(auth)/default/components/widget-registry";
import { AdminAiAssistant } from "@/app/dashboard/(auth)/default/components/admin-ai-assistant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";

export function CustomDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : Array.isArray(params.id) ? params.id[0] : "";
  const { list, update, remove } = useCustomDashboards();

  const [mounted, setMounted] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  useEffect(() => { setMounted(true); }, []);

  const dashboard = useMemo(() => list.find(d => d.id === id), [list, id]);

  // Redirect home if dashboard doesn't exist after mount
  useEffect(() => {
    if (mounted && !dashboard) {
      const timer = setTimeout(() => {
        toast.error("Dashboard introuvable");
        router.push("/dashboard/default");
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [mounted, dashboard, router]);

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2Icon className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center space-y-2">
            <p className="font-semibold">Dashboard introuvable</p>
            <p className="text-sm text-muted-foreground">Ce dashboard personnalisé n'existe pas ou a été supprimé.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const Icon = getDashboardIcon(dashboard.icon);
  const colorClass = getDashboardColor(dashboard.color);
  const initialWidgets = dashboard.template === "default" ? defaultEnabledWidgets : [];

  const handleRename = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) { toast.error("Le nom ne peut pas être vide"); return; }
    update(dashboard.id, { name: trimmed });
    setIsEditingName(false);
    toast.success("Nom mis à jour");
  };

  const handleDelete = () => {
    if (!confirm(`Supprimer le dashboard "${dashboard.name}" ? Les widgets personnalisés seront perdus.`)) return;
    remove(dashboard.id);
    toast.success("Dashboard supprimé");
    router.push("/dashboard/default");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border bg-card"
      >
        {/* Decorative gradient blob */}
        <div className={`absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-20 blur-3xl ${colorClass}`} />

        <div className="relative flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.8, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200 }}
              className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg ${colorClass}`}
            >
              <Icon className="h-7 w-7" />
            </motion.div>

            <div className="flex-1 min-w-0">
              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={nameDraft}
                    onChange={e => setNameDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") handleRename();
                      if (e.key === "Escape") setIsEditingName(false);
                    }}
                    placeholder="Nom du dashboard"
                    className="h-9 text-lg font-bold"
                    autoFocus
                  />
                  <Button size="icon" variant="default" className="h-9 w-9" onClick={handleRename}>
                    <CheckIcon className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => setIsEditingName(false)}>
                    <XIcon className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight truncate">{dashboard.name}</h1>
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    <SparklesIcon className="h-3 w-3 text-primary" />
                    Personnalisé
                  </Badge>
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Créé {new Date(dashboard.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                {" · "}
                Template : {dashboard.template === "default" ? "Copie du Tableau de bord" : "Vide"}
              </p>
            </div>
          </div>

          {!isEditingName && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => { setNameDraft(dashboard.name); setIsEditingName(true); }}
              >
                <PencilIcon className="h-3.5 w-3.5" /> Renommer
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                onClick={handleDelete}
              >
                <Trash2Icon className="h-3.5 w-3.5" /> Supprimer
              </Button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Unified AI Assistant + Quick Access (same as main dashboards) */}
      <AdminAiAssistant />

      {/* Widget grid with per-dashboard persistence */}
      <DashboardGrid
        storageKey={widgetStorageKey(dashboard.id)}
        initialWidgets={initialWidgets}
      />
    </div>
  );
}
