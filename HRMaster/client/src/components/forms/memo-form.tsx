import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertMemoSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { isUnauthorizedError } from "@/lib/authUtils";
import { z } from "zod";

const memoFormSchema = insertMemoSchema;

type MemoFormData = z.infer<typeof memoFormSchema>;

interface MemoFormProps {
  onClose: () => void;
}

export default function MemoForm({ onClose }: MemoFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<MemoFormData>({
    resolver: zodResolver(memoFormSchema),
    defaultValues: {
      title: "",
      content: "",
      authorId: "",
      urgency: "Medium",
      publishDate: new Date().toISOString(),
      expiryDate: "",
      attachments: [],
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

  const createMemoMutation = useMutation({
    mutationFn: async (data: MemoFormData) => {
      const payload = {
        ...data,
        publishDate: data.publishDate || new Date().toISOString(),
        expiryDate: data.expiryDate || null,
      };
      await apiRequest("POST", "/api/memos", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/memos"] });
      toast({
        title: "Success",
        description: "Memo published successfully",
      });
      onClose();
    },
    onError: (error) => {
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
        description: "Failed to publish memo",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: MemoFormData) => {
    createMemoMutation.mutate(data);
  };

  const selectedUrgency = form.watch("urgency");

  const getUrgencyDescription = (urgency: string) => {
    switch (urgency) {
      case "Critical":
        return "Requires immediate attention from all employees";
      case "High":
        return "Important information that affects daily operations";
      case "Medium":
        return "General announcements and updates";
      case "Low":
        return "Informational content and non-urgent updates";
      default:
        return "";
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "Critical":
        return "border-red-200 bg-red-50";
      case "High":
        return "border-orange-200 bg-orange-50";
      case "Medium":
        return "border-blue-200 bg-blue-50";
      case "Low":
        return "border-gray-200 bg-gray-50";
      default:
        return "border-gray-200 bg-gray-50";
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Memo Title</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Holiday Schedule for December 2024"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Content</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Please be advised of the following important information..."
                  className="min-h-32"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="authorId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Author</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select author" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {employees.map((employee: any) => (
                      <SelectItem key={employee.id} value={employee.id}>
                        {employee.firstName} {employee.lastName} ({employee.department})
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
            name="urgency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Priority Level</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Low">Low Priority</SelectItem>
                    <SelectItem value="Medium">Medium Priority</SelectItem>
                    <SelectItem value="High">High Priority</SelectItem>
                    <SelectItem value="Critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {selectedUrgency && (
          <div className={`border rounded-lg p-4 ${getUrgencyColor(selectedUrgency)}`}>
            <h4 className="font-medium text-gray-900 mb-1">
              {selectedUrgency} Priority Memo
            </h4>
            <p className="text-sm text-gray-700">
              {getUrgencyDescription(selectedUrgency)}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="publishDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Publish Date</FormLabel>
                <FormControl>
                  <Input 
                    type="datetime-local" 
                    {...field}
                    value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ""}
                    onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value).toISOString() : "")}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="expiryDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Expiry Date (Optional)</FormLabel>
                <FormControl>
                  <Input 
                    type="datetime-local" 
                    {...field}
                    value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ""}
                    onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value).toISOString() : "")}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="border-t pt-4">
          <h4 className="font-medium text-gray-900 mb-2">Publishing Guidelines</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Ensure the content is clear, professional, and appropriate for all employees</li>
            <li>• Critical and High priority memos will be prominently displayed</li>
            <li>• Memos without expiry dates will remain active until manually deactivated</li>
            <li>• All employees will be notified of new memos based on priority level</li>
          </ul>
        </div>

        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={createMemoMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {createMemoMutation.isPending ? "Publishing..." : "Publish Memo"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
