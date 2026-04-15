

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
  ActivityIcon,
  ArchiveRestoreIcon,
  BadgeDollarSignIcon,
  BrainCircuitIcon,
  BrainIcon,
  Building2Icon,
  CalendarIcon,
  ChartBarDecreasingIcon,
  ChevronRight,
  ClipboardCheckIcon,
  ClipboardMinusIcon,
  ComponentIcon,
  CookieIcon,
  FingerprintIcon,
  FolderIcon,
  GaugeIcon,
  GraduationCapIcon,
  GripVerticalIcon,
  KeyIcon,
  MailIcon,
  MessageSquareIcon,
  ProportionsIcon,
  SettingsIcon,
  ShoppingBagIcon,
  SquareCheckIcon,
  SquareKanbanIcon,
  StickyNoteIcon,
  UserIcon,
  UsersIcon,
  WalletMinimalIcon,
  type LucideIcon,
  GithubIcon,
  RedoDotIcon,
  BrushCleaningIcon,
  CreditCardIcon,
  SpeechIcon,
  MessageSquareHeartIcon,
  BookAIcon,
  LifeBuoy,
  HomeIcon,
  ImageIcon,
  MessageSquare,
  ZapIcon,
  LightbulbIcon,
  FolderOpenIcon,
  ArrowUpDownIcon,
  PencilIcon,
  SparklesIcon,
  TagIcon,
  ShieldCheckIcon,
  HardDriveIcon
} from "lucide-react";
import { LocaleLink as Link } from "@/components/locale-link";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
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
    title: "Dashboards",
    titleKey: "nav.group_dashboards",
    items: [
      {
        title: "Tableau de bord",
        titleKey: "nav.dashboard",
        href: "/dashboard/default",
        icon: HomeIcon
      },
      {
        title: "Dashboard V2",
        titleKey: "nav.dashboard_v2",
        href: "/dashboard/dashboard-v2",
        icon: GaugeIcon
      },
      {
        title: "Dashboard V3",
        titleKey: "nav.dashboard_v3",
        href: "/dashboard/dashboard-v3",
        icon: ActivityIcon
      },
      {
        title: "Dashboard V4",
        titleKey: "nav.dashboard_v4",
        href: "/dashboard/dashboard-v4",
        icon: ChartBarDecreasingIcon
      },
      {
        title: "Landing Page",
        titleKey: "nav.landing_page",
        href: "/dashboard/landing",
        icon: ComponentIcon,
        newTab: true
      },
      {
        title: "Landing V2",
        titleKey: "nav.landing_v2",
        href: "/dashboard/landing-v2",
        icon: SparklesIcon,
        newTab: true
      },
      {
        title: "Landing V3",
        titleKey: "nav.landing_v3",
        href: "/dashboard/landing-v3",
        icon: HomeIcon,
        newTab: true
      },
      {
        title: "Landing V4",
        titleKey: "nav.landing_v4",
        href: "/dashboard/landing-v4",
        icon: ImageIcon,
        newTab: true
      },
      {
        title: "Landing V5",
        titleKey: "nav.landing_v5",
        href: "/dashboard/landing-v5",
        icon: ZapIcon,
        newTab: true
      },
      {
        title: "Admin Support",
        titleKey: "nav.admin_support",
        href: "/dashboard/admin-support",
        icon: LifeBuoy
      },
      {
        title: "Admin Boîte à Idées",
        titleKey: "nav.admin_ideas",
        href: "/dashboard/admin-ideas",
        icon: LightbulbIcon
      },
      {
        title: "Admin Communauté",
        titleKey: "nav.admin_community",
        href: "/dashboard/admin-community",
        icon: MessageSquareHeartIcon
      },
      {
        title: "Codes Promo",
        titleKey: "nav.promo_codes",
        href: "/dashboard/promo-codes",
        icon: TagIcon
      },
      {
        title: "Utilisateurs",
        titleKey: "nav.users_admin",
        href: "/dashboard/admin-users",
        icon: UsersIcon
      },
      {
        title: "Crédits",
        titleKey: "nav.credits_admin",
        href: "/dashboard/admin-credits",
        icon: CreditCardIcon
      },
      {
        title: "Factures",
        titleKey: "nav.invoices_admin",
        href: "/dashboard/admin-invoices",
        icon: BadgeDollarSignIcon
      },
      {
        title: "Plans",
        titleKey: "nav.plans_admin",
        href: "/dashboard/admin-plans",
        icon: ComponentIcon
      },
      {
        title: "Rôles & Permissions",
        titleKey: "nav.roles_admin",
        href: "/dashboard/admin-roles",
        icon: ShieldCheckIcon
      },
      {
        title: "Abonnements",
        titleKey: "nav.subscriptions_admin",
        href: "/dashboard/admin-subscriptions",
        icon: ZapIcon
      },
      {
        title: "Automatisations",
        titleKey: "nav.automations_admin",
        href: "/dashboard/admin-automations",
        icon: BrainCircuitIcon
      },
      {
        title: "Fichiers & Stockage",
        titleKey: "nav.storage_admin",
        href: "/dashboard/admin-storage",
        icon: HardDriveIcon
      },
      {
        title: "LLM Manager",
        titleKey: "nav.llm_manager",
        href: "/dashboard/llm-manager",
        icon: BrainIcon
      },
      {
        title: "LLM Clients",
        titleKey: "nav.llm_clients",
        href: "/dashboard/llm-clients",
        icon: SparklesIcon
      },
      {
        title: "IA Agent",
        titleKey: "nav.ia_agent",
        href: "/dashboard/ia-agent",
        icon: BrainCircuitIcon
      },
      {
        title: "Speech to Text",
        titleKey: "nav.speech_to_text",
        href: "/dashboard/speech-to-text",
        icon: SpeechIcon
      },
      {
        title: "Admin Formation",
        href: "/dashboard/admin-formation",
        icon: GraduationCapIcon
      },
      //       {
      //   title: "Gestionnaire de fichiers",
      //   titleKey: "nav.file_manager",
      //   href: "/dashboard/file-manager",
      //   icon: FolderOpenIcon
      // },
      // {
      //   title: "Images",
      //   titleKey: "nav.images",
      //   href: "/dashboard/project-management",
      //   icon: ImageIcon,
      //   items: [
      //     { title: "Générer", titleKey: "nav.generate", href: "/dashboard/apps/ai-image/generator" },
      //     { title: "Modifier", titleKey: "nav.edit", href: "/dashboard/apps/ai-image/modificator" },
      //     { title: "Album", titleKey: "nav.album", href: "/dashboard/apps/ai-image/album" }
      //   ]
      // },
      // { title: "Email", titleKey: "nav.email", href: "/dashboard/apps/mail", icon: MailIcon },
      // { title: "Notes", titleKey: "nav.notes", href: "/dashboard/apps/notes", icon: StickyNoteIcon, isDataBadge: "8" },
      // {
      //   title: "Avancement des tâches",
      //   titleKey: "nav.task_progress",
      //   href: "/dashboard/apps/kanban",
      //   icon: SquareKanbanIcon
      // },
      // { title: "Agenda", titleKey: "nav.calendar", href: "/dashboard/apps/calendar", icon: CalendarIcon },
      // {
      //   title: "Communité",
      //   titleKey: "nav.community",
      //   href: "/dashboard/apps/social-media",
      //   icon: MessageSquareHeartIcon,
      //   isNew: true
      // },
      // { title: "Formation", titleKey: "nav.training", href: "/dashboard/academy/formations", icon: GraduationCapIcon },
      // {
      //   title: "Boîte à idée",
      //   titleKey: "nav.idea_box",
      //   href: "/dashboard/apps/boite-a-idees",
      //   icon: LightbulbIcon
      // },
      // {
      //   title: "Support",
      //   titleKey: "nav.support",
      //   href: "/dashboard/support",
      //   icon: LifeBuoy
      // },

  //     { title: "Project List", href: "/dashboard/project-list" },
  //     {
  //       title: "E-commerce",
  //       href: "#",
  //       icon: ShoppingBagIcon,
  //       items: [
  //         { title: "Dashboard", href: "/dashboard/ecommerce" },
  //         { title: "Product List", href: "/dashboard/pages/products" },
  //         { title: "Product Detail", href: "/dashboard/pages/products/1" },
  //         { title: "Add Product", href: "/dashboard/pages/products/create" },
  //         { title: "Order List", href: "/dashboard/pages/orders" },
  //         { title: "Order Detail", href: "/dashboard/pages/orders/detail" }
  //       ]
  //     },
  //     {
  //       title: "Payment Dashboard",
  //       href: "/dashboard/payment",
  //       icon: CreditCardIcon,
  //       items: [
  //         { title: "Dashboard", href: "/dashboard/payment" },
  //         { title: "Transactions", href: "/dashboard/payment/transactions" }
  //       ]
  //     },
  //     {
  //       title: "Hotel Dashboard",
  //       href: "/dashboard/hotel",
  //       icon: Building2Icon,
  //       items: [
  //         { title: "Dashboard", href: "/dashboard/hotel" },
  //         { title: "Bookings", href: "/dashboard/hotel/bookings" }
  //       ]
  //     },

  //     { title: "Sales", href: "/dashboard/sales", icon: BadgeDollarSignIcon },
  //     { title: "CRM", href: "/dashboard/crm", icon: ChartBarDecreasingIcon },
  //     {
  //       title: "Website Analytics",
  //       href: "/dashboard/website-analytics",
  //       icon: GaugeIcon
  //     },
  //     { title: "Crypto", href: "/dashboard/crypto", icon: WalletMinimalIcon },
  //     { title: "Hospital Management", href: "/dashboard/hospital-management", icon: ActivityIcon },
  //     {
  //       title: "Finance Dashboard",
  //       href: "/dashboard/finance",
  //       icon: WalletMinimalIcon
  //     }
  //   ]
  // },
  // {
  //   title: "Apps",
  //   items: [
  //     {
  //       title: "Kanban",
  //       href: "/dashboard/apps/kanban",
  //       icon: SquareKanbanIcon
  //     },
  //     { title: "Chats", href: "/dashboard/apps/chat", icon: MessageSquareIcon, isDataBadge: "5" },
  //     {
  //       title: "Social Media",
  //       href: "/dashboard/apps/social-media",
  //       icon: MessageSquareHeartIcon,
  //       isNew: true
  //     },
  //     {
  //       title: "Todo List App",
  //       href: "/dashboard/apps/todo-list-app",
  //       icon: SquareCheckIcon
  //     },
      

  //     {
  //       title: "File Manager",
  //       href: "/dashboard/apps/file-manager",
  //       icon: ArchiveRestoreIcon,
  //       isNew: true
  //     },
  //     { title: "Api Keys", href: "/dashboard/apps/api-keys", icon: KeyIcon },
  //     { title: "POS App", href: "/dashboard/apps/pos-system", icon: CookieIcon },
  //     { title: "Courses", href: "/dashboard/apps/courses", icon: BookAIcon, isNew: true }
  //   ]
  // },
  // {
  //   title: "AI Apps",
  //   items: [
  //     {
  //       title: "AI Chat V2",
  //       href: "/dashboard/apps/ai-chat-v2",
  //       icon: BrainCircuitIcon,
  //       isNew: true
  //     },

  //     {
  //       title: "Text to Speech",
  //       href: "/dashboard/apps/text-to-speech",
  //       icon: SpeechIcon,
  //       isComing: true
  //     }
  //   ]
  // },
  // {
  //   title: "Pages",
  //   items: [
  //     {
  //       title: "Users List",
  //       href: "/dashboard/pages/users",
  //       icon: UsersIcon
  //     },
  //     {
  //       title: "Profile",
  //       href: "/dashboard/pages/profile",
  //       icon: UserIcon
  //     },
  //     {
  //       title: "Profile V2",
  //       href: "/dashboard/pages/user-profile",
  //       icon: UserIcon
  //     },
  //     {
  //       title: "Onboarding Flow",
  //       href: "/dashboard/pages/onboarding-flow",
  //       icon: RedoDotIcon
  //     },
  //     {
  //       title: "Empty States",
  //       href: "/dashboard/pages/empty-states/01",
  //       icon: BrushCleaningIcon,
  //       items: [
  //         { title: "Empty States 01", href: "/dashboard/pages/empty-states/01" },
  //         { title: "Empty States 02", href: "/dashboard/pages/empty-states/02" },
  //         { title: "Empty States 03", href: "/dashboard/pages/empty-states/03" }
  //       ]
  //     },
  //     {
  //       title: "Settings",
  //       href: "/dashboard/pages/settings",
  //       icon: SettingsIcon,
  //       items: [
  //         { title: "Profile", href: "/dashboard/pages/settings" },
  //         { title: "Account", href: "/dashboard/pages/settings/account" },
  //         { title: "Billing", href: "/dashboard/pages/settings/billing" },
  //         { title: "Appearance", href: "/dashboard/pages/settings/appearance" },
  //         { title: "Notifications", href: "/dashboard/pages/settings/notifications" },
  //         { title: "Display", href: "/dashboard/pages/settings/display" }
  //       ]
  //     },
  //     {
  //       title: "Pricing",
  //       href: "#",
  //       icon: BadgeDollarSignIcon,
  //       items: [
  //         { title: "Column Pricing", href: "/dashboard/pages/pricing/column" },
  //         { title: "Table Pricing", href: "/dashboard/pages/pricing/table" },
  //         { title: "Single Pricing", href: "/dashboard/pages/pricing/single" }
  //       ]
  //     },
  //     {
  //       title: "Authentication",
  //       href: "/",
  //       icon: FingerprintIcon,
  //       items: [
  //         { title: "Login v1", href: "/dashboard/login/v1" },
  //         { title: "Login v2", href: "/dashboard/login/v2" },
  //         { title: "Register v1", href: "/dashboard/register/v1" },
  //         { title: "Register v2", href: "/dashboard/register/v2" },
  //         { title: "Forgot Password", href: "/dashboard/forgot-password" }
  //       ]
  //     },
  //     {
  //       title: "Error Pages",
  //       href: "/",
  //       icon: FingerprintIcon,
  //       items: [
  //         { title: "404", href: "/dashboard/pages/error/404" },
  //         { title: "500", href: "/dashboard/pages/error/500" },
  //         { title: "403", href: "/dashboard/pages/error/403" }
  //       ]
  //     }
  //   ]
  // },
  // {
  //   title: "Others",
  //   items: [
  //     {
  //       title: "Widgets",
  //       href: "#",
  //       icon: PuzzleIcon,
  //       items: [
  //         { title: "Fitness", href: "/dashboard/widgets/fitness" },
  //         { title: "E-commerce", href: "/dashboard/widgets/ecommerce" },
  //         { title: "Analytics", href: "/dashboard/widgets/analytics" }
  //       ]
  //     },
  //     {
  //       title: "Download Shadcn UI Kit",
  //       href: "/pricing",
  //       icon: ClipboardMinusIcon,
  //       newTab: true
  //     },
  //     {
  //       title: "Components",
  //       href: "/components",
  //       icon: ComponentIcon,
  //       newTab: true
  //     },
  //     {
  //       title: "Blocks",
  //       href: "/blocks",
  //       icon: ComponentIcon,
  //       newTab: true
  //     },
  //     {
  //       title: "Templates",
  //       href: "/templates",
  //       icon: ProportionsIcon,
  //       newTab: true
  //     },
  //     {
  //       title: "Github",
  //       href: "https://github.com/bundui",
  //       icon: GithubIcon,
  //       newTab: true
  //     }
    ]
  }
];

