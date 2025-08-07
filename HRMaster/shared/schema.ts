import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  date,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enums
export const departmentEnum = pgEnum("department", [
  "HR",
  "IT",
  "Marketing",
  "Finance",
  "Operations",
  "Sales",
  "Legal",
]);

export const positionEnum = pgEnum("position", [
  "Manager",
  "Senior",
  "Junior",
  "Intern",
  "Executive",
  "Director",
]);

export const employmentStatusEnum = pgEnum("employment_status", [
  "Active",
  "Inactive",
  "Terminated",
  "On Leave",
]);

export const requestTypeEnum = pgEnum("request_type", [
  "Leave",
  "Supplies",
  "Event",
  "Training",
  "Equipment",
]);

export const requestStatusEnum = pgEnum("request_status", [
  "Pending",
  "Approved",
  "Rejected",
  "In Review",
]);

export const timeLogStatusEnum = pgEnum("time_log_status", [
  "Present",
  "Late",
  "Absent",
  "On Leave",
  "Holiday",
]);

export const loanStatusEnum = pgEnum("loan_status", [
  "Active",
  "Paid",
  "Defaulted",
]);

export const contractStatusEnum = pgEnum("contract_status", [
  "Active",
  "Expired",
  "Terminated",
]);

export const evaluationStatusEnum = pgEnum("evaluation_status", [
  "Pending",
  "Completed",
  "Overdue",
]);

export const memoUrgencyEnum = pgEnum("memo_urgency", [
  "Low",
  "Medium",
  "High",
  "Critical",
]);

