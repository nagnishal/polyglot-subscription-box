import { useState } from "react";
import { useListGifts, getListGiftsQueryKey, useCreateGift } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Gift, Plus, Heart, CheckCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const PLAN_IDS: Record<string, number> = { beauty: 1, snacks: 3, books: 5, fitness: 6, home: 7 };

const STATUS_ICONS: Record<string, React.ElementType> = {
  pending: Clock,
  active: CheckCircle,
  completed: Heart,
};

export default function Gifts() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({
    recipientEmail: "", recipientName: "", boxType: "beauty",
    months: "3", message: "", startDate: "",
  });

  const gifts = useListGifts(
    { purchaserId: customerId },
    { query: { enabled: customerId > 0, queryKey: getListGiftsQueryKey({ purchaserId: customerId }) } }
  );
  const createGift = useCreateGift();

  const handleSubmit = async () => {
    if (!form.recipientEmail || !form.recipientName || !form.startDate) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    await createGift.mutateAsync({
      data: {
        purchaserId: customerId,
        recipientEmail: form.recipientEmail,
        recipientName: form.recipientName,
        boxType: form.boxType,
        planId: PLAN_IDS[form.boxType] ?? 1,
        months: Number(form.months),
        message: form.message || undefined,
        startDate: form.startDate,
      },
    });
    await qc.invalidateQueries({ queryKey: getListGiftsQueryKey({ purchaserId: customerId }) });
    toast({ title: "Gift subscription created!", description: `A ${form.boxType} box will be sent to ${form.recipientName}.` });
    setShowDialog(false);
    setForm({ recipientEmail: "", recipientName: "", boxType: "beauty", months: "3", message: "", startDate: "" });
  };

  return (
    <div className="page-enter space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold">Gift Subscriptions</h1>
          <p className="text-muted-foreground mt-1">Share the joy of discovery with someone special.</p>
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2" data-testid="button-send-gift">
          <Plus size={16} />
          Send a Gift
        </Button>
      </div>

      {/* Gift value prop banner */}
      <Card className="border-accent/30 bg-gradient-to-br from-accent/5 to-primary/5">
        <CardContent className="pt-5 pb-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center flex-shrink-0">
            <Heart size={18} className="text-accent" />
          </div>
          <div>
            <p className="font-semibold">Give the gift of surprise</p>
            <p className="text-sm text-muted-foreground mt-0.5">Choose 1–12 months, add a personal message, and select a start date. They'll receive a curated box every month.</p>
          </div>
        </CardContent>
      </Card>

      {/* Gift list */}
      {gifts.isLoading ? (
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => <Skeleton key={i} className="h-36" />)}
        </div>
      ) : gifts.data?.gifts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <Gift size={48} className="mx-auto mb-4 text-muted-foreground opacity-30" />
            <p className="font-medium text-lg">No gift subscriptions yet</p>
            <p className="text-sm text-muted-foreground mt-2">Send your first gift and spread some joy.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {gifts.data?.gifts.map(gift => {
            const Icon = STATUS_ICONS[gift.status] ?? Clock;
            return (
              <Card key={gift.id} className="stagger-child" data-testid={`card-gift-${gift.id}`}>
                <CardContent className="pt-5 pb-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center">
                        <Gift size={18} className="text-accent" />
                      </div>
                      <div>
                        <p className="font-semibold capitalize">{gift.boxType} Box Gift</p>
                        <p className="text-sm text-muted-foreground">To: {gift.recipientName} ({gift.recipientEmail})</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="capitalize flex items-center gap-1">
                      <Icon size={10} />
                      {gift.status}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <div>
                      <span className="font-medium text-foreground">{gift.months} months</span>
                      <p>Duration</p>
                    </div>
                    <div>
                      <span className="font-medium text-foreground">
                        {new Date(gift.startDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                      </span>
                      <p>Start date</p>
                    </div>
                  </div>
                  {gift.message && (
                    <div className="bg-muted/40 rounded-md px-3 py-2 text-sm italic text-muted-foreground">
                      "{gift.message}"
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Gift Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">Send a Gift Subscription</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Recipient Name *</Label>
                <Input value={form.recipientName} onChange={e => setForm(f => ({ ...f, recipientName: e.target.value }))} placeholder="Jamie Taylor" data-testid="input-recipient-name" />
              </div>
              <div className="space-y-1.5">
                <Label>Recipient Email *</Label>
                <Input type="email" value={form.recipientEmail} onChange={e => setForm(f => ({ ...f, recipientEmail: e.target.value }))} placeholder="jamie@email.com" data-testid="input-recipient-email" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Box Type</Label>
                <Select value={form.boxType} onValueChange={v => setForm(f => ({ ...f, boxType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.keys(PLAN_IDS).map(bt => <SelectItem key={bt} value={bt} className="capitalize">{bt}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Months</Label>
                <Select value={form.months} onValueChange={v => setForm(f => ({ ...f, months: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["1","2","3","6","12"].map(m => <SelectItem key={m} value={m}>{m} month{Number(m) > 1 ? "s" : ""}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Start Date *</Label>
              <Input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} data-testid="input-start-date" />
            </div>
            <div className="space-y-1.5">
              <Label>Personal Message (optional)</Label>
              <Textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Happy Birthday! Enjoy..." rows={3} data-testid="textarea-gift-message" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createGift.isPending} data-testid="button-confirm-gift">
              {createGift.isPending ? "Sending..." : "Send Gift"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
