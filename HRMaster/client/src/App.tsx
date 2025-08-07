import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Employees from "@/pages/employees";
import TimeLog from "@/pages/time-log";
import Requests from "@/pages/requests";
import Payroll from "@/pages/payroll";
import Loans from "@/pages/loans";
import Performance from "@/pages/performance";
import Contracts from "@/pages/contracts";
import Memos from "@/pages/memos";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/employees" component={Employees} />
          <Route path="/time-log" component={TimeLog} />
          <Route path="/requests" component={Requests} />
          <Route path="/payroll" component={Payroll} />
          <Route path="/loans" component={Loans} />
          <Route path="/performance" component={Performance} />
          <Route path="/contracts" component={Contracts} />
          <Route path="/memos" component={Memos} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
