import { useListPayments, getListPaymentsQueryKey, useListSubscriptions, getListSubscriptionsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditCard, CheckCircle, XCircle, Clock, RefreshCw } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const STATUS_META: Record<string, { icon: React.ElementType; color: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  succeeded: { icon: CheckCircle, color: "text-green-500", variant: "default" },
  pending: { icon: Clock, color: "text-amber-500", variant: "secondary" },
  failed: { icon: XCircle, color: "text-destructive", variant: "destructive" },
  refunded: { icon: RefreshCw, color: "text-blue-500", variant: "outline" },
};

export default function Billing() {
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const payments = useListPayments(
    customerId,
    { limit: 50 },
    { query: { enabled: customerId > 0, queryKey: getListPaymentsQueryKey(customerId, { limit: 50 }) } }
  );
  const subscriptions = useListSubscriptions(
    { customerId },
    { query: { enabled: customerId > 0, queryKey: getListSubscriptionsQueryKey({ customerId }) } }
  );

  const totalSpent = payments.data?.payments.reduce((s, p) => s + (p.status === "succeeded" ? p.amount : 0), 0) ?? 0;

  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Billing Portal</h1>
        <p className="text-muted-foreground mt-1">Your payment history and active plan details.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="stagger-child">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Spent</p>
            <p className="text-2xl font-bold mt-1">${totalSpent.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card className="stagger-child">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active Plans</p>
            <p className="text-2xl font-bold mt-1">
              {subscriptions.data?.subscriptions.filter(s => s.status === "active").length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card className="stagger-child">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Monthly Total</p>
            <p className="text-2xl font-bold mt-1">
              ${(subscriptions.data?.subscriptions.filter(s => s.status === "active").reduce((s, p) => s + p.price, 0) ?? 0).toFixed(2)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active Plans */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-4">Active Plans</h2>
        {subscriptions.isLoading ? (
          <Skeleton className="h-32" />
        ) : (
          <div className="space-y-3">
            {subscriptions.data?.subscriptions.filter(s => s.status === "active").map(sub => (
              <Card key={sub.id} className="stagger-child">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CreditCard size={16} className="text-primary" />
                      <div>
                        <p className="font-medium capitalize">{sub.boxType} Box — {sub.planName}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {sub.billingCycle} · Next billing {sub.nextBillingDate ? new Date(sub.nextBillingDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                        </p>
                      </div>
                    </div>
                    <p className="font-bold">${sub.price.toFixed(2)}/mo</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Payment History */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-4">Payment History</h2>
        {payments.isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        ) : payments.data?.payments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <CreditCard size={40} className="mx-auto mb-3 text-muted-foreground opacity-30" />
              <p className="text-muted-foreground">No payment history yet.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <div className="divide-y divide-border">
              {payments.data?.payments.map(payment => {
                const meta = STATUS_META[payment.status] ?? STATUS_META.pending;
                return (
                  <div key={payment.id} className="flex items-center justify-between p-4" data-testid={`row-payment-${payment.id}`}>
                    <div className="flex items-center gap-3">
                      <meta.icon size={16} className={meta.color} />
                      <div>
                        <p className="text-sm font-medium">{payment.billingPeriod}</p>
                        <p className="text-xs text-muted-foreground capitalize">{payment.method} · {new Date(payment.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={meta.variant} className="text-xs capitalize">{payment.status}</Badge>
                      <p className="font-semibold">${payment.amount.toFixed(2)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
