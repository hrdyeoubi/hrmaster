import {
  users,
  employees,
  timeLogs,
  requests,
  payroll,
  loans,
  contracts,
  evaluations,
  memos,
  type User,
  type UpsertUser,
  type Employee,
  type InsertEmployee,
  type TimeLog,
  type InsertTimeLog,
  type Request,
  type InsertRequest,
  type Payroll,
  type InsertPayroll,
  type Loan,
  type InsertLoan,
  type Contract,
  type InsertContract,
  type Evaluation,
  type InsertEvaluation,
  type Memo,
  type InsertMemo,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Employee operations
  getEmployees(): Promise<Employee[]>;
  getEmployee(id: string): Promise<Employee | undefined>;
  getEmployeeByEmployeeId(employeeId: string): Promise<Employee | undefined>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(id: string, employee: Partial<InsertEmployee>): Promise<Employee>;
  deleteEmployee(id: string): Promise<void>;

  // Time log operations
  getTimeLogs(date?: string): Promise<TimeLog[]>;
  getEmployeeTimeLogs(employeeId: string, startDate?: string, endDate?: string): Promise<TimeLog[]>;
  createTimeLog(timeLog: InsertTimeLog): Promise<TimeLog>;
  updateTimeLog(id: string, timeLog: Partial<InsertTimeLog>): Promise<TimeLog>;

  // Request operations
  getRequests(): Promise<Request[]>;
  getEmployeeRequests(employeeId: string): Promise<Request[]>;
  createRequest(request: InsertRequest): Promise<Request>;
  updateRequest(id: string, request: Partial<Request>): Promise<Request>;

  // Payroll operations
  getPayrollRecords(employeeId?: string): Promise<Payroll[]>;
  createPayroll(payroll: InsertPayroll): Promise<Payroll>;

  // Loan operations
  getLoans(employeeId?: string): Promise<Loan[]>;
  createLoan(loan: InsertLoan): Promise<Loan>;
  updateLoan(id: string, loan: Partial<InsertLoan>): Promise<Loan>;

  // Contract operations
  getContracts(employeeId?: string): Promise<Contract[]>;
  createContract(contract: InsertContract): Promise<Contract>;
  updateContract(id: string, contract: Partial<InsertContract>): Promise<Contract>;

  // Evaluation operations
  getEvaluations(employeeId?: string): Promise<Evaluation[]>;
  createEvaluation(evaluation: InsertEvaluation): Promise<Evaluation>;
  updateEvaluation(id: string, evaluation: Partial<InsertEvaluation>): Promise<Evaluation>;

  // Memo operations
  getMemos(): Promise<Memo[]>;
  createMemo(memo: InsertMemo): Promise<Memo>;
  updateMemo(id: string, memo: Partial<InsertMemo>): Promise<Memo>;

  // Dashboard statistics
  getDashboardStats(): Promise<{
    totalEmployees: number;
    presentToday: number;
    pendingRequests: number;
    onLeave: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Employee operations
  async getEmployees(): Promise<Employee[]> {
    return await db.select().from(employees).orderBy(desc(employees.createdAt));
  }

  async getEmployee(id: string): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.id, id));
    return employee;
  }

  async getEmployeeByEmployeeId(employeeId: string): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.employeeId, employeeId));
    return employee;
  }

  async createEmployee(employee: InsertEmployee): Promise<Employee> {
    const [newEmployee] = await db.insert(employees).values(employee).returning();
    return newEmployee;
  }

  async updateEmployee(id: string, employee: Partial<InsertEmployee>): Promise<Employee> {
    const [updatedEmployee] = await db
      .update(employees)
      .set({ ...employee, updatedAt: new Date() })
      .where(eq(employees.id, id))
      .returning();
    return updatedEmployee;
  }

  async deleteEmployee(id: string): Promise<void> {
    await db.delete(employees).where(eq(employees.id, id));
  }

  // Time log operations
  async getTimeLogs(date?: string): Promise<TimeLog[]> {
    if (date) {
      return await db.select().from(timeLogs).where(eq(timeLogs.date, date)).orderBy(desc(timeLogs.date));
    }
    
    return await db.select().from(timeLogs).orderBy(desc(timeLogs.date));
  }

  async getEmployeeTimeLogs(employeeId: string, startDate?: string, endDate?: string): Promise<TimeLog[]> {
    if (startDate && endDate) {
      return await db.select().from(timeLogs).where(
        and(
          eq(timeLogs.employeeId, employeeId),
          gte(timeLogs.date, startDate),
          lte(timeLogs.date, endDate)
        )
      ).orderBy(desc(timeLogs.date));
    }
    
    return await db.select().from(timeLogs).where(eq(timeLogs.employeeId, employeeId)).orderBy(desc(timeLogs.date));
  }

  async createTimeLog(timeLog: InsertTimeLog): Promise<TimeLog> {
    const [newTimeLog] = await db.insert(timeLogs).values(timeLog).returning();
    return newTimeLog;
  }

  async updateTimeLog(id: string, timeLog: Partial<InsertTimeLog>): Promise<TimeLog> {
    const [updatedTimeLog] = await db
      .update(timeLogs)
      .set(timeLog)
      .where(eq(timeLogs.id, id))
      .returning();
    return updatedTimeLog;
  }

  // Request operations
  async getRequests(): Promise<Request[]> {
    return await db.select().from(requests).orderBy(desc(requests.createdAt));
  }

  async getEmployeeRequests(employeeId: string): Promise<Request[]> {
    return await db
      .select()
      .from(requests)
      .where(eq(requests.employeeId, employeeId))
      .orderBy(desc(requests.createdAt));
  }

  async createRequest(request: InsertRequest): Promise<Request> {
    const [newRequest] = await db.insert(requests).values(request).returning();
    return newRequest;
  }

  async updateRequest(id: string, request: Partial<Request>): Promise<Request> {
    const [updatedRequest] = await db
      .update(requests)
      .set({ ...request, updatedAt: new Date() })
      .where(eq(requests.id, id))
      .returning();
    return updatedRequest;
  }

  // Payroll operations
  async getPayrollRecords(employeeId?: string): Promise<Payroll[]> {
    if (employeeId) {
      return await db.select().from(payroll).where(eq(payroll.employeeId, employeeId)).orderBy(desc(payroll.periodEnd));
    }
    
    return await db.select().from(payroll).orderBy(desc(payroll.periodEnd));
  }

  async createPayroll(payrollRecord: InsertPayroll): Promise<Payroll> {
    const [newPayroll] = await db.insert(payroll).values(payrollRecord).returning();
    return newPayroll;
  }

  // Loan operations
  async getLoans(employeeId?: string): Promise<Loan[]> {
    if (employeeId) {
      return await db.select().from(loans).where(eq(loans.employeeId, employeeId)).orderBy(desc(loans.createdAt));
    }
    
    return await db.select().from(loans).orderBy(desc(loans.createdAt));
  }

  async createLoan(loan: InsertLoan): Promise<Loan> {
    const [newLoan] = await db.insert(loans).values(loan).returning();
    return newLoan;
  }

  async updateLoan(id: string, loan: Partial<InsertLoan>): Promise<Loan> {
    const [updatedLoan] = await db
      .update(loans)
      .set({ ...loan, updatedAt: new Date() })
      .where(eq(loans.id, id))
      .returning();
    return updatedLoan;
  }

  // Contract operations
  async getContracts(employeeId?: string): Promise<Contract[]> {
    if (employeeId) {
      return await db.select().from(contracts).where(eq(contracts.employeeId, employeeId)).orderBy(desc(contracts.createdAt));
    }
    
    return await db.select().from(contracts).orderBy(desc(contracts.createdAt));
  }

  async createContract(contract: InsertContract): Promise<Contract> {
    const [newContract] = await db.insert(contracts).values(contract).returning();
    return newContract;
  }

  async updateContract(id: string, contract: Partial<InsertContract>): Promise<Contract> {
    const [updatedContract] = await db
      .update(contracts)
      .set({ ...contract, updatedAt: new Date() })
      .where(eq(contracts.id, id))
      .returning();
    return updatedContract;
  }

  // Evaluation operations
  async getEvaluations(employeeId?: string): Promise<Evaluation[]> {
    if (employeeId) {
      return await db.select().from(evaluations).where(eq(evaluations.employeeId, employeeId)).orderBy(desc(evaluations.createdAt));
    }
    
    return await db.select().from(evaluations).orderBy(desc(evaluations.createdAt));
  }

  async createEvaluation(evaluation: InsertEvaluation): Promise<Evaluation> {
    const [newEvaluation] = await db.insert(evaluations).values(evaluation).returning();
    return newEvaluation;
  }

  async updateEvaluation(id: string, evaluation: Partial<InsertEvaluation>): Promise<Evaluation> {
    const [updatedEvaluation] = await db
      .update(evaluations)
      .set({ ...evaluation, updatedAt: new Date() })
      .where(eq(evaluations.id, id))
      .returning();
    return updatedEvaluation;
  }

  // Memo operations
  async getMemos(): Promise<Memo[]> {
    return await db
      .select()
      .from(memos)
      .where(eq(memos.isActive, true))
      .orderBy(desc(memos.publishDate));
  }

  async createMemo(memo: InsertMemo): Promise<Memo> {
    const [newMemo] = await db.insert(memos).values(memo).returning();
    return newMemo;
  }

  async updateMemo(id: string, memo: Partial<InsertMemo>): Promise<Memo> {
    const [updatedMemo] = await db
      .update(memos)
      .set({ ...memo, updatedAt: new Date() })
      .where(eq(memos.id, id))
      .returning();
    return updatedMemo;
  }

  // Dashboard statistics
  async getDashboardStats(): Promise<{
    totalEmployees: number;
    presentToday: number;
    pendingRequests: number;
    onLeave: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    
    const [totalEmployeesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(eq(employees.employmentStatus, "Active"));

    const [presentTodayResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(timeLogs)
      .where(and(eq(timeLogs.date, today), eq(timeLogs.status, "Present")));

    const [pendingRequestsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(requests)
      .where(eq(requests.status, "Pending"));

    const [onLeaveResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(timeLogs)
      .where(and(eq(timeLogs.date, today), eq(timeLogs.status, "On Leave")));

    return {
      totalEmployees: totalEmployeesResult?.count || 0,
      presentToday: presentTodayResult?.count || 0,
      pendingRequests: pendingRequestsResult?.count || 0,
      onLeave: onLeaveResult?.count || 0,
    };
  }
}

export const storage = new DatabaseStorage();
