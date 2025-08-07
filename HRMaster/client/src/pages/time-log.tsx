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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw, Fingerprint, Calendar, Download } from "lucide-react";

export default function TimeLog() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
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

  const { data: timeLogs = [], isLoading: timeLogsLoading } = useQuery({
    queryKey: ["/api/time-logs", selectedDate, selectedEmployee],
    queryFn: async () => {
      let url = "/api/time-logs";
      const params = new URLSearchParams();
      
      if (selectedDate) {
        params.append("date", selectedDate);
      }
      if (selectedEmployee !== "all") {
        params.append("employeeId", selectedEmployee);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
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
        description: "Failed to load time logs",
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

  const syncBiometricMutation = useMutation({
    mutationFn: async () => {
      // Simulate biometric sync - in real implementation, this would sync with biometric device
      await new Promise(resolve => setTimeout(resolve, 2000));
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-logs"] });
      toast({
        title: "Success",
        description: "Biometric data synchronized successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to sync biometric data",
        variant: "destructive",
      });
    },
  });

  const getEmployeeById = (id: string) => {
    return employees.find((emp: any) => emp.id === id);
  };

  const formatTime = (timeString: string | null) => {
    if (!timeString) return "--";
    return new Date(timeString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      Present: { className: "bg-green-100 text-green-800" },
      Late: { className: "bg-yellow-100 text-yellow-800" },
      Absent: { className: "bg-red-100 text-red-800" },
      "On Leave": { className: "bg-blue-100 text-blue-800" },
      Holiday: { className: "bg-purple-100 text-purple-800" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Present;

    return (
      <Badge className={config.className}>
        {status}
      </Badge>
    );
  };

  const handleSyncBiometric = () => {
    syncBiometricMutation.mutate();
  };

  const calculateTotalHours = (timeIn: string | null, timeOut: string | null, breakOut: string | null, breakIn: string | null) => {
    if (!timeIn || !timeOut) return "--";
    
    const timeInDate = new Date(timeIn);
    const timeOutDate = new Date(timeOut);
    let totalMinutes = (timeOutDate.getTime() - timeInDate.getTime()) / (1000 * 60);
    
    if (breakOut && breakIn) {
      const breakOutDate = new Date(breakOut);
      const breakInDate = new Date(breakIn);
      const breakMinutes = (breakInDate.getTime() - breakOutDate.getTime()) / (1000 * 60);
      totalMinutes -= breakMinutes;
    }
    
    return (totalMinutes / 60).toFixed(2);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-bold text-gray-900">
                  Time Log (DTR)
                </CardTitle>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Fingerprint className="w-5 h-5 text-blue-600" />
                    <span className="text-sm text-gray-600">Biometric Data Sync: Active</span>
                  </div>
                  <Button 
                    onClick={handleSyncBiometric}
                    disabled={syncBiometricMutation.isPending}
                    className="bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${syncBiometricMutation.isPending ? 'animate-spin' : ''}`} />
                    {syncBiometricMutation.isPending ? 'Syncing...' : 'Sync Now'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4 mb-6">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-auto"
                  />
                </div>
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
                <Button variant="outline" className="ml-auto">
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Time In</TableHead>
                      <TableHead>Break Out</TableHead>
                      <TableHead>Break In</TableHead>
                      <TableHead>Time Out</TableHead>
                      <TableHead>Total Hours</TableHead>
                      <TableHead>OT Hours</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timeLogsLoading ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8">
                          Loading time logs...
                        </TableCell>
                      </TableRow>
                    ) : timeLogs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                          {selectedDate === new Date().toISOString().split('T')[0] 
                            ? "No time logs found for today. Biometric data will appear here once synchronized."
                            : "No time logs found for the selected date."
                          }
                        </TableCell>
                      </TableRow>
                    ) : (
                      timeLogs.map((log: any) => {
                        const employee = getEmployeeById(log.employeeId);
                        const totalHours = log.totalHours || calculateTotalHours(log.timeIn, log.timeOut, log.breakOut, log.breakIn);
                        
                        return (
                          <TableRow key={log.id}>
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
                            <TableCell className="text-sm text-gray-900">
                              {formatTime(log.timeIn)}
                            </TableCell>
                            <TableCell className="text-sm text-gray-900">
                              {formatTime(log.breakOut)}
                            </TableCell>
                            <TableCell className="text-sm text-gray-900">
                              {formatTime(log.breakIn)}
                            </TableCell>
                            <TableCell className="text-sm text-gray-900">
                              {formatTime(log.timeOut)}
                            </TableCell>
                            <TableCell className="text-sm text-gray-900 font-medium">
                              {totalHours}
                            </TableCell>
                            <TableCell className="text-sm text-gray-900">
                              {log.overtimeHours || "0.00"}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(log.status)}
                            </TableCell>
                            <TableCell className="text-sm text-gray-500">
                              {log.notes || "--"}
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
        </main>
      </div>
    </div>
  );
}
