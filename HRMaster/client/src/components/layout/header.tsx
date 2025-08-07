import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Bell, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function Header() {
  const { user } = useAuth();

  const { data: pendingRequests } = useQuery({
    queryKey: ["/api/requests"],
    select: (data) => data?.filter((req: any) => req.status === "Pending")?.length || 0,
  });

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-full mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Users className="text-white text-lg" />
              </div>
              <h1 className="text-xl font-semibold text-gray-900">HR Management System</h1>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Button variant="ghost" size="sm" className="relative p-2">
                <Bell className="w-5 h-5" />
                {pendingRequests > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {pendingRequests}
                  </span>
                )}
              </Button>
            </div>
            <div className="flex items-center space-x-3">
              {user?.profileImageUrl ? (
                <img 
                  src={user.profileImageUrl} 
                  alt="User profile" 
                  className="w-10 h-10 rounded-full object-cover" 
                />
              ) : (
                <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                  <Users className="w-5 h-5 text-gray-600" />
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {user?.firstName || user?.lastName 
                    ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
                    : user?.email || 'User'
                  }
                </p>
                <p className="text-xs text-gray-500">HR Manager</p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.location.href = "/api/logout"}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
