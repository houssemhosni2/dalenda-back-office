import { z } from "zod";

// Legacy task schema (used by data-table components)
export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  label: z.string(),
  priority: z.string(),
});

export type Task = z.infer<typeof taskSchema>;

export const unitTaskSchema = z.object({
  id: z.string(),
  name: z.string(),
  user: z.string(),
  scheduledDate: z.string(),
  lastExecution: z.string().nullable(),
  nextExecution: z.string().nullable(),
  status: z.enum(["planifiee", "terminee", "erreur", "annulee"]),
});

export const recurringTaskSchema = z.object({
  id: z.string(),
  name: z.string(),
  user: z.string(),
  frequency: z.string(),
  lastExecution: z.string().nullable(),
  nextExecution: z.string().nullable(),
  status: z.enum(["actif", "erreur", "pause", "terminee"]),
});

export const plannedTasksDataSchema = z.object({
  unitTasks: z.array(unitTaskSchema),
  recurringTasks: z.array(recurringTaskSchema),
});

export type UnitTask = z.infer<typeof unitTaskSchema>;
export type RecurringTask = z.infer<typeof recurringTaskSchema>;
export type PlannedTasksData = z.infer<typeof plannedTasksDataSchema>;
