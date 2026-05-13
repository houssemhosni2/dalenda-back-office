

import { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar
} from "@/components/ui/sidebar";
import {
  BadgeDollarSignIcon,
  BookOpenIcon,
  BrainCircuitIcon,
  BrainIcon,
  ChevronRight,
  ComponentIcon,
  GraduationCapIcon,
  GripVerticalIcon,
  UsersIcon,
  type LucideIcon,
  CreditCardIcon,
  MessageSquareHeartIcon,
  LifeBuoy,
  HomeIcon,
  ZapIcon,
  LightbulbIcon,
  ArrowUpDownIcon,
  SparklesIcon,
  TagIcon,
  ShieldCheckIcon,
  HardDriveIcon,
  PlusIcon,
  Trash2Icon,
  MicIcon,
  KanbanSquareIcon,
  MessageSquareIcon,
  MailIcon,
  FolderArchiveIcon,
} from "lucide-react";
import { LocaleLink as Link } from "@/components/locale-link";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useCustomDashboards, type CustomDashboard } from "@/lib/custom-dashboards";
import { getDashboardIcon, getDashboardColor } from "@/lib/dashboard-icons";
import { NewDashboardModal } from "./new-dashboard-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

type NavGroup = {
  title: string;
  titleKey?: string;
  items: NavItem;
};

type NavItem = {
  title: string;
  titleKey?: string;
  href: string;
  icon?: LucideIcon;
  isComing?: boolean;
  isChanged?: boolean;
  isDataBadge?: string;
  isNew?: boolean;
  newTab?: boolean;
  items?: NavItem;
}[];

