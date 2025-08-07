import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import StatsCards from "@/components/dashboard/stats-cards";
import TimeLogTable from "@/components/dashboard/time-log-table";
import RecentRequests from "@/components/dashboard/recent-requests";
import PayrollOverview from "@/components/dashboard/payroll-overview";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("time-log");
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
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
        description: "Failed to load dashboard statistics",
        variant: "destructive",
      });
    },
  });

  const { data: timeLogs, isLoading: timeLogsLoading } = useQuery({
    queryKey: ["/api/time-logs"],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const response = await fetch(`/api/time-logs?date=${today}`, {
        credentials: "include",
      });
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
    },
  });

  const { data: recentRequests, isLoading: requestsLoading } = useQuery({
    queryKey: ["/api/requests"],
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

  const { data: employees } = useQuery({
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard Overview</h2>
            <StatsCards stats={stats} isLoading={statsLoading} />
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="border-b border-gray-200">
                <TabsList className="grid w-full grid-cols-4 bg-transparent h-auto p-0">
                  <TabsTrigger 
                    value="time-log"
                    className="py-4 px-6 data-[state=active]:border-b-2 data-[state=active]:border-blue-500 data-[state=active]:bg-transparent rounded-none"
                  >
                    Time Log (DTR)
                  </TabsTrigger>
                  <TabsTrigger 
                    value="requests"
                    className="py-4 px-6 data-[state=active]:border-b-2 data-[state=active]:border-blue-500 data-[state=active]:bg-transparent rounded-none"
                  >
                    Request Forms
                  </TabsTrigger>
                  <TabsTrigger 
                    value="payroll"
                    className="py-4 px-6 data-[state=active]:border-b-2 data-[state=active]:border-blue-500 data-[state=active]:bg-transparent rounded-none"
                  >
                    Payroll System
                  </TabsTrigger>
                  <TabsTrigger 
                    value="employees"
                    className="py-4 px-6 data-[state=active]:border-b-2 data-[state=active]:border-blue-500 data-[state=active]:bg-transparent rounded-none"
                  >
                    Employee Records
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="time-log" className="p-6">
                <TimeLogTable 
                  timeLogs={timeLogs || []} 
                  employees={employees || []}
                  isLoading={timeLogsLoading} 
                />
              </TabsContent>

              <TabsContent value="requests" className="p-6">
                <RecentRequests 
                  requests={recentRequests || []} 
                  employees={employees || []}
                  isLoading={requestsLoading} 
                />
              </TabsContent>

              <TabsContent value="payroll" className="p-6">
                <PayrollOverview />
              </TabsContent>

              <TabsContent value="employees" className="p-6">
                <div className="text-center py-8">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Employee Management</h3>
                  <p className="text-gray-600">View and manage employee records, contracts, and performance evaluations.</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RecentRequests 
              requests={recentRequests?.slice(0, 3) || []} 
              employees={employees || []}
              isLoading={requestsLoading}
              compact 
            />
            <PayrollOverview compact />
          </div>
        </main>
      </div>
    </div>
  );
}
