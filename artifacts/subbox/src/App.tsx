import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { Loader2 } from "lucide-react";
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
import VendorDashboard from "@/pages/VendorDashboard";
import Subscriptions from "@/pages/Subscriptions";
import Boxes from "@/pages/Boxes";
import Quiz from "@/pages/Quiz";
import Recommendations from "@/pages/Recommendations";
import Billing from "@/pages/Billing";
import Reviews from "@/pages/Reviews";
import Gifts from "@/pages/Gifts";
import Vendor from "@/pages/Vendor";
import Analytics from "@/pages/Analytics";
import UnboxingGallery from "@/pages/UnboxingGallery";
import Products from "@/pages/Products";
import VendorSubscribers from "@/pages/VendorSubscribers";
import Profile from "@/pages/Profile";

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
  if (user?.role === "vendor") return <Redirect to="/vendor-dashboard" />;
  if (user?.role === "admin") return <Redirect to="/vendor" />;
  return <Component />;
}

function ProtectedRoute({ component: Component, roles }: { component: React.ComponentType, roles?: string[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-primary" /></div>;
  if (!user) return <Redirect to="/login" />;
  if (roles && !roles.includes(user.role)) return <Redirect to="/" />;
  return <Component />;
}

function AdminRoute({ component }: { component: React.ComponentType }) {
  return <ProtectedRoute component={component} roles={["admin"]} />;
}

function VendorRoute({ component }: { component: React.ComponentType }) {
  return <ProtectedRoute component={component} roles={["vendor"]} />;
}

function Router() {
  const { user, loading } = useAuth();

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/login">
        {loading ? <LoadingScreen /> : user ? (
          user.role === "admin" ? <Redirect to="/vendor" /> :
          user.role === "vendor" ? <Redirect to="/vendor-dashboard" /> :
          <Redirect to="/" />
        ) : <Login />}
      </Route>
      <Route path="/register">
        {loading ? <LoadingScreen /> : user ? (
          user.role === "admin" ? <Redirect to="/vendor" /> :
          user.role === "vendor" ? <Redirect to="/vendor-dashboard" /> :
          <Redirect to="/" />
        ) : <Register />}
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
      <Route path="/gallery">
        <ProtectedLayout><CustomerRoute component={UnboxingGallery} /></ProtectedLayout>
      </Route>

      {/* Shared/Vendor routes */}
      {/* Admin routes */}
      <Route path="/vendor-approvals">
        <ProtectedLayout><AdminRoute component={() => <Vendor defaultStatus="pending" />} /></ProtectedLayout>
      </Route>
      <Route path="/vendor">
        <ProtectedLayout><AdminRoute component={Vendor} /></ProtectedLayout>
      </Route>

      {/* True Vendor routes */}
      <Route path="/vendor-dashboard">
        <ProtectedLayout><VendorRoute component={VendorDashboard} /></ProtectedLayout>
      </Route>
      <Route path="/vendor-products">
        <ProtectedLayout><VendorRoute component={Products} /></ProtectedLayout>
      </Route>
      <Route path="/vendor-subscribers">
        <ProtectedLayout><ProtectedRoute component={VendorSubscribers} roles={["admin", "vendor"]} /></ProtectedLayout>
      </Route>
      <Route path="/analytics">
        <ProtectedLayout><Analytics /></ProtectedLayout>
      </Route>
      <Route path="/profile">
        <ProtectedLayout><Profile /></ProtectedLayout>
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
