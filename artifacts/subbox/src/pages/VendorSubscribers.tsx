import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Calendar, Package, ChevronDown, ChevronUp, Store } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

function apiFetch(path: string) {
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
  return fetch(`${BASE}/api${path}`, { credentials: "include" }).then((res) => {
    if (!res.ok) throw new Error("Failed to fetch");
    return res.json();
  });
}

// Custom type for enriched subscription
type EnrichedSub = {
  id: number;
  customerId: number;
  boxType: string;
  planName: string;
  status: string;
  startDate: string;
  customer?: { id: number; firstName: string; lastName: string; email: string; };
};

export default function VendorSubscribers() {
  const { user } = useAuth();
  const [expandedSubId, setExpandedSubId] = useState<number | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null);
  const [isDrillingDown, setIsDrillingDown] = useState(false);

  const { data: subsData, isLoading: isLoadingSubs } = useQuery({
    queryKey: ["/subscriptions"],
    queryFn: () => apiFetch(`/subscriptions`),
  });

  const { data: customersData, isLoading: isLoadingCustomers } = useQuery({
    queryKey: ["/customers"],
    queryFn: () => apiFetch(`/customers`),
  });

  // Fetch boxes for expanded subscription
  const { data: boxesData, isLoading: isLoadingBoxes } = useQuery({
    queryKey: ["/boxes", { subscriptionId: expandedSubId }],
    queryFn: () => apiFetch(`/boxes?subscriptionId=${expandedSubId}`),
    enabled: expandedSubId !== null,
  });

  // For vendor/admin drill-down, we need to know all boxes
  const { data: allBoxesData, isLoading: isLoadingAllBoxes } = useQuery({
    queryKey: ["/boxes-all"],
    queryFn: () => apiFetch(`/boxes`),
    enabled: user?.role === "vendor" || user?.role === "admin",
  });

  const { data: vendorsData, isLoading: isLoadingVendors } = useQuery({
    queryKey: ["/vendors"],
    queryFn: () => apiFetch(`/vendors`),
    enabled: user?.role === "admin",
  });

  if (isLoadingSubs || isLoadingCustomers || (user?.role === "vendor" && isLoadingAllBoxes)) {
    return (
      <div className="space-y-6 page-enter">
        <h1 className="text-3xl font-serif font-bold text-primary">Subscribers</h1>
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      </div>
    );
  }

  const subscriptions = subsData?.subscriptions || [];
  const customers = customersData?.customers || [];

  // Map customers to subscriptions
  let enrichedSubscriptions: EnrichedSub[] = subscriptions.map((sub: any) => ({
    ...sub,
    customer: customers.find((c: any) => c.id === sub.customerId),
  }));

  const allBoxes = (allBoxesData as any)?.boxes || [];

  if (user?.role === "vendor" || (user?.role === "admin" && (selectedVendorId || isDrillingDown))) {
    const vId = user?.role === "vendor" ? user.vendorId : selectedVendorId;
    
    // Find all subscriptions that have at least one box containing a product from this vendor
    const validSubIds = new Set(
      allBoxes
        .filter((box: any) => box.products?.some((p: any) => p.vendorId === vId))
        .map((box: any) => box.subscriptionId)
    );
    
    enrichedSubscriptions = enrichedSubscriptions.filter(sub => validSubIds.has(sub.id));
  }

  // If Admin and no vendor selected, show vendor list
  if (user?.role === "admin" && !selectedVendorId && !isDrillingDown) {
    const vendors = (vendorsData as any)?.vendors || [];
    
    const vendorStats = vendors.map((v: any) => {
      const subIds = new Set(
        allBoxes
          .filter((box: any) => box.products?.some((p: any) => p.vendorId === v.id))
          .map((box: any) => box.subscriptionId)
      );
      return { ...v, subscriberCount: subIds.size };
    });

    return (
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-3xl font-serif font-bold text-primary">Subscribers by Vendor</h1>
          <p className="text-muted-foreground mt-1">Select a vendor to view their specific subscribers and order history</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vendorStats.map((v: any) => (
            <Card 
              key={v.id} 
              className="hover:border-primary/50 cursor-pointer transition-all duration-300 group"
              onClick={() => setSelectedVendorId(v.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                    <Store size={20} />
                  </div>
                  <Badge variant={v.status === "approved" ? "default" : "secondary"}>{v.status}</Badge>
                </div>
                <CardTitle className="mt-4 font-serif">{v.companyName}</CardTitle>
                <CardDescription>{v.category} · {v.contactName}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-2xl font-bold text-primary">
                  <Users size={24} />
                  {v.subscriberCount}
                </div>
                <p className="text-sm text-muted-foreground mt-1">Active Subscribers</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 page-enter">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-serif font-bold text-primary">
            {user?.role === "vendor" ? "My Subscribers & Orders" : selectedVendorId ? `Subscribers: ${(vendorsData as any)?.vendors.find((v:any)=>v.id===selectedVendorId)?.companyName}` : "Subscribers & Orders"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {user?.role === "vendor" 
              ? "View users subscribed to boxes containing your products"
              : "View user subscription details, history, and received boxes"}
          </p>
        </div>
        {user?.role === "admin" && selectedVendorId && (
          <Button variant="outline" onClick={() => setSelectedVendorId(null)}>
            Back to Vendors
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {enrichedSubscriptions.length === 0 ? (
          <Card className="border-dashed bg-muted/50">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <Users className="text-primary h-10 w-10 mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-1">No subscribers found</h3>
            </CardContent>
          </Card>
        ) : (
          enrichedSubscriptions.map((sub) => {
            const isExpanded = expandedSubId === sub.id;
            return (
              <Card key={sub.id} className="overflow-hidden border-border/50 transition-all duration-300">
                <div
                  className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between cursor-pointer hover:bg-accent/50"
                  onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {sub.customer?.firstName?.charAt(0) || "U"}
                      {sub.customer?.lastName?.charAt(0) || ""}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">
                        {sub.customer ? `${sub.customer.firstName} ${sub.customer.lastName}` : `Customer #${sub.customerId}`}
                      </h3>
                      <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <span>{sub.customer?.email}</span>
                        <span>•</span>
                        <span className="capitalize">{sub.boxType} Box</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 mt-4 sm:mt-0">
                    <div className="text-right hidden sm:block">
                      <p className="text-sm font-medium flex items-center gap-1.5 justify-end">
                        <Calendar size={14} /> Started
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(sub.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    <Badge variant={sub.status === 'active' ? 'default' : 'secondary'} className="capitalize">
                      {sub.status}
                    </Badge>
                    {isExpanded ? <ChevronUp size={20} className="text-muted-foreground" /> : <ChevronDown size={20} className="text-muted-foreground" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-border bg-muted/20 p-4 sm:p-6 animate-in slide-in-from-top-2">
                    <h4 className="font-semibold mb-4 flex items-center gap-2 text-primary">
                      <Package size={16} /> Subscription History & Boxes
                    </h4>

                    {isLoadingBoxes ? (
                      <Skeleton className="h-20 w-full" />
                    ) : boxesData?.boxes?.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {boxesData.boxes.map((box: any) => (
                          <Card key={box.id} className="bg-background">
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-2">
                                <Badge variant="outline" className="capitalize text-xs">{box.status}</Badge>
                                <span className="text-xs text-muted-foreground">
                                  {new Date(box.shipDate).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="font-medium text-sm">Box #{box.id}</p>
                              <p className="text-xs text-muted-foreground mt-1 mb-3">
                                Contains {box.productCount} products • ₹{box.totalValue} Value
                              </p>

                              {/* Display Products */}
                              {box.products && box.products.length > 0 && (
                                <div className="space-y-2 mt-3 pt-3 border-t border-border">
                                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Included Products</p>
                                  {box.products.map((p: any) => (
                                    <div key={p.id} className="flex items-center gap-2 text-sm">
                                      <div className="w-6 h-6 rounded bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                                        {p.imageUrl ? (
                                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                                        ) : (
                                          <Package size={10} className="text-muted-foreground" />
                                        )}
                                      </div>
                                      <span className="truncate flex-1" title={p.name}>{p.name}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No boxes have been processed for this subscription yet.</p>
                    )}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