// Employees table
export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().unique(),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  email: varchar("email").unique(),
  phone: varchar("phone"),
  address: text("address"),
  department: departmentEnum("department").notNull(),
  position: positionEnum("position").notNull(),
  employmentStatus: employmentStatusEnum("employment_status").default("Active"),
  hireDate: date("hire_date").notNull(),
  birthDate: date("birth_date"),
  emergencyContact: text("emergency_contact"),
  basicSalary: decimal("basic_salary", { precision: 10, scale: 2 }).notNull(),
  sssNumber: varchar("sss_number"),
  philhealthNumber: varchar("philhealth_number"),
  pagibigNumber: varchar("pagibig_number"),
  tinNumber: varchar("tin_number"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Time Logs table
export const timeLogs = pgTable("time_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  date: date("date").notNull(),
  timeIn: timestamp("time_in"),
  breakOut: timestamp("break_out"),
  breakIn: timestamp("break_in"),
  timeOut: timestamp("time_out"),
  totalHours: decimal("total_hours", { precision: 4, scale: 2 }),
  overtimeHours: decimal("overtime_hours", { precision: 4, scale: 2 }).default("0"),
  status: timeLogStatusEnum("status").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Requests table
export const requests = pgTable("requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  type: requestTypeEnum("type").notNull(),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  startDate: date("start_date"),
  endDate: date("end_date"),
  status: requestStatusEnum("status").default("Pending"),
  approvedBy: varchar("approved_by").references(() => employees.id),
  approvedAt: timestamp("approved_at"),
  rejectionReason: text("rejection_reason"),
  attachments: text("attachments").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payroll table
export const payroll = pgTable("payroll", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  basicSalary: decimal("basic_salary", { precision: 10, scale: 2 }).notNull(),
  overtimePay: decimal("overtime_pay", { precision: 10, scale: 2 }).default("0"),
  holidayPay: decimal("holiday_pay", { precision: 10, scale: 2 }).default("0"),
  additionalPay: decimal("additional_pay", { precision: 10, scale: 2 }).default("0"),
  grossPay: decimal("gross_pay", { precision: 10, scale: 2 }).notNull(),
  sssDeduction: decimal("sss_deduction", { precision: 10, scale: 2 }).default("0"),
  philhealthDeduction: decimal("philhealth_deduction", { precision: 10, scale: 2 }).default("0"),
  pagibigDeduction: decimal("pagibig_deduction", { precision: 10, scale: 2 }).default("0"),
  taxDeduction: decimal("tax_deduction", { precision: 10, scale: 2 }).default("0"),
  loanDeduction: decimal("loan_deduction", { precision: 10, scale: 2 }).default("0"),
  otherDeductions: decimal("other_deductions", { precision: 10, scale: 2 }).default("0"),
  totalDeductions: decimal("total_deductions", { precision: 10, scale: 2 }).notNull(),
  netPay: decimal("net_pay", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Loans table
export const loans = pgTable("loans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  interestRate: decimal("interest_rate", { precision: 5, scale: 2 }).default("0"),
  monthlyDeduction: decimal("monthly_deduction", { precision: 10, scale: 2 }).notNull(),
  remainingBalance: decimal("remaining_balance", { precision: 10, scale: 2 }).notNull(),
  status: loanStatusEnum("status").default("Active"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Contracts table
export const contracts = pgTable("contracts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  title: varchar("title").notNull(),
  contractType: varchar("contract_type").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: contractStatusEnum("status").default("Active"),
  filePath: varchar("file_path"),
  terms: text("terms"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Performance Evaluations table
export const evaluations = pgTable("evaluations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  evaluatorId: varchar("evaluator_id").references(() => employees.id).notNull(),
  period: varchar("period").notNull(),
  overallScore: decimal("overall_score", { precision: 3, scale: 2 }),
  goals: text("goals"),
  achievements: text("achievements"),
  areasForImprovement: text("areas_for_improvement"),
  comments: text("comments"),
  status: evaluationStatusEnum("status").default("Pending"),
  dueDate: date("due_date"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Memos table
export const memos = pgTable("memos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  content: text("content").notNull(),
  authorId: varchar("author_id").references(() => employees.id).notNull(),
  urgency: memoUrgencyEnum("urgency").default("Medium"),
  isActive: boolean("is_active").default(true),
  publishDate: timestamp("publish_date").defaultNow(),
  expiryDate: timestamp("expiry_date"),
  attachments: text("attachments").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const employeesRelations = relations(employees, ({ many }) => ({
  timeLogs: many(timeLogs),
  requests: many(requests),
  payroll: many(payroll),
  loans: many(loans),
  contracts: many(contracts),
  evaluations: many(evaluations),
  evaluationsAsEvaluator: many(evaluations, { relationName: "evaluator" }),
  memos: many(memos),
}));

export const timeLogsRelations = relations(timeLogs, ({ one }) => ({
  employee: one(employees, {
    fields: [timeLogs.employeeId],
    references: [employees.id],
  }),
}));

export const requestsRelations = relations(requests, ({ one }) => ({
  employee: one(employees, {
    fields: [requests.employeeId],
    references: [employees.id],
  }),
  approver: one(employees, {
    fields: [requests.approvedBy],
    references: [employees.id],
    relationName: "approver",
  }),
}));

export const payrollRelations = relations(payroll, ({ one }) => ({
  employee: one(employees, {
    fields: [payroll.employeeId],
    references: [employees.id],
  }),
}));

export const loansRelations = relations(loans, ({ one }) => ({
  employee: one(employees, {
    fields: [loans.employeeId],
    references: [employees.id],
  }),
}));

export const contractsRelations = relations(contracts, ({ one }) => ({
  employee: one(employees, {
    fields: [contracts.employeeId],
    references: [employees.id],
  }),
}));

export const evaluationsRelations = relations(evaluations, ({ one }) => ({
  employee: one(employees, {
    fields: [evaluations.employeeId],
    references: [employees.id],
  }),
  evaluator: one(employees, {
    fields: [evaluations.evaluatorId],
    references: [employees.id],
    relationName: "evaluator",
  }),
}));

export const memosRelations = relations(memos, ({ one }) => ({
  author: one(employees, {
    fields: [memos.authorId],
    references: [employees.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const insertEmployeeSchema = createInsertSchema(employees).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTimeLogSchema = createInsertSchema(timeLogs).omit({
  id: true,
  createdAt: true,
});

export const insertRequestSchema = createInsertSchema(requests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  approvedBy: true,
  approvedAt: true,
});

export const insertPayrollSchema = createInsertSchema(payroll).omit({
  id: true,
  createdAt: true,
});

export const insertLoanSchema = createInsertSchema(loans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContractSchema = createInsertSchema(contracts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEvaluationSchema = createInsertSchema(evaluations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
});

export const insertMemoSchema = createInsertSchema(memos).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type TimeLog = typeof timeLogs.$inferSelect;
export type InsertTimeLog = z.infer<typeof insertTimeLogSchema>;
export type Request = typeof requests.$inferSelect;
export type InsertRequest = z.infer<typeof insertRequestSchema>;
export type Payroll = typeof payroll.$inferSelect;
export type InsertPayroll = z.infer<typeof insertPayrollSchema>;
export type Loan = typeof loans.$inferSelect;
export type InsertLoan = z.infer<typeof insertLoanSchema>;
export type Contract = typeof contracts.$inferSelect;
export type InsertContract = z.infer<typeof insertContractSchema>;
export type Evaluation = typeof evaluations.$inferSelect;
export type InsertEvaluation = z.infer<typeof insertEvaluationSchema>;
export type Memo = typeof memos.$inferSelect;
export type InsertMemo = z.infer<typeof insertMemoSchema>;
