import { useGetAnalyticsDashboard, getGetAnalyticsDashboardQueryKey, useListSubscriptions, getListSubscriptionsQueryKey, useGetTrendingProducts, getGetTrendingProductsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, TrendingUp, Star, Users, CreditCard, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

function StatCard({ label, value, icon: Icon, trend }: { label: string; value: string | number; icon: React.ElementType; trend?: string }) {
  return (
    <Card className="stagger-child">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium">{label}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Icon size={18} className="text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const analytics = useGetAnalyticsDashboard({ query: { queryKey: getGetAnalyticsDashboardQueryKey() } });
  const subscriptions = useListSubscriptions(
    { customerId, status: "active" },
    { query: { enabled: customerId > 0, queryKey: getListSubscriptionsQueryKey({ customerId, status: "active" }) } }
  );
  const trending = useGetTrendingProducts({ limit: 4 }, { query: { queryKey: getGetTrendingProductsQueryKey({ limit: 4 }) } });

  const upcomingBox = subscriptions.data?.subscriptions.find(s => s.nextShipDate);

  return (
    <div className="page-enter space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-serif font-bold">Welcome back, {user?.firstName ?? "there"}</h1>
        <p className="text-muted-foreground mt-1">Here's what's happening with your PersonaBox subscriptions.</p>
      </div>

      {/* Upcoming Box Banner */}
      {upcomingBox && (
        <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5 stagger-child">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/15 flex items-center justify-center">
                <Package size={22} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-muted-foreground">Next Delivery</p>
                <p className="text-lg font-semibold capitalize">{upcomingBox.boxType} Box</p>
                <p className="text-sm text-primary font-medium mt-0.5">
                  Ships {upcomingBox.nextShipDate ? new Date(upcomingBox.nextShipDate).toLocaleDateString("en-US", { month: "long", day: "numeric" }) : "Soon"}
                </p>
              </div>
              <Badge variant="secondary" className="capitalize">{upcomingBox.billingCycle}</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Platform Stats */}
      {analytics.isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : analytics.data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Active Subscriptions" value={analytics.data.activeSubscriptions} icon={Package} />
          <StatCard label="Monthly Revenue" value={`₹${analytics.data.monthlyRevenue.toFixed(0)}`} icon={CreditCard} />
          <StatCard label="Avg Box Rating" value={analytics.data.avgBoxRating > 0 ? analytics.data.avgBoxRating.toFixed(1) : "New"} icon={Star} />
          <StatCard label="Total Customers" value={analytics.data.totalCustomers} icon={Users} />
        </div>
      ) : null}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* My Active Subscriptions */}
        <Card className="stagger-child">
          <CardHeader>
            <CardTitle className="text-lg font-serif">My Subscriptions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {subscriptions.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : subscriptions.data?.subscriptions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package size={36} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No active subscriptions</p>
              </div>
            ) : (
              subscriptions.data?.subscriptions.map(sub => (
                <div key={sub.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium capitalize text-sm">{sub.boxType} Box</p>
                    <p className="text-xs text-muted-foreground">{sub.planName} — ₹{sub.price}/mo</p>
                  </div>
                  <Badge variant={sub.status === "active" ? "default" : "secondary"} className="text-xs capitalize">
                    {sub.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Trending Products */}
        <Card className="stagger-child">
          <CardHeader>
            <CardTitle className="text-lg font-serif flex items-center gap-2">
              <TrendingUp size={18} className="text-accent" />
              Trending Now
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {trending.isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : (
              trending.data?.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-accent/15 flex items-center justify-center flex-shrink-0">
                    <Package size={14} className="text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{p.boxType}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Star size={11} className="fill-amber-400 text-amber-400" />
                    <span>{p.avgRating > 0 ? p.avgRating.toFixed(1) : "New"}</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pending Vendor Alert */}
      {analytics.data && analytics.data.pendingVendors > 0 && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 stagger-child">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <AlertCircle size={16} className="text-amber-600" />
              <p className="text-sm text-amber-800 dark:text-amber-200">
                {analytics.data.pendingVendors} vendor application{analytics.data.pendingVendors > 1 ? "s" : ""} awaiting review in the Vendor Portal.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
