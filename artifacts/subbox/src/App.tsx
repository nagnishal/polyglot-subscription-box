import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "./components/layout/Layout";
import Dashboard from "@/pages/Dashboard";
import Subscriptions from "@/pages/Subscriptions";
import Boxes from "@/pages/Boxes";
import Quiz from "@/pages/Quiz";
import Recommendations from "@/pages/Recommendations";
import Billing from "@/pages/Billing";
import Reviews from "@/pages/Reviews";
import Gifts from "@/pages/Gifts";
import Vendor from "@/pages/Vendor";
import Analytics from "@/pages/Analytics";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/quiz" component={Quiz} />
        <Route path="/boxes" component={Boxes} />
        <Route path="/subscriptions" component={Subscriptions} />
        <Route path="/recommendations" component={Recommendations} />
        <Route path="/billing" component={Billing} />
        <Route path="/reviews" component={Reviews} />
        <Route path="/gifts" component={Gifts} />
        <Route path="/vendor" component={Vendor} />
        <Route path="/analytics" component={Analytics} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "") || ""}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