/* ------------------------------------------------------------------ */
/*  Shared item content (used by both static and sortable variants)   */
/* ------------------------------------------------------------------ */

type NavItemProps = {
  item: NavItem[number];
  pathname: string;
  isMobile: boolean;
};

function NavItemContent({ item, pathname, isMobile }: NavItemProps) {
  const { t } = useTranslation();
  const label = item.titleKey ? t(item.titleKey) : item.title;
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

/* ------------------------------------------------------------------ */
/*  Sortable nav item (client-only, after hydration)                  */
/* ------------------------------------------------------------------ */

function SortableNavItem(props: NavItemProps & { editMode?: boolean }) {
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
  /** Called after drag-reorder with the new ordered titles. */
  onReorder?: (titles: string[]) => void;
}

function applyOrder(groups: NavGroup[], order?: string[]): NavGroup[] {
  if (!order) return groups;
  return groups.map((g) => {
    const lookup = new Map(g.items.map((item) => [item.title, item]));
    const ordered = order.map((t) => lookup.get(t)).filter(Boolean) as NavItem;
    return { ...g, items: ordered.length > 0 ? ordered : g.items };
  });
}

export function NavMain({ itemOrder, onReorder }: NavMainProps = {}) {
  const rawPathname = usePathname();
  const pathname = rawPathname.replace(/^\/(fr|en)/, "") || "/";
  const { isMobile } = useSidebar();
  const { t } = useTranslation();
  const [groups, setGroups] = useState<NavGroup[]>(() => applyOrder(navItems, itemOrder));
  const [mounted, setMounted] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showHint, setShowHint] = useState(false);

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

  // Re-apply when itemOrder changes (workspace / user switch)
  useEffect(() => {
    setGroups(applyOrder(navItems, itemOrder));
  }, [itemOrder]);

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

  return (
    <>
      {groups.map((nav, groupIndex) => (
        <SidebarGroup key={nav.title}>
          <SidebarGroupLabel className="justify-between pr-1">
            <span>{nav.titleKey ? t(nav.titleKey) : nav.title}</span>
            {/* Customize toggle — inline inside the label row */}
            <button
              onClick={() => {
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
          </SidebarGroupLabel>

          {/* Onboarding hint — first visit only */}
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
        </SidebarGroup>
      ))}
    </>
  );
}
