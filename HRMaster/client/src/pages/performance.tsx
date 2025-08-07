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
import { insertEvaluationSchema } from "@shared/schema";
import { Plus, Search, Star, TrendingUp, Award, AlertCircle } from "lucide-react";
import { z } from "zod";

const evaluationFormSchema = insertEvaluationSchema.extend({
  overallScore: z.string().optional(),
});

type EvaluationFormData = z.infer<typeof evaluationFormSchema>;

export default function Performance() {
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

  const form = useForm<EvaluationFormData>({
    resolver: zodResolver(evaluationFormSchema),
    defaultValues: {
      employeeId: "",
      evaluatorId: "",
      period: "",
      overallScore: "",
      goals: "",
      achievements: "",
      areasForImprovement: "",
      comments: "",
      dueDate: "",
    },
  });

  const { data: evaluations = [], isLoading } = useQuery({
    queryKey: ["/api/evaluations"],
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
        description: "Failed to load evaluations",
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

  const createEvaluationMutation = useMutation({
    mutationFn: async (data: EvaluationFormData) => {
      const payload = {
        ...data,
        overallScore: data.overallScore ? parseFloat(data.overallScore) : null,
      };
      await apiRequest("POST", "/api/evaluations", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/evaluations"] });
      toast({
        title: "Success",
        description: "Evaluation created successfully",
      });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create evaluation",
        variant: "destructive",
      });
    },
  });

  const updateEvaluationMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PUT", `/api/evaluations/${id}`, { 
        status,
        completedAt: status === "Completed" ? new Date().toISOString() : null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/evaluations"] });
      toast({
        title: "Success",
        description: "Evaluation status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update evaluation status",
        variant: "destructive",
      });
    },
  });

  const getEmployeeById = (id: string) => {
    return employees.find((emp: any) => emp.id === id);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      Pending: { className: "bg-yellow-100 text-yellow-800" },
      Completed: { className: "bg-green-100 text-green-800" },
      Overdue: { className: "bg-red-100 text-red-800" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Pending;

    return (
      <Badge className={config.className}>
        {status}
      </Badge>
    );
  };

  const getScoreBadge = (score: string | number | null) => {
    if (!score) return <span className="text-gray-500">--</span>;
    
    const numScore = typeof score === 'string' ? parseFloat(score) : score;
    let className = "bg-gray-100 text-gray-800";
    
    if (numScore >= 4.5) className = "bg-green-100 text-green-800";
    else if (numScore >= 3.5) className = "bg-blue-100 text-blue-800";
    else if (numScore >= 2.5) className = "bg-yellow-100 text-yellow-800";
    else className = "bg-red-100 text-red-800";

    return (
      <Badge className={className}>
        {numScore.toFixed(1)}/5.0
      </Badge>
    );
  };

  const onSubmit = (data: EvaluationFormData) => {
    createEvaluationMutation.mutate(data);
  };

  const handleCompleteEvaluation = (evaluationId: string) => {
    if (confirm("Mark this evaluation as completed?")) {
      updateEvaluationMutation.mutate({ id: evaluationId, status: "Completed" });
    }
  };

  const filteredEvaluations = evaluations.filter((evaluation: any) => {
    const employee = getEmployeeById(evaluation.employeeId);
    const evaluator = getEmployeeById(evaluation.evaluatorId);
    const searchText = `${employee?.firstName} ${employee?.lastName} ${employee?.employeeId} ${evaluation.period}`.toLowerCase();
    const matchesSearch = searchText.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || evaluation.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const totalEvaluations = evaluations.length;
  const completedEvaluations = evaluations.filter((item: any) => item.status === "Completed").length;
  const pendingEvaluations = evaluations.filter((item: any) => item.status === "Pending").length;
  const overdueEvaluations = evaluations.filter((item: any) => item.status === "Overdue").length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="space-y-6">
            {/* Performance Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Evaluations</p>
                      <p className="text-3xl font-bold text-gray-900">{totalEvaluations}</p>
                    </div>
                    <Star className="w-12 h-12 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Completed</p>
                      <p className="text-3xl font-bold text-green-600">{completedEvaluations}</p>
                    </div>
                    <Award className="w-12 h-12 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Pending</p>
                      <p className="text-3xl font-bold text-yellow-600">{pendingEvaluations}</p>
                    </div>
                    <TrendingUp className="w-12 h-12 text-yellow-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Overdue</p>
                      <p className="text-3xl font-bold text-red-600">{overdueEvaluations}</p>
                    </div>
                    <AlertCircle className="w-12 h-12 text-red-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Performance Evaluations */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    Performance Evaluations
                  </CardTitle>
                  <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-blue-600 text-white hover:bg-blue-700">
                        <Plus className="w-4 h-4 mr-2" />
                        New Evaluation
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Create Performance Evaluation</DialogTitle>
                      </DialogHeader>
                      <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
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

                            <FormField
                              control={form.control}
                              name="evaluatorId"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Evaluator</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select evaluator" />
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
                          </div>

                          <div className="grid grid-cols-3 gap-4">
                            <FormField
                              control={form.control}
                              name="period"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Evaluation Period</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Q1 2024" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="overallScore"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Overall Score (1-5)</FormLabel>
                                  <FormControl>
                                    <Input type="number" step="0.1" min="1" max="5" placeholder="4.5" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="dueDate"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Due Date</FormLabel>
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
                            name="goals"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Goals & Objectives</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Employee goals and objectives for this period..." {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="achievements"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Key Achievements</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Key achievements and accomplishments..." {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="areasForImprovement"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Areas for Improvement</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Areas that need improvement..." {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="comments"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Additional Comments</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Additional comments and feedback..." {...field} />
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
                              disabled={createEvaluationMutation.isPending}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              {createEvaluationMutation.isPending ? "Creating..." : "Create Evaluation"}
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
                      placeholder="Search evaluations..."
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
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="Overdue">Overdue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Evaluator</TableHead>
                        <TableHead>Period</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8">
                            Loading evaluations...
                          </TableCell>
                        </TableRow>
                      ) : filteredEvaluations.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                            {searchTerm || statusFilter !== "all" 
                              ? "No evaluations found matching your filters." 
                              : "No evaluations found. Create a new evaluation to get started."
                            }
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredEvaluations.map((evaluation: any) => {
                          const employee = getEmployeeById(evaluation.employeeId);
                          const evaluator = getEmployeeById(evaluation.evaluatorId);
                          
                          return (
                            <TableRow key={evaluation.id}>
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
                                <div className="text-sm text-gray-900">
                                  {evaluator?.firstName} {evaluator?.lastName}
                                </div>
                              </TableCell>
                              <TableCell className="font-medium">
                                {evaluation.period}
                              </TableCell>
                              <TableCell>
                                {getScoreBadge(evaluation.overallScore)}
                              </TableCell>
                              <TableCell>
                                {getStatusBadge(evaluation.status)}
                              </TableCell>
                              <TableCell className="text-sm text-gray-500">
                                {evaluation.dueDate ? new Date(evaluation.dueDate).toLocaleDateString() : "--"}
                              </TableCell>
                              <TableCell>
                                {evaluation.status === "Pending" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleCompleteEvaluation(evaluation.id)}
                                    disabled={updateEvaluationMutation.isPending}
                                    className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  >
                                    Complete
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
