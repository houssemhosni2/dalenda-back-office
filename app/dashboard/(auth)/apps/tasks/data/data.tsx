import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle,
  Circle,
  CircleOff,
  HelpCircle,
  Timer,
} from "lucide-react"
import i18n from "@/i18n"

const t = (key: string) => i18n.t(key)

export const labels = [
  {
    value: "bug",
    get label() { return t("tasks.bug") },
  },
  {
    value: "feature",
    get label() { return t("tasks.feature") },
  },
  {
    value: "documentation",
    get label() { return t("tasks.documentation") },
  },
]

export const statuses = [
  {
    value: "backlog",
    get label() { return t("tasks.backlog") },
    icon: HelpCircle,
  },
  {
    value: "todo",
    get label() { return t("tasks.todo") },
    icon: Circle,
  },
  {
    value: "in progress",
    get label() { return t("tasks.in_progress") },
    icon: Timer,
  },
  {
    value: "done",
    get label() { return t("tasks.done") },
    icon: CheckCircle,
  },
  {
    value: "canceled",
    get label() { return t("tasks.canceled") },
    icon: CircleOff,
  },
]

export const priorities = [
  {
    get label() { return t("tasks.low") },
    value: "low",
    icon: ArrowDown,
  },
  {
    get label() { return t("tasks.medium") },
    value: "medium",
    icon: ArrowRight,
  },
  {
    get label() { return t("tasks.high") },
    value: "high",
    icon: ArrowUp,
  },
]