export const navItems: NavGroup[] = [
  {
    // ── Top-level dashboards + public site preview ─────────────────────────
    title: "Pilotage",
    items: [
      {
        title: "Tableau de bord",
        href: "/dashboard/default",
        icon: HomeIcon,
        items: [
          { title: "Tableau de bord", href: "/dashboard/default" },
          { title: "Dashboard V2", href: "/dashboard/dashboard-v2" },
          { title: "Dashboard V3", href: "/dashboard/dashboard-v3" },
          { title: "Dashboard V4", href: "/dashboard/dashboard-v4" },
        ],
      },
      {
        title: "Landing Page",
        href: "/dashboard/landing",
        icon: ComponentIcon,
        items: [
          { title: "Landing Page", href: "/dashboard/landing", newTab: true },
          { title: "Landing V2", href: "/dashboard/landing-v2", newTab: true },
          { title: "Landing V3", href: "/dashboard/landing-v3", newTab: true },
          { title: "Landing V4", href: "/dashboard/landing-v4", newTab: true },
          { title: "Landing V5", href: "/dashboard/landing-v5", newTab: true },
        ],
      },
    ],
  },
  {
    // ── Account management — users, roles, support, community ──────────────
    title: "Utilisateurs & Accès",
    items: [
      { title: "Utilisateurs", href: "/dashboard/admin-users", icon: UsersIcon },
      { title: "Rôles & Permissions", href: "/dashboard/admin-roles", icon: ShieldCheckIcon },
      { title: "Communauté", href: "/dashboard/admin-community", icon: MessageSquareHeartIcon },
      { title: "Support", href: "/dashboard/admin-support", icon: LifeBuoy },
    ],
  },
  {
    // ── Money side: plans, subs, billing, promos, credits ──────────────────
    title: "Finance",
    items: [
      { title: "Plans", href: "/dashboard/admin-plans", icon: ComponentIcon },
      { title: "Abonnements", href: "/dashboard/admin-subscriptions", icon: ZapIcon },
      { title: "Crédits", href: "/dashboard/admin-credits", icon: CreditCardIcon },
      { title: "Factures", href: "/dashboard/admin-invoices", icon: BadgeDollarSignIcon },
      { title: "Codes Promo", href: "/dashboard/promo-codes", icon: TagIcon },
    ],
  },
  {
    // ── AI plumbing — model providers, agents, automations ─────────────────
    title: "Intelligence Artificielle",
    items: [
      { title: "LLM Manager", href: "/dashboard/llm-manager", icon: BrainIcon },
      { title: "LLM Clients", href: "/dashboard/llm-clients", icon: SparklesIcon },
      { title: "IA Agent", href: "/dashboard/ia-agent", icon: BrainCircuitIcon },
      { title: "Automatisations", href: "/dashboard/admin-automations", icon: BrainCircuitIcon },
    ],
  },
  {
    // ── Day-to-day tools and content surfaces ──────────────────────────────
    title: "Contenu & Outils",
    items: [
      { title: "Boîte à Idées", href: "/dashboard/admin-ideas", icon: LightbulbIcon },
      { title: "Formation", href: "/dashboard/admin-formation", icon: GraduationCapIcon },
      { title: "Tutoriels", href: "/dashboard/admin-tutorials", icon: BookOpenIcon },
      { title: "Transcription audio", href: "/dashboard/speech-to-text", icon: MicIcon },
      { title: "Chat IA", href: "/dashboard/ai-chat", icon: MessageSquareIcon },
      { title: "Email", href: "/dashboard/email", icon: MailIcon },
      { title: "Kanban", href: "/dashboard/kanban", icon: KanbanSquareIcon },
      { title: "Gestionnaire de fichiers", href: "/dashboard/file-manager", icon: FolderArchiveIcon },
      { title: "Fichiers & Stockage", href: "/dashboard/admin-storage", icon: HardDriveIcon },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Shared item content (used by both static and sortable variants)   */
/* ------------------------------------------------------------------ */

type NavItemProps = {
  item: NavItem[number];
  pathname: string;
  isMobile: boolean;
  customDashboards?: CustomDashboard[];
  onCreateDashboard?: () => void;
  onDeleteDashboard?: (id: string) => void;
};

function NavItemContent({ item, pathname, isMobile, customDashboards = [], onCreateDashboard, onDeleteDashboard }: NavItemProps) {
  const { t } = useTranslation();
  const label = item.titleKey ? t(item.titleKey) : item.title;
  const isDashboardRoot = item.title === "Admin Tableau de bord";
  return (
    <>
      {Array.isArray(item.items) && item.items.length > 0 ? (
        <>
          <div className="hidden group-data-[collapsible=icon]:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton tooltip={label}>
                  {item.icon && <item.icon />}
                  <span>{label}</span>
                  <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side={isMobile ? "bottom" : "right"}
                align={isMobile ? "end" : "start"}
                className="min-w-48 rounded-lg">
                <DropdownMenuLabel>{label}</DropdownMenuLabel>
                {item.items?.map((sub) => (
                  <DropdownMenuItem
                    className="hover:text-foreground active:text-foreground hover:bg-[var(--primary)]/10! active:bg-[var(--primary)]/10!"
                    asChild
                    key={sub.title}>
                    <a href={sub.href}>{sub.titleKey ? t(sub.titleKey) : sub.title}</a>
                  </DropdownMenuItem>
                ))}
                {isDashboardRoot && customDashboards.map((cd) => (
                  <DropdownMenuItem
                    className="hover:text-foreground active:text-foreground hover:bg-[var(--primary)]/10! active:bg-[var(--primary)]/10!"
                    asChild
                    key={cd.id}>
                    <a href={`/dashboard/custom/${cd.id}`}>{cd.name}</a>
                  </DropdownMenuItem>
                ))}
                {isDashboardRoot && onCreateDashboard && (
                  <DropdownMenuItem
                    onSelect={(e) => { e.preventDefault(); onCreateDashboard(); }}
                    className="text-primary font-medium hover:bg-primary/10! focus:bg-primary/10!">
                    <PlusIcon className="size-3.5" />
                    <span>Nouveau dashboard</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Collapsible
            className="group/collapsible block group-data-[collapsible=icon]:hidden"
            defaultOpen={!!item.items.find((s) => s.href === pathname)}>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton
                className="hover:text-foreground active:text-foreground hover:bg-[var(--primary)]/10 active:bg-[var(--primary)]/10"
                tooltip={label}>
                {item.icon && <item.icon />}
                <span>{label}</span>
                <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {item?.items?.map((subItem, key) => (
                  <SidebarMenuSubItem key={key}>
                    <SidebarMenuSubButton
                      className="hover:text-foreground active:text-foreground hover:bg-[var(--primary)]/10 active:bg-[var(--primary)]/10"
                      isActive={pathname === subItem.href}
                      asChild>
                      <Link href={subItem.href} target={subItem.newTab ? "_blank" : ""}>
                        <span>{subItem.titleKey ? t(subItem.titleKey) : subItem.title}</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
                {isDashboardRoot && customDashboards.length > 0 && (
                  <div className="mx-2 my-1 h-px bg-border/60" />
                )}
                {isDashboardRoot && customDashboards.map((cd) => {
                  const Icon = getDashboardIcon(cd.icon);
                  const colorClass = getDashboardColor(cd.color);
                  const href = `/dashboard/custom/${cd.id}`;
                  const active = pathname === href;
                  return (
                    <SidebarMenuSubItem key={cd.id}>
                      <div className="group/cd relative flex items-center">
                        <SidebarMenuSubButton
                          className="hover:text-foreground active:text-foreground hover:bg-[var(--primary)]/10 active:bg-[var(--primary)]/10 flex-1"
                          isActive={active}
                          asChild>
                          <Link href={href}>
                            <span className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded ${colorClass} shrink-0`}>
                              <Icon className="h-2.5 w-2.5 text-white" />
                            </span>
                            <span className="truncate">{cd.name}</span>
                          </Link>
                        </SidebarMenuSubButton>
                        {onDeleteDashboard && (
                          <button
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteDashboard(cd.id); }}
                            className="absolute right-1 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-muted-foreground/40 opacity-0 transition-all group-hover/cd:opacity-100 hover:bg-destructive/10 hover:text-destructive"
                            title="Supprimer"
                          >
                            <Trash2Icon className="h-2.5 w-2.5" />
                          </button>
                        )}
                      </div>
                    </SidebarMenuSubItem>
                  );
                })}
                {isDashboardRoot && onCreateDashboard && (
                  <SidebarMenuSubItem>
                    <button
                      onClick={onCreateDashboard}
                      className="group/new flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-primary transition-all hover:bg-primary/10"
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded bg-primary/10 group-hover/new:bg-primary/20 transition-colors">
                        <PlusIcon className="h-3 w-3" />
                      </span>
                      <span>Nouveau dashboard</span>
                      <SparklesIcon className="ml-auto h-3 w-3 text-primary/60" />
                    </button>
                  </SidebarMenuSubItem>
                )}
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>
        </>
      ) : (
        <SidebarMenuButton
          className="hover:text-foreground active:text-foreground hover:bg-[var(--primary)]/10 active:bg-[var(--primary)]/10"
          isActive={pathname === item.href}
          tooltip={label}
          asChild>
          <Link href={item.href} target={item.newTab ? "_blank" : ""}>
            {item.icon && <item.icon />}
            <span>{label}</span>
          </Link>
        </SidebarMenuButton>
      )}
      {!!item.isComing && (
        <SidebarMenuBadge className="peer-hover/menu-button:text-foreground opacity-50">
          {t("nav.coming")}
        </SidebarMenuBadge>
      )}
      {!!item.isNew && (
        <SidebarMenuBadge className="border border-green-400 text-green-600 peer-hover/menu-button:text-green-600">
          {t("nav.new")}
        </SidebarMenuBadge>
      )}
      {!!item.isChanged && (
        <SidebarMenuBadge className="border border-green-400 text-green-600 peer-hover/menu-button:text-green-600">
          {t("nav.new")}
        </SidebarMenuBadge>
      )}
      {!!item.isDataBadge && (
        <SidebarMenuBadge className="peer-hover/menu-button:text-foreground">
          {item.isDataBadge}
        </SidebarMenuBadge>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Static nav item (SSR / before hydration)                          */
/* ------------------------------------------------------------------ */

function StaticNavItem(props: NavItemProps) {
  return (
    <SidebarMenuItem>
      <NavItemContent {...props} />
    </SidebarMenuItem>
  );
}

type SortableProps = NavItemProps & { editMode?: boolean };

/* ------------------------------------------------------------------ */
/*  Sortable nav item (client-only, after hydration)                  */
/* ------------------------------------------------------------------ */

function SortableNavItem(props: SortableProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: props.item.title });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: transition || "transform 200ms ease",
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <SidebarMenuItem
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={isDragging ? "rounded-lg shadow-md bg-background opacity-80" : ""}
    >
      {props.editMode && (
        <button
          type="button"
          {...listeners}
          className="absolute -left-1.5 top-1/2 z-10 -translate-y-1/2 cursor-grab rounded p-0.5 text-muted-foreground hover:text-primary active:cursor-grabbing group-data-[collapsible=icon]:hidden"
          tabIndex={-1}
        >
          <GripVerticalIcon className="size-3" />
        </button>
      )}
      <NavItemContent {...props} />
    </SidebarMenuItem>
  );
}

/* ------------------------------------------------------------------ */
/*  Main nav component                                                */
/* ------------------------------------------------------------------ */

interface NavMainProps {
  /** Ordered nav item titles. If provided, only these items are shown in this order. */
  itemOrder?: string[];
  /** Titles of nav items the active workspace wants hidden. */
  hiddenItems?: string[];
  /** Called after drag-reorder with the new ordered titles. */
  onReorder?: (titles: string[]) => void;
}

function applyOrder(groups: NavGroup[], order?: string[], hidden?: string[]): NavGroup[] {
  const hide = new Set(hidden ?? []);
  return groups.map((g) => {
    let items = g.items;
    if (order && order.length > 0) {
      const lookup = new Map(g.items.map((item) => [item.title, item]));
      const ordered = order.map((t) => lookup.get(t)).filter(Boolean) as NavItem;
      if (ordered.length > 0) items = ordered;
    }
    if (hide.size > 0) items = items.filter((it) => !hide.has(it.title));
    return { ...g, items };
  });
}

export function NavMain({ itemOrder, hiddenItems, onReorder }: NavMainProps = {}) {
  const rawPathname = usePathname();
  const pathname = rawPathname.replace(/^\/(fr|en)/, "") || "/";
  const { isMobile } = useSidebar();
  const { t } = useTranslation();
  const [groups, setGroups] = useState<NavGroup[]>(() => applyOrder(navItems, itemOrder, hiddenItems));
  const [mounted, setMounted] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [newDashboardOpen, setNewDashboardOpen] = useState(false);
  const { list: customDashboards, remove: removeDashboard } = useCustomDashboards();

  const handleDeleteDashboard = (id: string) => {
    const cd = customDashboards.find(d => d.id === id);
    if (!cd) return;
    if (!confirm(`Supprimer le dashboard "${cd.name}" ?`)) return;
    removeDashboard(id);
  };

  // Show onboarding hint once
  useEffect(() => {
    if (!mounted) return;
    const hintKey = "sidebar-dnd-hint-shown";
    if (typeof window !== "undefined" && !localStorage.getItem(hintKey)) {
      const timer = setTimeout(() => {
        setShowHint(true);
        localStorage.setItem(hintKey, "true");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [mounted]);

  // Auto-dismiss hint
  useEffect(() => {
    if (!showHint) return;
    const timer = setTimeout(() => setShowHint(false), 6000);
    return () => clearTimeout(timer);
  }, [showHint]);

  // Re-apply when itemOrder or hiddenItems change (workspace / user switch)
  useEffect(() => {
    setGroups(applyOrder(navItems, itemOrder, hiddenItems));
  }, [itemOrder, hiddenItems]);

  useEffect(() => setMounted(true), []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 }
    })
  );

  const handleDragEnd = (groupIndex: number) => (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    let reorderedTitles: string[] | undefined;

    setGroups((prev) => {
      const next = [...prev];
      const items = [...next[groupIndex].items];
      const oldIndex = items.findIndex((i) => i.title === active.id);
      const newIndex = items.findIndex((i) => i.title === over.id);
      const reordered = arrayMove(items, oldIndex, newIndex);
      next[groupIndex] = { ...next[groupIndex], items: reordered };
      reorderedTitles = next.flatMap((g) => g.items.map((i) => i.title));
      return next;
    });

    queueMicrotask(() => {
      if (reorderedTitles) onReorder?.(reorderedTitles);
    });
  };

  const [isOpen, setIsOpen] = useState(true);

  // Render nothing on the server (and the first client tick) to avoid Radix
  // hydration-id mismatches from the DropdownMenus inside NavItemContent.
  // The useEffect above flips `mounted` to true immediately after hydration.
  if (!mounted) {
    return (
      <>
        {groups.map((nav) => (
          <SidebarGroup key={nav.title}>
            <SidebarGroupLabel className="justify-between pr-1">
              <span className="flex items-center gap-1.5">
                <ShieldCheckIcon className="size-3.5 text-primary" />
                <span className="font-semibold">{nav.titleKey ? t(nav.titleKey) : nav.title}</span>
              </span>
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton className="hover:bg-[var(--primary)]/10">
                      {item.icon && <item.icon />}
                      <span>{item.titleKey ? t(item.titleKey) : item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </>
    );
  }

  return (
    <>
      {groups.map((nav, groupIndex) => (
        <SidebarGroup key={nav.title}>
          <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <CollapsibleTrigger asChild>
              <SidebarGroupLabel className="justify-between pr-1 cursor-pointer hover:bg-muted/50 rounded-md transition-colors">
                <span className="flex items-center gap-1.5">
                  <ShieldCheckIcon className="size-3.5 text-primary" />
                  <span className="font-semibold">{nav.titleKey ? t(nav.titleKey) : nav.title}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditMode(prev => !prev);
                      setShowHint(false);
                    }}
                    className={`group-data-[collapsible=icon]:hidden flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-all duration-200 ${
                      editMode
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-muted/60"
                    }`}
                    title={editMode ? t("nav.done") : t("nav.reorganize")}
                  >
                    {editMode ? (
                      <span>{t("nav.done")}</span>
                    ) : (
                      <ArrowUpDownIcon className="size-3" />
                    )}
                  </button>
                  <ChevronRight className={`size-3.5 text-muted-foreground/50 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`} />
                </div>
              </SidebarGroupLabel>
            </CollapsibleTrigger>

            <CollapsibleContent>
              {/* Onboarding hint */}
              {showHint && groupIndex === 0 && (
                <div className="group-data-[collapsible=icon]:hidden mx-2 mb-1 rounded-md bg-primary/5 px-2 py-1.5 animate-in fade-in slide-in-from-top-1 duration-300">
                  <div className="flex items-start gap-1.5">
                    <SparklesIcon className="mt-0.5 size-3 shrink-0 text-primary" />
                    <p className="text-[10px] leading-snug text-muted-foreground">
                      {t("nav.reorganize_hint")}{" "}
                      <ArrowUpDownIcon className="inline size-2.5 align-text-bottom text-primary" />
                    </p>
                    <button onClick={() => setShowHint(false)} className="ml-auto -mt-0.5 shrink-0 text-muted-foreground/50 hover:text-foreground text-xs leading-none">&times;</button>
                  </div>
                </div>
              )}

              {/* Edit mode indicator */}
              {editMode && groupIndex === 0 && (
                <div className="group-data-[collapsible=icon]:hidden mx-2 mb-1 rounded-md bg-primary/5 px-2 py-1 animate-in fade-in duration-200">
                  <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <GripVerticalIcon className="size-2.5 text-primary" />
                    {t("nav.drag_to_reorder")}
                  </p>
                </div>
              )}

              <SidebarGroupContent className="flex flex-col gap-2">
                {mounted ? (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    modifiers={[restrictToVerticalAxis]}
                    onDragEnd={handleDragEnd(groupIndex)}
                  >
                    <SortableContext
                      items={nav.items.map((i) => i.title)}
                      strategy={verticalListSortingStrategy}
                    >
                      <SidebarMenu>
                        {nav.items.map((item) => (
                          <SortableNavItem
                            key={item.title}
                            item={item}
                            pathname={pathname}
                            isMobile={isMobile}
                            editMode={editMode}
                            customDashboards={mounted ? customDashboards : []}
                            onCreateDashboard={mounted ? () => setNewDashboardOpen(true) : undefined}
                            onDeleteDashboard={mounted ? handleDeleteDashboard : undefined}
                          />
                        ))}
                      </SidebarMenu>
                    </SortableContext>
                  </DndContext>
                ) : (
                  <SidebarMenu>
                    {nav.items.map((item) => (
                      <StaticNavItem
                        key={item.title}
                        item={item}
                        pathname={pathname}
                        isMobile={isMobile}
                      />
                    ))}
                  </SidebarMenu>
                )}
              </SidebarGroupContent>
            </CollapsibleContent>
          </Collapsible>
        </SidebarGroup>
      ))}

      <NewDashboardModal open={newDashboardOpen} onClose={() => setNewDashboardOpen(false)} />
    </>
  );
}
