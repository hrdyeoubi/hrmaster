import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, Printer, Download, Calendar, DollarSign } from "lucide-react";

export default function Payroll() {
  const [selectedPeriod, setSelectedPeriod] = useState("current");
  const [selectedEmployee, setSelectedEmployee] = useState("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isUnauthorizedError) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [toast]);

  const { data: payrollRecords = [], isLoading } = useQuery({
    queryKey: ["/api/payroll", selectedEmployee],
    queryFn: async () => {
      let url = "/api/payroll";
      if (selectedEmployee !== "all") {
        url += `?employeeId=${selectedEmployee}`;
      }
      
      const response = await fetch(url, { credentials: "include" });
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to load payroll records",
        variant: "destructive",
      });
    },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["/api/employees"],
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
    },
  });

  const generatePayrollMutation = useMutation({
    mutationFn: async (employeeId: string) => {
      // Calculate payroll for employee
      const employee = employees.find((emp: any) => emp.id === employeeId);
      if (!employee) throw new Error("Employee not found");

      const today = new Date();
      const periodStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const periodEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

      const basicSalary = parseFloat(employee.basicSalary) || 0;
      const overtimePay = 0; // Would be calculated from time logs
      const holidayPay = 0;
      const additionalPay = 0;
      const grossPay = basicSalary + overtimePay + holidayPay + additionalPay;

      // Calculate deductions (simplified)
      const sssDeduction = Math.min(grossPay * 0.045, 1125); // 4.5% with ceiling
      const philhealthDeduction = Math.min(grossPay * 0.0175, 437.50); // 1.75% with ceiling
      const pagibigDeduction = Math.min(grossPay * 0.02, 200); // 2% with ceiling
      const taxDeduction = Math.max((grossPay - 20833) * 0.20, 0); // Simplified tax calculation
      const loanDeduction = 0; // Would be calculated from active loans
      const otherDeductions = 0;
      const totalDeductions = sssDeduction + philhealthDeduction + pagibigDeduction + taxDeduction + loanDeduction + otherDeductions;
      const netPay = grossPay - totalDeductions;

      const payrollData = {
        employeeId,
        periodStart: periodStart.toISOString().split('T')[0],
        periodEnd: periodEnd.toISOString().split('T')[0],
        basicSalary: basicSalary.toString(),
        overtimePay: overtimePay.toString(),
        holidayPay: holidayPay.toString(),
        additionalPay: additionalPay.toString(),
        grossPay: grossPay.toString(),
        sssDeduction: sssDeduction.toString(),
        philhealthDeduction: philhealthDeduction.toString(),
        pagibigDeduction: pagibigDeduction.toString(),
        taxDeduction: taxDeduction.toString(),
        loanDeduction: loanDeduction.toString(),
        otherDeductions: otherDeductions.toString(),
        totalDeductions: totalDeductions.toString(),
        netPay: netPay.toString(),
      };

      await apiRequest("POST", "/api/payroll", payrollData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payroll"] });
      toast({
        title: "Success",
        description: "Payroll generated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to generate payroll",
        variant: "destructive",
      });
    },
  });

  const getEmployeeById = (id: string) => {
    return employees.find((emp: any) => emp.id === id);
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(num || 0);
  };

  const handleGeneratePayroll = () => {
    if (selectedEmployee === "all") {
      // Generate for all employees
      employees.forEach((employee: any) => {
        generatePayrollMutation.mutate(employee.id);
      });
    } else {
      generatePayrollMutation.mutate(selectedEmployee);
    }
  };

  const handlePrintPayslip = (payrollId: string) => {
    // In a real implementation, this would open a print-friendly payslip
    window.print();
  };

  const currentPayPeriod = {
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toLocaleDateString(),
    end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toLocaleDateString(),
  };

  const totalGrossPay = payrollRecords.reduce((sum: number, record: any) => 
    sum + (parseFloat(record.grossPay) || 0), 0
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="space-y-6">
            {/* Payroll Overview */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    Payroll System
                  </CardTitle>
                  <Button 
                    onClick={handleGeneratePayroll}
                    disabled={generatePayrollMutation.isPending}
                    className="bg-green-600 text-white hover:bg-green-700"
                  >
                    <Calculator className="w-4 h-4 mr-2" />
                    {generatePayrollMutation.isPending ? 'Generating...' : 'Generate Payroll'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-blue-900">Current Pay Period</h4>
                        <p className="text-sm text-blue-700">
                          {currentPayPeriod.start} - {currentPayPeriod.end}
                        </p>
                      </div>
                      <Calendar className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>
                  
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-green-900">Total Gross Pay</h4>
                        <p className="text-2xl font-bold text-green-900">
                          {formatCurrency(totalGrossPay)}
                        </p>
                      </div>
                      <DollarSign className="w-8 h-8 text-green-600" />
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-purple-900">Payroll Records</h4>
                        <p className="text-2xl font-bold text-purple-900">
                          {payrollRecords.length}
                        </p>
                      </div>
                      <Printer className="w-8 h-8 text-purple-600" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-4 mb-6">
                  <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="All Employees" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Employees</SelectItem>
                      {employees.map((employee: any) => (
                        <SelectItem key={employee.id} value={employee.id}>
                          {employee.firstName} {employee.lastName} ({employee.employeeId})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Period" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="current">Current Period</SelectItem>
                      <SelectItem value="previous">Previous Period</SelectItem>
                      <SelectItem value="last3">Last 3 Months</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Button variant="outline" className="ml-auto">
                    <Download className="w-4 h-4 mr-2" />
                    Export All
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Payroll Records Table */}
            <Card>
              <CardHeader>
                <CardTitle>Payroll Records</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Period</TableHead>
                        <TableHead>Gross Pay</TableHead>
                        <TableHead>Deductions</TableHead>
                        <TableHead>Net Pay</TableHead>
                        <TableHead>Generated</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8">
                            Loading payroll records...
                          </TableCell>
                        </TableRow>
                      ) : payrollRecords.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                            No payroll records found. Generate payroll to get started.
                          </TableCell>
                        </TableRow>
                      ) : (
                        payrollRecords.map((record: any) => {
                          const employee = getEmployeeById(record.employeeId);
                          
                          return (
                            <TableRow key={record.id}>
                              <TableCell>
                                <div className="flex items-center space-x-3">
                                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                    <span className="text-sm font-medium text-gray-600">
                                      {employee?.firstName?.[0]}{employee?.lastName?.[0]}
                                    </span>
                                  </div>
                                  <div>
                                    <div className="text-sm font-medium text-gray-900">
                                      {employee?.firstName} {employee?.lastName}
                                    </div>
                                    <div className="text-sm text-gray-500">
                                      {employee?.employeeId}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div>{new Date(record.periodStart).toLocaleDateString()}</div>
                                  <div className="text-gray-500">to {new Date(record.periodEnd).toLocaleDateString()}</div>
                                </div>
                              </TableCell>
                              <TableCell className="font-medium text-green-600">
                                {formatCurrency(record.grossPay)}
                              </TableCell>
                              <TableCell className="text-red-600">
                                -{formatCurrency(record.totalDeductions)}
                              </TableCell>
                              <TableCell className="font-bold text-blue-600">
                                {formatCurrency(record.netPay)}
                              </TableCell>
                              <TableCell className="text-sm text-gray-500">
                                {new Date(record.createdAt).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handlePrintPayslip(record.id)}
                                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                  >
                                    <Printer className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
