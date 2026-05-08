import { useState } from "react";
import {
  useListSubscriptions, getListSubscriptionsQueryKey,
  usePauseSubscription, useCancelSubscription, useSkipSubscriptionMonth,
} from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Package, Pause, X, SkipForward, Calendar, CreditCard, RefreshCw, ArrowLeftRight, Search, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const STATUS_COLORS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  paused: "secondary",
  cancelled: "destructive",
  gift: "outline",
};

function apiFetch(path: string) {
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
  return fetch(`${BASE}/api${path}`, { credentials: "include" }).then(r => {
    if (!r.ok) throw new Error("Failed");
    return r.json();
  });
}

export default function Subscriptions() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const [pauseDialog, setPauseDialog] = useState<number | null>(null);
  const [cancelDialog, setCancelDialog] = useState<number | null>(null);
  const [pauseUntil, setPauseUntil] = useState("");
  // Replace product dialog state
  const [replaceDialog, setReplaceDialog] = useState<{ subId: number; boxId: number; productId: number; productName: string } | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [selectedReplacement, setSelectedReplacement] = useState<number | null>(null);
  const [replacingId, setReplacingId] = useState<number | null>(null);

  const subs = useListSubscriptions(
    { customerId },
    { query: { enabled: customerId > 0, queryKey: getListSubscriptionsQueryKey({ customerId }) } }
  );

  // Fetch upcoming boxes for this customer (includes products array)
  const boxesQuery = useQuery({
    queryKey: ["/boxes/customer", customerId],
    queryFn: () => apiFetch(`/boxes?customerId=${customerId}&limit=20`),
    enabled: customerId > 0,
  });

  // Fetch available replacement products
  const productsQuery = useQuery({
    queryKey: ["/products/replace", productSearch],
    queryFn: () => apiFetch(`/products?search=${encodeURIComponent(productSearch)}&limit=20`),
    enabled: replaceDialog !== null,
  });

  const pauseMut = usePauseSubscription();
  const cancelMut = useCancelSubscription();
  const skipMut = useSkipSubscriptionMonth();

  const invalidate = () => qc.invalidateQueries({ queryKey: getListSubscriptionsQueryKey({ customerId }) });

  const handlePause = async () => {
    if (!pauseDialog || !pauseUntil) return;
    await pauseMut.mutateAsync({ subscriptionId: pauseDialog, data: { pauseUntil } });
    toast({ title: "Subscription paused", description: `Paused until ${pauseUntil}` });
    setPauseDialog(null);
    invalidate();
  };

  const handleCancel = async (id: number) => {
    await cancelMut.mutateAsync({ subscriptionId: id, data: {} });
    toast({ title: "Subscription cancelled", description: "We're sorry to see you go." });
    setCancelDialog(null);
    invalidate();
  };

  const handleSkip = async (id: number) => {
    await skipMut.mutateAsync({ subscriptionId: id });
    toast({ title: "Month skipped", description: "Your next box will ship the following month." });
    invalidate();
  };

  const handleReplaceProduct = async () => {
    if (!replaceDialog || !selectedReplacement) return;
    setReplacingId(replaceDialog.productId);
    try {
      const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
      await fetch(`${BASE}/api/boxes/${replaceDialog.boxId}/products`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ removeProductId: replaceDialog.productId, addProductId: selectedReplacement }),
      });
      toast({ title: "Product replaced!", description: "Your box has been updated with the new product." });
      qc.invalidateQueries({ queryKey: ["/boxes/customer", customerId] });
      setReplaceDialog(null);
      setSelectedReplacement(null);
      setProductSearch("");
    } catch {
      toast({ title: "Could not replace product", variant: "destructive" });
    } finally {
      setReplacingId(null);
    }
  };

  if (subs.isLoading) {
    return (
      <div className="page-enter space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  // Map boxes by subscriptionId
  const boxesBySubId: Record<number, any[]> = {};
  for (const box of boxesQuery.data?.boxes ?? []) {
    if (!boxesBySubId[box.subscriptionId]) boxesBySubId[box.subscriptionId] = [];
    boxesBySubId[box.subscriptionId].push(box);
  }

  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Subscriptions</h1>
        <p className="text-muted-foreground mt-1">Manage your active plans, view upcoming products, pause, skip, or cancel anytime.</p>
      </div>

      {subs.data?.subscriptions.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <Package size={48} className="mx-auto mb-4 text-muted-foreground opacity-30" />
            <p className="font-medium text-lg">No subscriptions yet</p>
            <p className="text-muted-foreground text-sm mt-2">Start your first subscription to get curated boxes every month.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {subs.data?.subscriptions.map(sub => {
            const subBoxes = boxesBySubId[sub.id] ?? [];
            const latestBox = subBoxes.find((b: any) => b.status !== "delivered") ?? subBoxes[0];

            return (
              <Card key={sub.id} className="stagger-child overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Package size={18} className="text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-base capitalize font-serif">{sub.boxType} Box</CardTitle>
                        <p className="text-sm text-muted-foreground">{sub.planName}</p>
                      </div>
                    </div>
                    <Badge variant={STATUS_COLORS[sub.status] ?? "secondary"} className="capitalize">{sub.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Billing info row */}
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CreditCard size={14} />
                      <div>
                        <p className="font-medium text-foreground">₹{sub.price}/mo</p>
                        <p className="capitalize">{sub.billingCycle}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar size={14} />
                      <div>
                        <p className="font-medium text-foreground">
                          {sub.nextShipDate ? new Date(sub.nextShipDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                        </p>
                        <p>Next ship</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar size={14} />
                      <div>
                        <p className="font-medium text-foreground">
                          {sub.nextBillingDate ? new Date(sub.nextBillingDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                        </p>
                        <p>Next billing</p>
                      </div>
                    </div>
                  </div>

                  {sub.pauseUntil && (
                    <p className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 rounded-md px-3 py-2">
                      Paused until {new Date(sub.pauseUntil).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    </p>
                  )}

                  {/* What's in your next box */}
                  {boxesQuery.isLoading ? (
                    <Skeleton className="h-24 w-full rounded-lg" />
                  ) : latestBox && latestBox.products && latestBox.products.length > 0 ? (
                    <div className="border border-border rounded-lg overflow-hidden">
                      <div className="bg-muted/40 px-4 py-2.5 border-b border-border flex items-center justify-between">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <Package size={13} /> What's in your next box
                        </p>
                        <Badge variant="outline" className="text-xs capitalize">{latestBox.status}</Badge>
                      </div>
                      <div className="divide-y divide-border">
                        {latestBox.products.map((product: any) => (
                          <div key={product.id} className="flex items-center gap-3 px-4 py-3 group">
                            <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                              {product.imageUrl ? (
                                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                              ) : (
                                <Package size={16} className="text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{product.name}</p>
                              <p className="text-xs text-muted-foreground capitalize">{product.category} · ₹{product.price}</p>
                            </div>
                            {sub.status === "active" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="gap-1.5 text-xs text-muted-foreground hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                onClick={() => {
                                  setReplaceDialog({ subId: sub.id, boxId: latestBox.id, productId: product.id, productName: product.name });
                                  setSelectedReplacement(null);
                                  setProductSearch("");
                                }}
                              >
                                <ArrowLeftRight size={12} /> Replace
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="border border-dashed border-border rounded-lg px-4 py-5 text-center text-sm text-muted-foreground">
                      <Package size={20} className="mx-auto mb-2 opacity-40" />
                      Your curated products will appear here once your box is prepared.
                    </div>
                  )}

                  {/* Action buttons */}
                  {sub.status !== "cancelled" && (
                    <div className="flex gap-2 pt-1">
                      <Button
                        variant="outline" size="sm" className="gap-1.5"
                        onClick={() => handleSkip(sub.id)}
                        disabled={skipMut.isPending}
                        data-testid={`button-skip-${sub.id}`}
                      >
                        <SkipForward size={14} /> Skip Month
                      </Button>
                      {sub.status !== "paused" && (
                        <Button
                          variant="outline" size="sm" className="gap-1.5"
                          onClick={() => { setPauseDialog(sub.id); setPauseUntil(""); }}
                          data-testid={`button-pause-${sub.id}`}
                        >
                          <Pause size={14} /> Pause
                        </Button>
                      )}
                      <Button
                        variant="ghost" size="sm"
                        className="gap-1.5 text-destructive hover:text-destructive ml-auto"
                        onClick={() => setCancelDialog(sub.id)}
                        data-testid={`button-cancel-${sub.id}`}
                      >
                        <X size={14} /> Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Replace Product Dialog */}
      <Dialog open={replaceDialog !== null} onOpenChange={() => { setReplaceDialog(null); setSelectedReplacement(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw size={18} className="text-primary" /> Replace Product
            </DialogTitle>
            <p className="text-sm text-muted-foreground pt-1">
              Replace <span className="font-medium text-foreground">"{replaceDialog?.productName}"</span> with a product from our catalog.
            </p>
          </DialogHeader>

          <div className="space-y-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="max-h-72 overflow-y-auto rounded-lg border border-border divide-y divide-border">
              {productsQuery.isLoading && (
                <div className="p-3 space-y-2">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              )}
              {productsQuery.data?.products?.filter((p: any) => p.id !== replaceDialog?.productId).map((p: any) => (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors ${
                    selectedReplacement === p.id ? "bg-primary/10 border-l-2 border-primary" : "hover:bg-muted/50"
                  }`}
                  onClick={() => setSelectedReplacement(p.id)}
                >
                  <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <Package size={14} className="text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{p.category} · ₹{p.price}</p>
                  </div>
                  {selectedReplacement === p.id && (
                    <CheckCircle size={16} className="text-primary flex-shrink-0" />
                  )}
                </div>
              ))}
              {!productsQuery.isLoading && productsQuery.data?.products?.filter((p: any) => p.id !== replaceDialog?.productId).length === 0 && (
                <p className="text-sm text-center text-muted-foreground py-8">No products found.</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setReplaceDialog(null); setSelectedReplacement(null); }}>Cancel</Button>
            <Button onClick={handleReplaceProduct} disabled={!selectedReplacement || replacingId !== null} className="gap-1.5">
              <RefreshCw size={14} />
              {replacingId !== null ? "Replacing..." : "Confirm Replacement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pause Dialog */}
      <Dialog open={pauseDialog !== null} onOpenChange={() => setPauseDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pause Subscription</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label htmlFor="pause-until">Resume on</Label>
            <Input
              id="pause-until"
              type="date"
              value={pauseUntil}
              onChange={e => setPauseUntil(e.target.value)}
              data-testid="input-pause-until"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPauseDialog(null)}>Cancel</Button>
            <Button onClick={handlePause} disabled={!pauseUntil || pauseMut.isPending} data-testid="button-confirm-pause">
              Pause Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Confirm Dialog */}
      <Dialog open={cancelDialog !== null} onOpenChange={() => setCancelDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Subscription</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">Are you sure? This action cannot be undone. Your box will not ship next month.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialog(null)}>Keep Subscription</Button>
            <Button
              variant="destructive"
              onClick={() => cancelDialog && handleCancel(cancelDialog)}
              disabled={cancelMut.isPending}
              data-testid="button-confirm-cancel"
            >
              Yes, Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
