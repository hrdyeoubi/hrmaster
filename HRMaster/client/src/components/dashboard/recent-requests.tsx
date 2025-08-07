import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Package, Plus, Eye, Check, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface RecentRequestsProps {
  requests: any[];
  employees: any[];
  isLoading: boolean;
  compact?: boolean;
}

export default function RecentRequests({ requests, employees, isLoading, compact }: RecentRequestsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateRequestMutation = useMutation({
    mutationFn: async ({ id, status, rejectionReason }: { id: string; status: string; rejectionReason?: string }) => {
      await apiRequest("PUT", `/api/requests/${id}`, { 
        status, 
        rejectionReason,
        approvedAt: status === "Approved" ? new Date().toISOString() : null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Request updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update request",
        variant: "destructive",
      });
    },
  });

  const getEmployeeById = (id: string) => {
    return employees.find(emp => emp.id === id);
  };

  const getRequestIcon = (type: string) => {
    switch (type) {
      case "Leave":
        return Calendar;
      case "Supplies":
        return Package;
      default:
        return Calendar;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      Pending: { variant: "secondary" as const, className: "bg-yellow-100 text-yellow-800" },
      Approved: { variant: "default" as const, className: "bg-green-100 text-green-800" },
      Rejected: { variant: "destructive" as const, className: "bg-red-100 text-red-800" },
      "In Review": { variant: "outline" as const, className: "bg-blue-100 text-blue-800" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Pending;

    return (
      <Badge variant={config.variant} className={config.className}>
        {status}
      </Badge>
    );
  };

  const handleApprove = (requestId: string) => {
    updateRequestMutation.mutate({ id: requestId, status: "Approved" });
  };

  const handleReject = (requestId: string) => {
    updateRequestMutation.mutate({ 
      id: requestId, 
      status: "Rejected",
      rejectionReason: "Request was rejected by the administrator."
    });
  };

  if (isLoading) {
    return (
      <Card className="border border-gray-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-10 w-32" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: compact ? 2 : 4 }).map((_, index) => (
              <Skeleton key={index} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-gray-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">
            {compact ? "Recent Requests" : "Request Forms"}
          </CardTitle>
          {!compact && (
            <Button className="bg-blue-600 text-white hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              New Request
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No requests found. Submit a new request to get started.
            </div>
          ) : (
            requests.slice(0, compact ? 3 : undefined).map((request) => {
              const employee = getEmployeeById(request.employeeId);
              const Icon = getRequestIcon(request.type);
              
              return (
                <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                        <Icon className="w-5 h-5 text-orange-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{request.title}</h4>
                        <p className="text-sm text-gray-500">
                          {employee?.firstName} {employee?.lastName} • {employee?.department}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {getStatusBadge(request.status)}
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(request.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  {!compact && request.status === "Pending" && (
                    <div className="mt-3 flex items-center space-x-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                        onClick={() => handleApprove(request.id)}
                        disabled={updateRequestMutation.isPending}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleReject(request.id)}
                        disabled={updateRequestMutation.isPending}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View Details
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
