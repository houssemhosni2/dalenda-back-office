"use client";

import { useState } from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useTranslation } from "react-i18next";

type PlanType = "Free" | "Pro" | "Enterprise";
type SubscriptionStatus = "Active" | "Pending" | "Cancelled" | "Expired";

interface Subscription {
  subscriptionId: string;
  userName: string;
  plan: PlanType;
  price: string;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
}

const subscriptions: Subscription[] = [
  {
    subscriptionId: "SUB-00108",
    userName: "Angus Copper",
    plan: "Pro",
    price: "29€/mo",
    startDate: "Jan 1, 2026",
    endDate: "Jan 1, 2027",
    status: "Active"
  },
  {
    subscriptionId: "SUB-00109",
    userName: "Catherine Lopp",
    plan: "Free",
    price: "0€/mo",
    startDate: "Mar 15, 2026",
    endDate: "—",
    status: "Active"
  },
  {
    subscriptionId: "SUB-00110",
    userName: "Edgar Irving",
    plan: "Enterprise",
    price: "99€/mo",
    startDate: "Feb 10, 2026",
    endDate: "Feb 10, 2027",
    status: "Pending"
  },
  {
    subscriptionId: "SUB-00111",
    userName: "Ice B. Holand",
    plan: "Pro",
    price: "29€/mo",
    startDate: "Dec 1, 2025",
    endDate: "Dec 1, 2026",
    status: "Active"
  },
  {
    subscriptionId: "SUB-00112",
    userName: "John Smith",
    plan: "Pro",
    price: "29€/mo",
    startDate: "Nov 5, 2025",
    endDate: "Nov 5, 2026",
    status: "Cancelled"
  },
  {
    subscriptionId: "SUB-00113",
    userName: "Mary Johnson",
    plan: "Enterprise",
    price: "99€/mo",
    startDate: "Jun 1, 2025",
    endDate: "Jun 1, 2026",
    status: "Expired"
  }
];

const planColors: Record<PlanType, string> = {
  Free: "border-gray-300 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300",
  Pro: "border-lime-300 bg-lime-50 text-lime-700 dark:border-lime-900 dark:bg-lime-950 dark:text-lime-300",
  Enterprise: "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-300"
};

const statusColors: Record<SubscriptionStatus, string> = {
  Active: "border-lime-300 bg-lime-50 text-lime-700 dark:border-lime-900 dark:bg-lime-950 dark:text-lime-300",
  Pending: "border-yellow-300 bg-yellow-50 text-yellow-700 dark:border-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
  Cancelled: "border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300",
  Expired: "border-gray-300 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300"
};

const columns: ColumnDef<Subscription>[] = [
  {
    accessorKey: "subscriptionId",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="text-muted-foreground px-0 font-normal hover:bg-transparent">
        ID
        <ArrowUpDown className="ml-1 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => <span className="text-foreground">{row.getValue("subscriptionId")}</span>
  },
  {
    accessorKey: "userName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="text-muted-foreground px-0 font-normal hover:bg-transparent">
        User
        <ArrowUpDown className="ml-1 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => <span className="text-foreground">{row.getValue("userName")}</span>
  },
  {
    accessorKey: "plan",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="text-muted-foreground px-0 font-normal hover:bg-transparent">
        Plan
        <ArrowUpDown className="ml-1 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => {
      const plan = row.getValue("plan") as PlanType;
      return (
        <Badge variant="outline" className={`font-normal ${planColors[plan]}`}>
          {plan}
        </Badge>
      );
    }
  },
  {
    accessorKey: "price",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="text-muted-foreground px-0 font-normal hover:bg-transparent">
        Price
        <ArrowUpDown className="ml-1 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => <span className="text-foreground">{row.getValue("price")}</span>
  },
  {
    id: "period",
    accessorFn: (row) => row.startDate,
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="text-muted-foreground px-0 font-normal hover:bg-transparent">
        Period
        <ArrowUpDown className="ml-1 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="text-foreground">
        {row.original.startDate} — {row.original.endDate}
      </span>
    )
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <div className="flex justify-end">
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="text-muted-foreground px-0 font-normal hover:bg-transparent">
          Status
          <ArrowUpDown className="ml-1 h-3 w-3" />
        </Button>
      </div>
    ),
    cell: ({ row }) => {
      const status = row.getValue("status") as SubscriptionStatus;
      return (
        <div className="flex justify-end">
          <Badge variant="outline" className={`font-normal ${statusColors[status]}`}>
            {status}
          </Badge>
        </div>
      );
    },
    filterFn: (row, columnId, filterValue) => {
      if (filterValue === "all") return true;
      return row.getValue(columnId) === filterValue;
    }
  }
];

export function BookingList() {
  const { t } = useTranslation();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const table = useReactTable({
    data: subscriptions,
    columns,
    state: {
      sorting,
      globalFilter,
      columnFilters
    },
    initialState: {
      pagination: {
        pageSize: 4
      }
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  });

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    if (value === "all") {
      setColumnFilters([]);
    } else {
      setColumnFilters([{ id: "status", value }]);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col justify-between space-y-4 lg:flex-row lg:items-center lg:space-y-0">
          <CardTitle>{t("subscription.list_title", "Subscription List")}</CardTitle>
          <div className="flex items-center gap-3">
            <InputGroup>
              <InputGroupInput
                placeholder={t("subscription.search_placeholder", "Search user, status, plan...")}
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
              />
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
            </InputGroup>
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger>
                <SelectValue placeholder={t("subscription.all_status", "All Status")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("subscription.all_status", "All Status")}</SelectItem>
                <SelectItem value="Active">{t("subscription.active", "Active")}</SelectItem>
                <SelectItem value="Pending">{t("subscription.pending", "Pending")}</SelectItem>
                <SelectItem value="Cancelled">{t("subscription.cancelled", "Cancelled")}</SelectItem>
                <SelectItem value="Expired">{t("subscription.expired", "Expired")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="bg-muted py-2 first:rounded-tl-lg first:rounded-bl-lg last:rounded-tr-lg last:rounded-br-lg">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-4">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    {t("subscription.no_results", "No results found.")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <Separator />

          <div className="flex items-center justify-between">
            <p className="text-muted-foreground text-sm">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}>
                <ChevronsLeft />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}>
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}>
                <ChevronRight />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}>
                <ChevronsRight />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
