import { useState } from "react";
import {
  useListSubscriptions, getListSubscriptionsQueryKey,
  usePauseSubscription, useCancelSubscription, useSkipSubscriptionMonth,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Package, Pause, X, SkipForward, Calendar, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const STATUS_COLORS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  paused: "secondary",
  cancelled: "destructive",
  gift: "outline",
};

export default function Subscriptions() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const [pauseDialog, setPauseDialog] = useState<number | null>(null);
  const [cancelDialog, setCancelDialog] = useState<number | null>(null);
  const [pauseUntil, setPauseUntil] = useState("");

  const subs = useListSubscriptions(
    { customerId },
    { query: { enabled: customerId > 0, queryKey: getListSubscriptionsQueryKey({ customerId }) } }
  );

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

  if (subs.isLoading) {
    return (
      <div className="page-enter space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Subscriptions</h1>
        <p className="text-muted-foreground mt-1">Manage your active plans, pause, skip, or cancel anytime.</p>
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
        <div className="space-y-4">
          {subs.data?.subscriptions.map(sub => (
            <Card key={sub.id} className="stagger-child">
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
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CreditCard size={14} />
                    <div>
                      <p className="font-medium text-foreground">${sub.price}/mo</p>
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

                {sub.status !== "cancelled" && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => handleSkip(sub.id)}
                      disabled={skipMut.isPending}
                      data-testid={`button-skip-${sub.id}`}
                    >
                      <SkipForward size={14} />
                      Skip Month
                    </Button>
                    {sub.status !== "paused" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => { setPauseDialog(sub.id); setPauseUntil(""); }}
                        data-testid={`button-pause-${sub.id}`}
                      >
                        <Pause size={14} />
                        Pause
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-destructive hover:text-destructive ml-auto"
                      onClick={() => setCancelDialog(sub.id)}
                      data-testid={`button-cancel-${sub.id}`}
                    >
                      <X size={14} />
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
