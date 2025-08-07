import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLoanSchema } from "@shared/schema";
import { Plus, Search, DollarSign, HandCoins, TrendingDown } from "lucide-react";
import { z } from "zod";

const loanFormSchema = insertLoanSchema.extend({
  amount: z.string().min(1, "Amount is required"),
  monthlyDeduction: z.string().min(1, "Monthly deduction is required"),
  remainingBalance: z.string().min(1, "Remaining balance is required"),
  interestRate: z.string().optional(),
});

type LoanFormData = z.infer<typeof loanFormSchema>;

export default function Loans() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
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

  const form = useForm<LoanFormData>({
    resolver: zodResolver(loanFormSchema),
    defaultValues: {
      employeeId: "",
      amount: "",
      monthlyDeduction: "",
      remainingBalance: "",
      interestRate: "0",
      startDate: new Date().toISOString().split('T')[0],
      description: "",
    },
  });

  const { data: loans = [], isLoading } = useQuery({
    queryKey: ["/api/loans"],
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
        description: "Failed to load loans",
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

  const createLoanMutation = useMutation({
    mutationFn: async (data: LoanFormData) => {
      const payload = {
        ...data,
        amount: parseFloat(data.amount),
        monthlyDeduction: parseFloat(data.monthlyDeduction),
        remainingBalance: parseFloat(data.remainingBalance),
        interestRate: parseFloat(data.interestRate || "0"),
      };
      await apiRequest("POST", "/api/loans", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loans"] });
      toast({
        title: "Success",
        description: "Loan created successfully",
      });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create loan",
        variant: "destructive",
      });
    },
  });

  const updateLoanMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PUT", `/api/loans/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loans"] });
      toast({
        title: "Success",
        description: "Loan status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update loan status",
        variant: "destructive",
      });
    },
  });

  const getEmployeeById = (id: string) => {
    return employees.find((emp: any) => emp.id === id);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      Active: { className: "bg-green-100 text-green-800" },
      Paid: { className: "bg-blue-100 text-blue-800" },
      Defaulted: { className: "bg-red-100 text-red-800" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Active;

    return (
      <Badge className={config.className}>
        {status}
      </Badge>
    );
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(num || 0);
  };

  const calculateProgress = (original: string | number, remaining: string | number) => {
    const orig = typeof original === 'string' ? parseFloat(original) : original;
    const rem = typeof remaining === 'string' ? parseFloat(remaining) : remaining;
    if (orig === 0) return 0;
    return ((orig - rem) / orig) * 100;
  };

  const onSubmit = (data: LoanFormData) => {
    createLoanMutation.mutate(data);
  };

  const handleMarkAsPaid = (loanId: string) => {
    if (confirm("Mark this loan as paid?")) {
      updateLoanMutation.mutate({ id: loanId, status: "Paid" });
    }
  };

  const filteredLoans = loans.filter((loan: any) => {
    const employee = getEmployeeById(loan.employeeId);
    const searchText = `${employee?.firstName} ${employee?.lastName} ${employee?.employeeId} ${loan.description}`.toLowerCase();
    const matchesSearch = searchText.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || loan.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const totalActiveLoans = loans.filter((loan: any) => loan.status === "Active").length;
  const totalLoanAmount = loans.reduce((sum: number, loan: any) => 
    sum + (parseFloat(loan.amount) || 0), 0
  );
  const totalRemainingBalance = loans.reduce((sum: number, loan: any) => 
    sum + (parseFloat(loan.remainingBalance) || 0), 0
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="space-y-6">
            {/* Loan Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Active Loans</p>
                      <p className="text-3xl font-bold text-gray-900">{totalActiveLoans}</p>
                    </div>
                    <HandCoins className="w-12 h-12 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Loan Amount</p>
                      <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalLoanAmount)}</p>
                    </div>
                    <DollarSign className="w-12 h-12 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Outstanding Balance</p>
                      <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalRemainingBalance)}</p>
                    </div>
                    <TrendingDown className="w-12 h-12 text-red-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Loans Management */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    Loan Management
                  </CardTitle>
                  <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-blue-600 text-white hover:bg-blue-700">
                        <Plus className="w-4 h-4 mr-2" />
                        New Loan
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Create New Loan</DialogTitle>
                      </DialogHeader>
                      <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                          <FormField
                            control={form.control}
                            name="employeeId"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Employee</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select employee" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {employees.map((employee: any) => (
                                      <SelectItem key={employee.id} value={employee.id}>
                                        {employee.firstName} {employee.lastName} ({employee.employeeId})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="amount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Loan Amount</FormLabel>
                                  <FormControl>
                                    <Input type="number" step="0.01" placeholder="50000.00" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="interestRate"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Interest Rate (%)</FormLabel>
                                  <FormControl>
                                    <Input type="number" step="0.01" placeholder="5.00" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="monthlyDeduction"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Monthly Deduction</FormLabel>
                                  <FormControl>
                                    <Input type="number" step="0.01" placeholder="2500.00" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="remainingBalance"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Remaining Balance</FormLabel>
                                  <FormControl>
                                    <Input type="number" step="0.01" placeholder="50000.00" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <FormField
                            control={form.control}
                            name="startDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Start Date</FormLabel>
                                <FormControl>
                                  <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Loan description..." {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="flex justify-end space-x-3">
                            <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                              Cancel
                            </Button>
                            <Button 
                              type="submit" 
                              disabled={createLoanMutation.isPending}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              {createLoanMutation.isPending ? "Creating..." : "Create Loan"}
                            </Button>
                          </div>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search loans..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Paid">Paid</SelectItem>
                      <SelectItem value="Defaulted">Defaulted</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Loan Amount</TableHead>
                        <TableHead>Monthly Deduction</TableHead>
                        <TableHead>Remaining Balance</TableHead>
                        <TableHead>Progress</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Start Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8">
                            Loading loans...
                          </TableCell>
                        </TableRow>
                      ) : filteredLoans.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                            {searchTerm || statusFilter !== "all" 
                              ? "No loans found matching your filters." 
                              : "No loans found. Create a new loan to get started."
                            }
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredLoans.map((loan: any) => {
                          const employee = getEmployeeById(loan.employeeId);
                          const progress = calculateProgress(loan.amount, loan.remainingBalance);
                          
                          return (
                            <TableRow key={loan.id}>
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
                              <TableCell className="font-medium">
                                {formatCurrency(loan.amount)}
                              </TableCell>
                              <TableCell>
                                {formatCurrency(loan.monthlyDeduction)}
                              </TableCell>
                              <TableCell className="font-medium text-red-600">
                                {formatCurrency(loan.remainingBalance)}
                              </TableCell>
                              <TableCell>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div 
                                    className="bg-blue-600 h-2 rounded-full" 
                                    style={{ width: `${progress}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs text-gray-500">{progress.toFixed(1)}% paid</span>
                              </TableCell>
                              <TableCell>
                                {getStatusBadge(loan.status)}
                              </TableCell>
                              <TableCell className="text-sm text-gray-500">
                                {new Date(loan.startDate).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                {loan.status === "Active" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleMarkAsPaid(loan.id)}
                                    disabled={updateLoanMutation.isPending}
                                    className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  >
                                    Mark as Paid
                                  </Button>
                                )}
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
