import {
  useGetAnalyticsDashboard, getGetAnalyticsDashboardQueryKey,
  useGetInventoryForecast, getGetInventoryForecastQueryKey,
  useGetChurnAnalytics, getGetChurnAnalyticsQueryKey,
  useGetBoxRatings, getGetBoxRatingsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { TrendingDown, TrendingUp, AlertTriangle, Users, CreditCard, Package, Star } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";

function apiFetch(path: string) {
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
  return fetch(`${BASE}/api${path}`, { credentials: "include" }).then((res) => {
    if (!res.ok) throw new Error("Failed to fetch");
    return res.json();
  });
}

const COLORS = ["hsl(270,55%,50%)", "hsl(36,85%,60%)", "hsl(180,50%,45%)", "hsl(330,60%,55%)", "hsl(120,40%,45%)"];

function MetricCard({ label, value, icon: Icon, sub, trend }: {
  label: string; value: string | number; icon: React.ElementType; sub?: string; trend?: "up" | "down" | "neutral";
}) {
  return (
    <Card className="stagger-child">
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center justify-between mb-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Icon size={16} className="text-primary" />
          </div>
          {trend && (
            trend === "up" ? <TrendingUp size={14} className="text-green-500" /> :
              trend === "down" ? <TrendingDown size={14} className="text-red-500" /> : null
          )}
        </div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function Analytics() {
  const { user } = useAuth();
  const isVendor = user?.role === "vendor";

  const dashboard = useGetAnalyticsDashboard({ query: { queryKey: getGetAnalyticsDashboardQueryKey(), enabled: !isVendor } });
  const forecast = useGetInventoryForecast({}, { query: { queryKey: getGetInventoryForecastQueryKey({}), enabled: !isVendor } });
  const churn = useGetChurnAnalytics({ query: { queryKey: getGetChurnAnalyticsQueryKey(), enabled: !isVendor } });
  const boxRatings = useGetBoxRatings({ query: { queryKey: getGetBoxRatingsQueryKey(), enabled: !isVendor } });

  const { data: vendorData, isLoading: isLoadingVendor } = useQuery({
    queryKey: ["/analytics/vendor", user?.vendorId],
    queryFn: () => apiFetch(`/analytics/vendor/${user?.vendorId}`),
    enabled: isVendor && !!user?.vendorId,
  });

  if (isVendor) {
    return (
      <div className="page-enter space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold">My Analytics</h1>
          <p className="text-muted-foreground mt-1">Track your product revenue share and subscriber growth.</p>
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-serif flex items-center gap-2"><CreditCard size={18} className="text-primary"/> Monthly Revenue Share (6 months)</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingVendor ? <Skeleton className="h-48" /> : (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={vendorData?.monthlyRevenueChart ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip formatter={(v: number) => [`₹${v.toFixed(0)}`, "Revenue"]} />
                    <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))", r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-serif flex items-center gap-2"><Users size={18} className="text-accent"/> Subscribers Receiving Your Products</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingVendor ? <Skeleton className="h-48" /> : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={vendorData?.subscriptionMembersChart ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip formatter={(v: number) => [v, "Subscribers"]} />
                    <Bar dataKey="members" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const d = dashboard.data;

  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Analytics Dashboard</h1>
        <p className="text-muted-foreground mt-1">Platform-wide metrics, forecasts, and performance insights.</p>
      </div>

      {/* Key Metrics */}
      {dashboard.isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : d ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard label="Total Customers" value={d.totalCustomers} icon={Users} trend="up" />
          <MetricCard label="Active Subscriptions" value={d.activeSubscriptions} icon={Package} />
          <MetricCard label="Monthly Revenue" value={`$${d.monthlyRevenue.toFixed(0)}`} icon={CreditCard} trend="up" />
          <MetricCard label="Avg Box Rating" value={d.avgBoxRating > 0 ? `${d.avgBoxRating}/5` : "N/A"} icon={Star} />
        </div>
      ) : null}

      <Tabs defaultValue="revenue">
        <TabsList>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="churn">Churn</TabsTrigger>
          <TabsTrigger value="ratings">Ratings</TabsTrigger>
        </TabsList>

        {/* Revenue Tab */}
        <TabsContent value="revenue" className="mt-6 space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-serif">Monthly Revenue (6 months)</CardTitle>
              </CardHeader>
              <CardContent>
                {dashboard.isLoading ? <Skeleton className="h-48" /> : (
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={d?.monthlyRevenueChart ?? []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip formatter={(v: number) => [`$${v.toFixed(0)}`, "Revenue"]} />
                      <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-serif">Revenue by Box Type</CardTitle>
              </CardHeader>
              <CardContent>
                {dashboard.isLoading ? <Skeleton className="h-48" /> : (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={d?.revenueByBoxType ?? []}
                        dataKey="revenue"
                        nameKey="boxType"
                        cx="50%" cy="50%" outerRadius={75}
                        label={({ boxType, percent }) => `${boxType} ${(percent * 100).toFixed(0)}%`}
                      >
                        {(d?.revenueByBoxType ?? []).map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => [`$${v.toFixed(0)}`, "Revenue"]} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Subscriptions Tab */}
        <TabsContent value="subscriptions" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-serif">Subscriptions by Status</CardTitle>
            </CardHeader>
            <CardContent>
              {dashboard.isLoading ? <Skeleton className="h-48" /> : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={d?.subscriptionsByStatus ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="status" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Inventory Tab */}
        <TabsContent value="inventory" className="mt-6 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-amber-500" />
            <p className="text-sm text-muted-foreground">Forecasted demand for next renewal cycle based on active subscriptions.</p>
          </div>
          {forecast.isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {(forecast.data ?? []).map(item => (
                <Card key={item.productId} className="stagger-child" data-testid={`row-forecast-${item.productId}`}>
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{item.productName}</p>
                          <Badge variant="outline" className="capitalize text-xs">{item.boxType}</Badge>
                        </div>
                        <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                          <span>Stock: {item.currentStock}</span>
                          <span>Demand: {item.forecastedDemand}</span>
                          {item.shortfall > 0 && <span className="text-destructive font-medium">Shortfall: {item.shortfall}</span>}
                        </div>
                      </div>
                      <Badge
                        variant={item.status === "ok" ? "default" : item.status === "low" ? "secondary" : "destructive"}
                        className="uppercase text-xs"
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${item.status === "ok" ? "bg-green-500" : item.status === "low" ? "bg-amber-500" : "bg-destructive"}`}
                        style={{ width: `${Math.min(100, (item.currentStock / Math.max(item.forecastedDemand, 1)) * 100)}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Churn Tab */}
        <TabsContent value="churn" className="mt-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <Card>
              <CardContent className="pt-5 pb-5">
                <p className="text-3xl font-bold text-destructive">{churn.data?.churnRate ?? 0}%</p>
                <p className="text-sm text-muted-foreground">Overall churn rate</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5 pb-5">
                <p className="text-3xl font-bold">{churn.data?.cancellationsThisMonth ?? 0}</p>
                <p className="text-sm text-muted-foreground">Cancellations this month</p>
              </CardContent>
            </Card>
          </div>

          {churn.data?.topReasons && churn.data.topReasons.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base font-serif">Top Cancellation Reasons</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {churn.data.topReasons.map(r => (
                    <div key={r.reason} className="flex items-center justify-between">
                      <p className="text-sm">{r.reason}</p>
                      <Badge variant="secondary">{r.count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {churn.data?.churnByBoxType && churn.data.churnByBoxType.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base font-serif">Churn by Box Type</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={churn.data.churnByBoxType}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="boxType" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip formatter={(v: number) => [`${v}%`, "Churn rate"]} />
                    <Bar dataKey="rate" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Ratings Tab */}
        <TabsContent value="ratings" className="mt-6">
          <Card>
            <CardHeader><CardTitle className="text-base font-serif">Box Ratings Over Time</CardTitle></CardHeader>
            <CardContent>
              {boxRatings.isLoading ? <Skeleton className="h-48" /> :
                !boxRatings.data || boxRatings.data.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Star size={36} className="mx-auto mb-3 opacity-30" />
                    <p className="text-sm">Rating data will appear once subscribers review their boxes.</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={boxRatings.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="avgRating" stroke="hsl(var(--primary))" strokeWidth={2} name="Avg Rating" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
