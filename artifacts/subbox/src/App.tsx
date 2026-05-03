import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "./components/layout/Layout";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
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
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="space-y-3 w-64">
        <Skeleton className="h-8 w-40 mx-auto" />
        <Skeleton className="h-4 w-56 mx-auto" />
        <Skeleton className="h-4 w-48 mx-auto" />
      </div>
    </div>
  );
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [location] = useLocation();

  if (loading) return <LoadingScreen />;
  if (!user) return <Redirect to="/login" />;

  return <Layout>{children}</Layout>;
}

function CustomerRoute({ component: Component }: { component: React.ComponentType }) {
  const { user } = useAuth();
  if (user?.role === "vendor") return <Redirect to="/vendor" />;
  return <Component />;
}

function VendorRoute({ component: Component }: { component: React.ComponentType }) {
  const { user } = useAuth();
  if (user?.role === "customer") return <Redirect to="/" />;
  return <Component />;
}

function Router() {
  const { user, loading } = useAuth();

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/login">
        {loading ? <LoadingScreen /> : user ? <Redirect to={user.role === "vendor" ? "/vendor" : "/"} /> : <Login />}
      </Route>
      <Route path="/register">
        {loading ? <LoadingScreen /> : user ? <Redirect to={user.role === "vendor" ? "/vendor" : "/"} /> : <Register />}
      </Route>

      {/* Customer portal */}
      <Route path="/">
        <ProtectedLayout><CustomerRoute component={Dashboard} /></ProtectedLayout>
      </Route>
      <Route path="/boxes">
        <ProtectedLayout><CustomerRoute component={Boxes} /></ProtectedLayout>
      </Route>
      <Route path="/subscriptions">
        <ProtectedLayout><CustomerRoute component={Subscriptions} /></ProtectedLayout>
      </Route>
      <Route path="/quiz">
        <ProtectedLayout><CustomerRoute component={Quiz} /></ProtectedLayout>
      </Route>
      <Route path="/recommendations">
        <ProtectedLayout><CustomerRoute component={Recommendations} /></ProtectedLayout>
      </Route>
      <Route path="/reviews">
        <ProtectedLayout><CustomerRoute component={Reviews} /></ProtectedLayout>
      </Route>
      <Route path="/gifts">
        <ProtectedLayout><CustomerRoute component={Gifts} /></ProtectedLayout>
      </Route>
      <Route path="/billing">
        <ProtectedLayout><CustomerRoute component={Billing} /></ProtectedLayout>
      </Route>

      {/* Shared/Vendor routes */}
      <Route path="/vendor">
        <ProtectedLayout><Vendor /></ProtectedLayout>
      </Route>
      <Route path="/analytics">
        <ProtectedLayout><Analytics /></ProtectedLayout>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "") || ""}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
