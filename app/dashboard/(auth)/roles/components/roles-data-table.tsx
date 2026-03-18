"use client";

import * as React from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
  PencilIcon,
  Power,
  ShieldCheck,
  Trash2,
  UsersIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslation } from "react-i18next";
import { DeleteConfirm } from "@/components/ui/delete-confirm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Role, Permission } from "./types";

interface Props {
  data: Role[];
  allPermissions: Permission[];
  onEdit: (role: Role) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string) => void;
}

export default function RolesDataTable({ data, allPermissions, onEdit, onDelete, onToggleActive }: Props) {
  const { t } = useTranslation();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});
  const [viewingRole, setViewingRole] = React.useState<Role | null>(null);

  const permissionsByGroup = React.useMemo(() => {
    const map = new Map<string, Permission[]>();
    allPermissions.forEach((p) => {
      const list = map.get(p.group) ?? [];
      list.push(p);
      map.set(p.group, list);
    });
    return map;
  }, [allPermissions]);

  const columns: ColumnDef<Role>[] = React.useMemo(() => [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <Button className="-ml-3" variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("roles.col_name", "Nom")}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary/10">
            <ShieldCheck className="size-4 text-primary" />
          </div>
          <div>
            <div className="font-medium">{row.getValue("name")}</div>
            <div className="text-muted-foreground text-xs">{row.original.description}</div>
          </div>
        </div>
      )
    },
    {
      id: "permissions_count",
      accessorFn: (row) => row.permissions.length,
      header: ({ column }) => (
        <Button className="-ml-3" variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("roles.col_permissions", "Permissions")}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <Badge variant="outline" className="font-normal">
          {row.original.permissions.length} {t("roles.permissions_label", "permissions")}
        </Badge>
      )
    },
    {
      accessorKey: "users_count",
      header: ({ column }) => (
        <Button className="-ml-3" variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("roles.col_users", "Utilisateurs")}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <UsersIcon className="size-3.5 text-muted-foreground" />
          <span>{row.getValue("users_count")}</span>
        </div>
      )
    },
    {
      id: "status",
      accessorFn: (row) => row.is_active,
      header: ({ column }) => (
        <Button className="-ml-3" variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("roles.col_status", "Statut")}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <Badge variant={row.original.is_active ? "success" : "destructive"}>
          {row.original.is_active ? t("roles.active", "Actif") : t("roles.inactive", "Inactif")}
        </Badge>
      )
    },
    {
      accessorKey: "updated_at",
      header: ({ column }) => (
        <Button className="-ml-3" variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("roles.col_updated", "Mis à jour")}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => new Date(row.getValue("updated_at") as string).toLocaleDateString()
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const role = row.original;
        return (
          <div className="text-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => setViewingRole(role)}>
                    <Eye className="mr-2 size-4" />
                    {t("roles.view_permissions", "Voir les permissions")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEdit(role)}>
                    <PencilIcon className="mr-2 size-4" />
                    {t("roles.edit", "Modifier")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onToggleActive(role.id)}>
                    <Power className="mr-2 size-4" />
                    {role.is_active ? t("roles.deactivate", "Désactiver") : t("roles.activate", "Activer")}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DeleteConfirm onConfirm={() => onDelete(role.id)}>
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600!">
                    <Trash2 className="mr-2 size-4" />
                    {t("roles.delete", "Supprimer")}
                  </DropdownMenuItem>
                </DeleteConfirm>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      }
    }
  ], [t, onEdit, onDelete, onToggleActive]);

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: { sorting, columnFilters, columnVisibility, rowSelection }
  });

  return (
    <>
      <div className="space-y-4">
        <Input
          placeholder={t("roles.search", "Rechercher un rôle...")}
          value={(table.getColumn("name")?.getFilterValue() as string) ?? ""}
          onChange={(e) => table.getColumn("name")?.setFilterValue(e.target.value)}
          className="max-w-xs"
        />
        <Card className="gap-0 p-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-24 text-center">
                      {t("roles.no_results", "Aucun rôle trouvé.")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <div className="flex items-center justify-end space-x-2">
          <div className="text-muted-foreground flex-1 text-sm">
            {table.getFilteredSelectedRowModel().rows.length} / {table.getFilteredRowModel().rows.length} {t("roles.selected", "sélectionné(s)")}
          </div>
          <div className="space-x-2">
            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>

      {/* View permissions dialog */}
      <Dialog open={!!viewingRole} onOpenChange={(open) => { if (!open) setViewingRole(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewingRole?.name} — {t("roles.permissions_title", "Permissions")}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-96">
            <div className="space-y-4 pr-4">
              {Array.from(permissionsByGroup.entries()).map(([group, perms]) => (
                <div key={group}>
                  <h4 className="mb-2 text-sm font-semibold">{group}</h4>
                  <div className="space-y-1">
                    {perms.map((p) => {
                      const has = viewingRole?.permissions.includes(p.key);
                      return (
                        <div key={p.key} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm">
                          <div className={`size-2 rounded-full ${has ? "bg-green-500" : "bg-red-400"}`} />
                          <span className={has ? "" : "text-muted-foreground line-through"}>{p.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}
