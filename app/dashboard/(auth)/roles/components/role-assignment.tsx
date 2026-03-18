"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X, UserPlus, ShieldPlus, UserMinus } from "lucide-react";
import { toast } from "sonner";
import type { Role } from "./types";

interface Props {
  roles: Role[];
}

// Mock assigned users for demo
const mockAssignments = [
  { userId: "u1", userName: "Achref Ben Salah", roles: ["Super Admin", "Manager"] },
  { userId: "u2", userName: "Sarah Dupont", roles: ["Éditeur"] },
  { userId: "u3", userName: "Marc Laurent", roles: ["Lecteur", "Éditeur"] },
  { userId: "u4", userName: "Julie Moreau", roles: ["Admin"] },
  { userId: "u5", userName: "Thomas Martin", roles: ["Lecteur"] }
];

export default function RoleAssignment({ roles }: Props) {
  const { t } = useTranslation();
  const [assignments, setAssignments] = useState(mockAssignments);
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const activeRoles = roles.filter((r) => r.is_active);

  const handleAssign = () => {
    if (!selectedUser || !selectedRole) return;
    setAssignments((prev) =>
      prev.map((a) =>
        a.userId === selectedUser && !a.roles.includes(selectedRole)
          ? { ...a, roles: [...a.roles, selectedRole] }
          : a
      )
    );
    toast.success(t("roles.assigned_success", "Rôle assigné avec succès"));
    setSelectedRole("");
  };

  const handleRemoveRole = (userId: string, roleName: string) => {
    setAssignments((prev) =>
      prev.map((a) =>
        a.userId === userId ? { ...a, roles: a.roles.filter((r) => r !== roleName) } : a
      )
    );
    toast.success(t("roles.removed_success", "Rôle retiré avec succès"));
  };

  const filtered = assignments.filter((a) =>
    a.userName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Assign role card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="size-4" />
            {t("roles.assign_to_user", "Assigner à un utilisateur")}
          </CardTitle>
          <CardDescription>
            {t("roles.assign_description", "Attribuez un rôle à un utilisateur existant")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>{t("roles.select_user", "Utilisateur")}</Label>
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger>
                <SelectValue placeholder={t("roles.select_user_placeholder", "Sélectionner...")} />
              </SelectTrigger>
              <SelectContent>
                {assignments.map((a) => (
                  <SelectItem key={a.userId} value={a.userId}>
                    {a.userName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t("roles.select_role", "Rôle")}</Label>
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger>
                <SelectValue placeholder={t("roles.select_role_placeholder", "Sélectionner...")} />
              </SelectTrigger>
              <SelectContent>
                {activeRoles.map((r) => (
                  <SelectItem key={r.id} value={r.name}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full" onClick={handleAssign} disabled={!selectedUser || !selectedRole}>
            <ShieldPlus className="mr-2 size-4" />
            {t("roles.assign_btn", "Assigner le rôle")}
          </Button>
        </CardContent>
      </Card>

      {/* User-role list */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>{t("roles.assignments_title", "Assignations actuelles")}</CardTitle>
          <CardDescription>
            {t("roles.assignments_description", "Utilisateurs et leurs rôles — multi-rôles supporté")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            placeholder={t("roles.search_users", "Rechercher un utilisateur...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <div className="space-y-2">
            {filtered.map((a) => (
              <div key={a.userId} className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                <div>
                  <div className="text-sm font-medium">{a.userName}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {a.roles.length > 0 ? (
                      a.roles.map((roleName) => (
                        <Badge key={roleName} variant="outline" className="gap-1 pr-1">
                          {roleName}
                          <button
                            type="button"
                            onClick={() => handleRemoveRole(a.userId, roleName)}
                            className="ml-0.5 rounded-full p-0.5 hover:bg-muted"
                          >
                            <X className="size-3" />
                          </button>
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground text-xs">{t("roles.no_role", "Aucun rôle")}</span>
                    )}
                  </div>
                </div>
                <UserMinus className="size-4 shrink-0 text-muted-foreground" />
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                {t("roles.no_users_found", "Aucun utilisateur trouvé")}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
