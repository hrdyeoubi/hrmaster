import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import MemoForm from "@/components/forms/memo-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Megaphone, AlertCircle, Bell, MessageSquare } from "lucide-react";

export default function Memos() {
  const [searchTerm, setSearchTerm] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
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

  const { data: memos = [], isLoading } = useQuery({
    queryKey: ["/api/memos"],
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
        description: "Failed to load memos",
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

  const updateMemoMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await apiRequest("PUT", `/api/memos/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/memos"] });
      toast({
        title: "Success",
        description: "Memo updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update memo",
        variant: "destructive",
      });
    },
  });

  const getEmployeeById = (id: string) => {
    return employees.find((emp: any) => emp.id === id);
  };

  const getUrgencyBadge = (urgency: string) => {
    const urgencyConfig = {
      Low: { className: "bg-gray-100 text-gray-800" },
      Medium: { className: "bg-blue-100 text-blue-800" },
      High: { className: "bg-orange-100 text-orange-800" },
      Critical: { className: "bg-red-100 text-red-800" },
    };

    const config = urgencyConfig[urgency as keyof typeof urgencyConfig] || urgencyConfig.Medium;

    return (
      <Badge className={config.className}>
        {urgency}
      </Badge>
    );
  };

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case "Critical":
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      case "High":
        return <Bell className="w-5 h-5 text-orange-600" />;
      case "Medium":
        return <MessageSquare className="w-5 h-5 text-blue-600" />;
      default:
        return <Megaphone className="w-5 h-5 text-gray-600" />;
    }
  };

  const getBorderColor = (urgency: string) => {
    switch (urgency) {
      case "Critical":
        return "border-l-red-500 bg-red-50";
      case "High":
        return "border-l-orange-500 bg-orange-50";
      case "Medium":
        return "border-l-blue-500 bg-blue-50";
      default:
        return "border-l-gray-500 bg-gray-50";
    }
  };

  const handleDeactivateMemo = (memoId: string) => {
    if (confirm("Are you sure you want to deactivate this memo?")) {
      updateMemoMutation.mutate({ id: memoId, isActive: false });
    }
  };

  const filteredMemos = memos.filter((memo: any) => {
    const author = getEmployeeById(memo.authorId);
    const searchText = `${memo.title} ${memo.content} ${author?.firstName} ${author?.lastName}`.toLowerCase();
    const matchesSearch = searchText.includes(searchTerm.toLowerCase());
    const matchesUrgency = urgencyFilter === "all" || memo.urgency === urgencyFilter;
    
    return matchesSearch && matchesUrgency;
  });

  const totalMemos = memos.length;
  const activeMemos = memos.filter((memo: any) => memo.isActive).length;
  const highPriorityMemos = memos.filter((memo: any) => 
    memo.isActive && (memo.urgency === "High" || memo.urgency === "Critical")
  ).length;
  const recentMemos = memos.filter((memo: any) => {
    const publishDate = new Date(memo.publishDate);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return publishDate >= weekAgo;
  }).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="space-y-6">
            {/* Memo Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Memos</p>
                      <p className="text-3xl font-bold text-gray-900">{totalMemos}</p>
                    </div>
                    <Megaphone className="w-12 h-12 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Active</p>
                      <p className="text-3xl font-bold text-green-600">{activeMemos}</p>
                    </div>
                    <Bell className="w-12 h-12 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">High Priority</p>
                      <p className="text-3xl font-bold text-orange-600">{highPriorityMemos}</p>
                    </div>
                    <AlertCircle className="w-12 h-12 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Recent</p>
                      <p className="text-3xl font-bold text-purple-600">{recentMemos}</p>
                    </div>
                    <MessageSquare className="w-12 h-12 text-purple-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Memos Management */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    Memos & Advisories
                  </CardTitle>
                  <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-blue-600 text-white hover:bg-blue-700">
                        <Plus className="w-4 h-4 mr-2" />
                        New Memo
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Create New Memo</DialogTitle>
                      </DialogHeader>
                      <MemoForm onClose={() => setIsFormOpen(false)} />
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search memos..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priority</SelectItem>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4">
                  {isLoading ? (
                    <div className="text-center py-8">
                      Loading memos...
                    </div>
                  ) : filteredMemos.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      {searchTerm || urgencyFilter !== "all" 
                        ? "No memos found matching your filters." 
                        : "No memos found. Create a new memo to get started."
                      }
                    </div>
                  ) : (
                    filteredMemos.map((memo: any) => {
                      const author = getEmployeeById(memo.authorId);
                      
                      return (
                        <div 
                          key={memo.id} 
                          className={`border-l-4 p-4 rounded-r-lg ${getBorderColor(memo.urgency)}`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3 flex-1">
                              <div className="mt-1">
                                {getUrgencyIcon(memo.urgency)}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center space-x-3 mb-2">
                                  <h4 className="font-semibold text-gray-900 text-lg">
                                    {memo.title}
                                  </h4>
                                  {getUrgencyBadge(memo.urgency)}
                                  {!memo.isActive && (
                                    <Badge variant="outline" className="bg-gray-100 text-gray-600">
                                      Inactive
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-gray-700 mb-3 leading-relaxed">
                                  {memo.content}
                                </p>
                                <div className="flex items-center space-x-4 text-sm text-gray-600">
                                  <span className="font-medium">
                                    {author?.firstName} {author?.lastName} ({author?.department})
                                  </span>
                                  <span>
                                    {new Date(memo.publishDate).toLocaleDateString()}
                                  </span>
                                  {memo.expiryDate && (
                                    <span>
                                      Expires: {new Date(memo.expiryDate).toLocaleDateString()}
                                    </span>
                                  )}
                                </div>
                                {memo.attachments && memo.attachments.length > 0 && (
                                  <div className="mt-2">
                                    <span className="text-sm text-gray-600">
                                      📎 {memo.attachments.length} attachment(s)
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {memo.isActive && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeactivateMemo(memo.id)}
                                  disabled={updateMemoMutation.isPending}
                                  className="text-gray-600 hover:text-gray-700 hover:bg-gray-100"
                                >
                                  Deactivate
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-100"
                              >
                                View
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
