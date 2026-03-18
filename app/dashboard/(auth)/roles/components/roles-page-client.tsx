"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PlusCircledIcon } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RolesDataTable from "./roles-data-table";
import RoleAssignment from "./role-assignment";
import CreateRoleDialog from "./create-role-dialog";
import type { Role, Permission } from "./types";

interface RolesPageClientProps {
  initialRoles: Role[];
  allPermissions: Permission[];
}

export default function RolesPageClient({ initialRoles, allPermissions }: RolesPageClientProps) {
  const { t } = useTranslation();
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [createOpen, setCreateOpen] = useState(false);
  const [editRole, setEditRole] = useState<Role | null>(null);

  const handleCreate = (role: Role) => {
    setRoles((prev) => [...prev, role]);
  };

  const handleUpdate = (updated: Role) => {
    setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setEditRole(null);
  };

  const handleDelete = (id: string) => {
    setRoles((prev) => prev.filter((r) => r.id !== id));
  };

  const handleToggleActive = (id: string) => {
    setRoles((prev) =>
      prev.map((r) => (r.id === id ? { ...r, is_active: !r.is_active } : r))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">
          {t("roles.title", "Gestion des rôles")}
        </h1>
        <Button onClick={() => setCreateOpen(true)}>
          <PlusCircledIcon />
          {t("roles.create", "Créer un rôle")}
        </Button>
      </div>

      <Tabs defaultValue="roles">
        <TabsList>
          <TabsTrigger value="roles">{t("roles.tab_roles", "Rôles")}</TabsTrigger>
          <TabsTrigger value="assignment">{t("roles.tab_assignment", "Assignation")}</TabsTrigger>
        </TabsList>

        <TabsContent value="roles" className="mt-4">
          <RolesDataTable
            data={roles}
            allPermissions={allPermissions}
            onEdit={setEditRole}
            onDelete={handleDelete}
            onToggleActive={handleToggleActive}
          />
        </TabsContent>

        <TabsContent value="assignment" className="mt-4">
          <RoleAssignment roles={roles} />
        </TabsContent>
      </Tabs>

      {/* Create dialog */}
      <CreateRoleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        allPermissions={allPermissions}
        onSave={handleCreate}
      />

      {/* Edit dialog */}
      <CreateRoleDialog
        open={!!editRole}
        onOpenChange={(open) => { if (!open) setEditRole(null); }}
        allPermissions={allPermissions}
        onSave={handleUpdate}
        editRole={editRole ?? undefined}
      />
    </div>
  );
}
