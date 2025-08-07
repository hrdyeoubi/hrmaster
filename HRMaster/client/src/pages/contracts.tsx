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
import { insertContractSchema } from "@shared/schema";
import { Plus, Search, FileSignature, AlertTriangle, Download, Calendar } from "lucide-react";
import { z } from "zod";

const contractFormSchema = insertContractSchema;

type ContractFormData = z.infer<typeof contractFormSchema>;

export default function Contracts() {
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

  const form = useForm<ContractFormData>({
    resolver: zodResolver(contractFormSchema),
    defaultValues: {
      employeeId: "",
      title: "",
      contractType: "",
      startDate: "",
      endDate: "",
      terms: "",
      filePath: "",
    },
  });

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ["/api/contracts"],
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
        description: "Failed to load contracts",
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

  const createContractMutation = useMutation({
    mutationFn: async (data: ContractFormData) => {
      await apiRequest("POST", "/api/contracts", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contracts"] });
      toast({
        title: "Success",
        description: "Contract created successfully",
      });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create contract",
        variant: "destructive",
      });
    },
  });

  const updateContractMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PUT", `/api/contracts/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contracts"] });
      toast({
        title: "Success",
        description: "Contract status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update contract status",
        variant: "destructive",
      });
    },
  });

  const getEmployeeById = (id: string) => {
    return employees.find((emp: any) => emp.id === id);
  };

  const getStatusBadge = (status: string, endDate?: string) => {
    // Check if contract is expired based on end date
    if (endDate && new Date(endDate) < new Date()) {
      return (
        <Badge className="bg-red-100 text-red-800">
          Expired
        </Badge>
      );
    }

    const statusConfig = {
      Active: { className: "bg-green-100 text-green-800" },
      Expired: { className: "bg-red-100 text-red-800" },
      Terminated: { className: "bg-gray-100 text-gray-800" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Active;

    return (
      <Badge className={config.className}>
        {status}
      </Badge>
    );
  };

  const getTypeColor = (type: string) => {
    const typeColors = {
      "Permanent": "bg-blue-100 text-blue-800",
      "Fixed-term": "bg-purple-100 text-purple-800",
      "Project-based": "bg-orange-100 text-orange-800",
      "Probationary": "bg-yellow-100 text-yellow-800",
    };
    
    return typeColors[type as keyof typeof typeColors] || "bg-gray-100 text-gray-800";
  };

  const isExpiringSoon = (endDate: string) => {
    if (!endDate) return false;
    const today = new Date();
    const contractEnd = new Date(endDate);
    const daysUntilExpiry = Math.ceil((contractEnd.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
  };

  const onSubmit = (data: ContractFormData) => {
    createContractMutation.mutate(data);
  };

  const handleTerminateContract = (contractId: string) => {
    if (confirm("Are you sure you want to terminate this contract?")) {
      updateContractMutation.mutate({ id: contractId, status: "Terminated" });
    }
  };

  const filteredContracts = contracts.filter((contract: any) => {
    const employee = getEmployeeById(contract.employeeId);
    const searchText = `${contract.title} ${contract.contractType} ${employee?.firstName} ${employee?.lastName} ${employee?.employeeId}`.toLowerCase();
    const matchesSearch = searchText.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || contract.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const totalContracts = contracts.length;
  const activeContracts = contracts.filter((contract: any) => contract.status === "Active").length;
  const expiringContracts = contracts.filter((contract: any) => 
    contract.endDate && isExpiringSoon(contract.endDate)
  ).length;
  const expiredContracts = contracts.filter((contract: any) => 
    contract.endDate && new Date(contract.endDate) < new Date()
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="space-y-6">
            {/* Contract Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Contracts</p>
                      <p className="text-3xl font-bold text-gray-900">{totalContracts}</p>
                    </div>
                    <FileSignature className="w-12 h-12 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Active</p>
                      <p className="text-3xl font-bold text-green-600">{activeContracts}</p>
                    </div>
                    <Calendar className="w-12 h-12 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
                      <p className="text-3xl font-bold text-yellow-600">{expiringContracts}</p>
                    </div>
                    <AlertTriangle className="w-12 h-12 text-yellow-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Expired</p>
                      <p className="text-3xl font-bold text-red-600">{expiredContracts}</p>
                    </div>
                    <Download className="w-12 h-12 text-red-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Contract Management */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    Contract Management
                  </CardTitle>
                  <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-blue-600 text-white hover:bg-blue-700">
                        <Plus className="w-4 h-4 mr-2" />
                        New Contract
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Create New Contract</DialogTitle>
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
                              name="title"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Contract Title</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Employment Contract" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="contractType"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Contract Type</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="Permanent">Permanent</SelectItem>
                                      <SelectItem value="Fixed-term">Fixed-term</SelectItem>
                                      <SelectItem value="Project-based">Project-based</SelectItem>
                                      <SelectItem value="Probationary">Probationary</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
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
                              name="endDate"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>End Date (Optional)</FormLabel>
                                  <FormControl>
                                    <Input type="date" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <FormField
                            control={form.control}
                            name="terms"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Contract Terms</FormLabel>
                                <FormControl>
                                  <Textarea 
                                    placeholder="Key terms and conditions..." 
                                    className="min-h-24"
                                    {...field} 
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="filePath"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Document Path (Optional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="/contracts/employee-001.pdf" {...field} />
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
                              disabled={createContractMutation.isPending}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              {createContractMutation.isPending ? "Creating..." : "Create Contract"}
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
                      placeholder="Search contracts..."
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
                      <SelectItem value="Expired">Expired</SelectItem>
                      <SelectItem value="Terminated">Terminated</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Contract</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8">
                            Loading contracts...
                          </TableCell>
                        </TableRow>
                      ) : filteredContracts.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                            {searchTerm || statusFilter !== "all" 
                              ? "No contracts found matching your filters." 
                              : "No contracts found. Create a new contract to get started."
                            }
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredContracts.map((contract: any) => {
                          const employee = getEmployeeById(contract.employeeId);
                          const expiringSoon = isExpiringSoon(contract.endDate);
                          
                          return (
                            <TableRow key={contract.id} className={expiringSoon ? "bg-yellow-50" : ""}>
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
                                      {employee?.employeeId} • {employee?.department}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-medium text-gray-900">{contract.title}</div>
                                {contract.terms && (
                                  <div className="text-sm text-gray-500 truncate max-w-xs">
                                    {contract.terms}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge className={getTypeColor(contract.contractType)}>
                                  {contract.contractType}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div>{new Date(contract.startDate).toLocaleDateString()}</div>
                                  {contract.endDate && (
                                    <div className="text-gray-500">
                                      to {new Date(contract.endDate).toLocaleDateString()}
                                    </div>
                                  )}
                                  {expiringSoon && (
                                    <div className="text-yellow-600 font-medium">
                                      Expires soon!
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {getStatusBadge(contract.status, contract.endDate)}
                              </TableCell>
                              <TableCell className="text-sm text-gray-500">
                                {new Date(contract.createdAt).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  {contract.status === "Active" && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleTerminateContract(contract.id)}
                                      disabled={updateContractMutation.isPending}
                                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                      Terminate
                                    </Button>
                                  )}
                                  {contract.filePath && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                    >
                                      <Download className="w-4 h-4" />
                                    </Button>
                                  )}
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
