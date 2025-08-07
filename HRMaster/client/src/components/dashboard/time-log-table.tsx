import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, Fingerprint } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface TimeLogTableProps {
  timeLogs: any[];
  employees: any[];
  isLoading: boolean;
}

export default function TimeLogTable({ timeLogs, employees, isLoading }: TimeLogTableProps) {
  const getEmployeeById = (id: string) => {
    return employees.find(emp => emp.id === id);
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
      Present: { variant: "default" as const, className: "bg-green-100 text-green-800" },
      Late: { variant: "secondary" as const, className: "bg-yellow-100 text-yellow-800" },
      Absent: { variant: "destructive" as const, className: "bg-red-100 text-red-800" },
      "On Leave": { variant: "outline" as const, className: "bg-blue-100 text-blue-800" },
      Holiday: { variant: "outline" as const, className: "bg-purple-100 text-purple-800" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Present;

    return (
      <Badge variant={config.variant} className={config.className}>
        {status}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Today's Time Log</h3>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Fingerprint className="w-5 h-5 text-blue-600" />
            <span className="text-sm text-gray-600">Biometric Data Sync: Active</span>
          </div>
          <Button className="bg-blue-600 text-white hover:bg-blue-700">
            <RefreshCw className="w-4 h-4 mr-2" />
            Sync Now
          </Button>
        </div>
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
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {timeLogs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  No time logs found for today. Biometric data will appear here once synchronized.
                </TableCell>
              </TableRow>
            ) : (
              timeLogs.map((log) => {
                const employee = getEmployeeById(log.employeeId);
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
                    <TableCell className="text-sm text-gray-900">
                      {log.totalHours || "--"}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(log.status)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
