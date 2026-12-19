import {
  Archive,
  Banknote,
  Bike,
  Bitcoin,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarCheck,
  ChartBar,
  CheckSquare,
  Clapperboard,
  ContactRound,
  FileClock,
  Fingerprint,
  FolderOpen,
  Forklift,
  Gauge,
  GraduationCap,
  HardDrive,
  HeartPulse,
  Hotel,
  Kanban,
  LayoutDashboard,
  ListChecks,
  ListTodo,
  Lock,
  type LucideIcon,
  Mail,
  MessageSquare,
  NotebookPen,
  Package,
  ReceiptText,
  ScanBarcode,
  Server,
  Settings,
  ShoppingBag,
  SquareArrowUpRight,
  Stethoscope,
  Target,
  UserRound,
  Users,
  UtensilsCrossed,
} from "lucide-react";

export type NavBadge = "new" | "updated" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

interface NavItemBase {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

export interface NavMainLinkItem extends NavItemBase {
  url: string;
  subItems?: never;
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Workspace",
    items: [
      {
        id: "default",
        title: "Today",
        url: "/dashboard/default",
        icon: LayoutDashboard,
      },
      {
        id: "tasks",
        title: "Tasks",
        url: "/dashboard/tasks",
        icon: CheckSquare,
      },
      {
        id: "notes",
        title: "Notes",
        url: "/dashboard/notes",
        icon: NotebookPen,
      },
      {
        id: "calendar",
        title: "Calendar",
        url: "/dashboard/calendar",
        icon: Calendar,
      },
      {
        id: "files",
        title: "Files",
        url: "/dashboard/files",
        icon: HardDrive,
      },
    ],
  },
  {
    id: 5,
    label: "Personal",
    items: [
      {
        id: "finance",
        title: "Money",
        url: "/dashboard/finance",
        icon: Banknote,
      },
      {
        id: "goals",
        title: "Goals & Wishlist",
        url: "/dashboard/goals",
        icon: Target,
      },
      {
        id: "films",
        title: "Films & Watchlist",
        url: "/dashboard/films",
        icon: Clapperboard,
      },
      {
        id: "career",
        title: "Career",
        url: "/dashboard/career",
        icon: Briefcase,
      },
      {
        id: "my-ride",
        title: "My Ride",
        url: "/dashboard/my-ride",
        icon: Bike,
      },
      {
        id: "life-admin",
        title: "Life Admin",
        url: "/dashboard/life-admin",
        icon: FileClock,
      },
    ],
  },
  {
    id: 6,
    label: "Progress",
    items: [
      {
        id: "habits",
        title: "Habits & Routines",
        url: "/dashboard/habits",
        icon: ListChecks,
      },
      {
        id: "learning",
        title: "Learning",
        url: "/dashboard/learning",
        icon: BookOpen,
      },
      {
        id: "weekly-review",
        title: "Weekly Review",
        url: "/dashboard/weekly-review",
        icon: CalendarCheck,
      },
    ],
  },
  {
    id: 7,
    label: "Manage",
    items: [
      {
        id: "backup",
        title: "Backup and restore",
        url: "/dashboard/backup",
        icon: Archive,
      },
      {
        id: "settings",
        title: "Settings",
        url: "/dashboard/settings",
        icon: Settings,
      },
      {
        id: "dashboard-examples",
        title: "Dashboard examples",
        icon: ChartBar,
        subItems: [
          {
            id: "crm",
            title: "CRM",
            url: "/dashboard/crm",
            icon: ChartBar,
          },
          {
            id: "analytics",
            title: "Analytics",
            url: "/dashboard/analytics",
            icon: Gauge,
          },
          {
            id: "productivity",
            title: "Productivity",
            url: "/dashboard/productivity",
            icon: ListTodo,
          },
          {
            id: "ecommerce",
            title: "E-commerce",
            url: "/dashboard/ecommerce",
            icon: ShoppingBag,
          },
          {
            id: "academy",
            title: "Academy",
            url: "/dashboard/academy",
            icon: GraduationCap,
          },
          {
            id: "logistics",
            title: "Logistics",
            url: "/dashboard/logistics",
            icon: Forklift,
          },
          {
            id: "infrastructure",
            title: "Infrastructure",
            url: "/dashboard/infrastructure",
            icon: Server,
          },
          {
            id: "file-manager",
            title: "File Manager",
            url: "/dashboard/file-manager",
            icon: FolderOpen,
          },
          {
            id: "patient-monitoring",
            title: "Patient Monitoring",
            url: "/dashboard/patient-monitoring",
            icon: HeartPulse,
          },
          {
            id: "crypto",
            title: "Crypto",
            url: "/dashboard/crypto",
            icon: Bitcoin,
            badge: "new",
          },
          {
            id: "healthcare",
            title: "Healthcare",
            url: "/dashboard/coming-soon",
            icon: Stethoscope,
            badge: "soon",
            disabled: true,
          },
          {
            id: "pos",
            title: "POS",
            url: "/dashboard/coming-soon",
            icon: ScanBarcode,
            badge: "soon",
            disabled: true,
          },
          {
            id: "hr",
            title: "HR",
            url: "/dashboard/hr",
            icon: ContactRound,
            badge: "new",
          },
          {
            id: "restaurant",
            title: "Restaurant",
            url: "/dashboard/coming-soon",
            icon: UtensilsCrossed,
            badge: "soon",
            disabled: true,
          },
          {
            id: "hotel",
            title: "Hotel",
            url: "/dashboard/coming-soon",
            icon: Hotel,
            badge: "soon",
            disabled: true,
          },
        ],
      },
    ],
  },
  {
    id: 2,
    label: "Template",
    items: [
      {
        id: "example-pages",
        title: "Apps & pages",
        icon: Package,
        subItems: [
          {
            id: "products",
            title: "Products",
            url: "/dashboard/products",
            icon: Package,
            badge: "new",
          },
          {
            id: "email",
            title: "Email",
            url: "/dashboard/mail",
            icon: Mail,
          },
          {
            id: "chat",
            title: "Chat",
            url: "/dashboard/chat",
            icon: MessageSquare,
          },
          {
            id: "kanban",
            title: "Kanban",
            url: "/dashboard/kanban",
            icon: Kanban,
            badge: "updated",
          },
          {
            id: "invoice",
            title: "Invoice",
            url: "/dashboard/invoice",
            icon: ReceiptText,
          },
          {
            id: "profile",
            title: "Profile",
            url: "/dashboard/profile",
            icon: UserRound,
          },
          {
            id: "users",
            title: "Users",
            url: "/dashboard/users",
            icon: Users,
          },
          {
            id: "roles",
            title: "Roles",
            url: "/dashboard/roles",
            icon: Lock,
          },
        ],
      },
      {
        id: "authentication",
        title: "Authentication",
        icon: Fingerprint,
        subItems: [
          { id: "auth-login-v1", title: "Login v1", url: "/auth/v1/login", newTab: true },
          { id: "auth-login-v2", title: "Login v2", url: "/auth/v2/login", newTab: true },
        ],
      },

      {
        id: "legacy-dashboards",
        title: "Legacy dashboards",
        icon: Archive,
        subItems: [
          { id: "legacy-default", title: "Default V1", url: "/dashboard/default-v1" },
          { id: "legacy-crm", title: "CRM V1", url: "/dashboard/crm-v1" },
          { id: "legacy-finance", title: "Finance V1", url: "/dashboard/finance-v1" },
          { id: "legacy-analytics", title: "Analytics V1", url: "/dashboard/analytics-v1" },
        ],
      },

      {
        id: "others",
        title: "Others",
        url: "/dashboard/coming-soon",
        icon: SquareArrowUpRight,
        badge: "soon",
        disabled: true,
      },
    ],
  },
];
