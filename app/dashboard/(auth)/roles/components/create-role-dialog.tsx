"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import type { Role, Permission } from "./types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allPermissions: Permission[];
  onSave: (role: Role) => void;
  editRole?: Role;
}

export default function CreateRoleDialog({ open, onOpenChange, allPermissions, onSave, editRole }: Props) {
  const { t } = useTranslation();
  const isEdit = !!editRole;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  useEffect(() => {
    if (editRole) {
      setName(editRole.name);
      setDescription(editRole.description);
      setSelectedPermissions([...editRole.permissions]);
    } else {
      setName("");
      setDescription("");
      setSelectedPermissions([]);
    }
  }, [editRole, open]);

  const permissionsByGroup = (() => {
    const map = new Map<string, Permission[]>();
    allPermissions.forEach((p) => {
      const list = map.get(p.group) ?? [];
      list.push(p);
      map.set(p.group, list);
    });
    return map;
  })();

  const togglePermission = (key: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleGroup = (group: string) => {
    const groupPerms = permissionsByGroup.get(group) ?? [];
    const allSelected = groupPerms.every((p) => selectedPermissions.includes(p.key));
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((k) => !groupPerms.some((p) => p.key === k)));
    } else {
      setSelectedPermissions((prev) => [
        ...prev,
        ...groupPerms.filter((p) => !prev.includes(p.key)).map((p) => p.key)
      ]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const now = new Date().toISOString();
    const role: Role = {
      id: editRole?.id ?? `role-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      permissions: selectedPermissions,
      users_count: editRole?.users_count ?? 0,
      is_active: editRole?.is_active ?? true,
      created_at: editRole?.created_at ?? now,
      updated_at: now
    };

    onSave(role);
    onOpenChange(false);
    toast.success(
      isEdit
        ? t("roles.updated_success", "Rôle modifié avec succès")
        : t("roles.created_success", "Rôle créé avec succès")
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t("roles.edit_title", "Modifier le rôle") : t("roles.create_title", "Créer un nouveau rôle")}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? t("roles.edit_description", "Modifiez le nom, la description et les permissions de ce rôle.")
              : t("roles.create_description", "Définissez un nouveau rôle avec ses permissions.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 overflow-hidden flex flex-col flex-1 min-h-0">
          <div className="space-y-2">
            <Label>{t("roles.name_label", "Nom du rôle")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Admin, Manager..." required />
          </div>
          <div className="space-y-2">
            <Label>{t("roles.description_label", "Description")}</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("roles.description_placeholder", "Décrivez ce rôle...")} rows={2} />
          </div>
          <div className="space-y-2">
            <Label>{t("roles.permissions_label", "Permissions")}</Label>
            <ScrollArea className="h-48 rounded-md border p-3">
              <div className="space-y-4">
                {Array.from(permissionsByGroup.entries()).map(([group, perms]) => {
                  const allSelected = perms.every((p) => selectedPermissions.includes(p.key));
                  const someSelected = perms.some((p) => selectedPermissions.includes(p.key));
                  return (
                    <div key={group}>
                      <div className="mb-1.5 flex items-center gap-2">
                        <Checkbox
                          checked={allSelected || (someSelected && "indeterminate")}
                          onCheckedChange={() => toggleGroup(group)}
                        />
                        <span className="text-sm font-semibold">{group}</span>
                      </div>
                      <div className="ml-6 space-y-1">
                        {perms.map((p) => (
                          <div key={p.key} className="flex items-center gap-2">
                            <Checkbox
                              checked={selectedPermissions.includes(p.key)}
                              onCheckedChange={() => togglePermission(p.key)}
                            />
                            <span className="text-sm">{p.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("roles.cancel", "Annuler")}
            </Button>
            <Button type="submit">
              {isEdit ? t("roles.save", "Enregistrer") : t("roles.create_btn", "Créer")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
