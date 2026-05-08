import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Star, TrendingUp, Users, MessageSquare } from "lucide-react";

function apiFetch(path: string) {
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
  return fetch(`${BASE}/api${path}`, { credentials: "include" }).then((res) => {
    if (!res.ok) throw new Error("Failed to fetch");
    return res.json();
  });
}

export default function VendorDashboard() {
  const { user } = useAuth();

  // Metrics specifically for the vendor
  const { data: vendorData } = useQuery({
    queryKey: ["/vendors", user?.vendorId],
    queryFn: () => apiFetch(`/vendors/${user?.vendorId}`),
    enabled: !!user?.vendorId,
  });

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["/vendor/metrics", user?.vendorId],
    queryFn: async () => {
      const productsRes = await apiFetch(`/products?vendorId=${user?.vendorId}`);
      const reviewsRes = await apiFetch(`/reviews?vendorId=${user?.vendorId}`);
      const products = productsRes.products || [];
      const reviews = reviewsRes.reviews || [];
      const totalReviews = reviews.length;
      const avgRating = totalReviews > 0 
        ? (reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / totalReviews).toFixed(1)
        : "0.0";
      return { productCount: products.length, reviewCount: totalReviews, avgRating };
    },
    enabled: !!user?.vendorId,
  });

  const status = vendorData?.status || "pending";

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="text-3xl font-serif font-bold text-primary">Vendor Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back, {user?.firstName}. Here is your store's overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Products</CardTitle>
            <Package className="h-5 w-5 text-primary opacity-70" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{metrics?.productCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Active items in catalog</p>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Product Reviews</CardTitle>
            <MessageSquare className="h-5 w-5 text-accent opacity-70" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{metrics?.reviewCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Customer feedback entries</p>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Average Rating</CardTitle>
            <Star className="h-5 w-5 text-amber-500 opacity-70" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold flex items-center gap-2">
              {metrics?.avgRating}
              <span className="text-sm font-normal text-muted-foreground">/ 5.0</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Based on recent customer satisfaction</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl font-serif">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Link href="/vendor-products">
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group text-center cursor-pointer">
                <Package className="h-6 w-6 text-primary group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">Add Products</span>
              </div>
            </Link>
            <Link href="/analytics">
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-accent/50 hover:bg-accent/5 transition-all group text-center cursor-pointer">
                <TrendingUp className="h-6 w-6 text-accent group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-sm">View Sales</span>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl font-serif">Store Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between py-2 border-b border-border/50">
              <span className="text-sm font-medium">Verification Status</span>
              <Badge variant="outline" className={`capitalize ${status === 'approved' ? 'bg-green-500/10 text-green-600 border-green-200' : 'bg-amber-500/10 text-amber-600 border-amber-200'}`}>
                {status}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border/50">
              <span className="text-sm font-medium">Subscription Participation</span>
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Active</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
