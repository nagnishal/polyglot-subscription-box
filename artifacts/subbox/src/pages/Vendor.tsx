import { useState } from "react";
import { useListVendors, getListVendorsQueryKey, useSubmitVendor, useUpdateVendor } from "@workspace/api-client-react";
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
import { Store, Plus, CheckCircle, Clock, XCircle, Trash2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["beauty", "snacks", "books", "fitness", "home"];

const STATUS_META: Record<string, { icon: React.ElementType; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  approved: { icon: CheckCircle, variant: "default" },
  pending: { icon: Clock, variant: "secondary" },
  rejected: { icon: XCircle, variant: "destructive" },
};

export default function Vendor({ defaultStatus = "all" }: { defaultStatus?: string }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState({ companyName: "", contactName: "", email: "", website: "", category: "beauty", description: "" });
  const [statusFilter, setStatusFilter] = useState<string>(defaultStatus);

  const vendors = useListVendors(
    statusFilter !== "all" ? { status: statusFilter as "pending" | "approved" | "rejected" } : {},
    { query: { queryKey: getListVendorsQueryKey(statusFilter !== "all" ? { status: statusFilter as "pending" | "approved" | "rejected" } : {}) } }
  );
  const submitVendor = useSubmitVendor();
  const updateVendor = useUpdateVendor();

  const handleSubmit = async () => {
    if (!form.companyName || !form.contactName || !form.email || !form.description) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    await submitVendor.mutateAsync({ data: form });
    await qc.invalidateQueries({ queryKey: getListVendorsQueryKey({}) });
    toast({ title: "Application submitted!", description: "We'll review your application within 3-5 business days." });
    setShowDialog(false);
    setForm({ companyName: "", contactName: "", email: "", website: "", category: "beauty", description: "" });
  };

  const handleStatusChange = async (vendorId: number, status: string) => {
    await updateVendor.mutateAsync({ vendorId, data: { status: status as "pending" | "approved" | "rejected" } });
    await qc.invalidateQueries({ queryKey: getListVendorsQueryKey({}) });
    toast({ title: `Vendor ${status}`, description: "Status updated." });
  };

  const handleDeleteVendor = async (vendorId: number) => {
    if (!confirm("Are you sure you want to remove this vendor and all their products?")) return;
    try {
      const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
      const res = await fetch(`${BASE}/api/vendors/${vendorId}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete");
      await qc.invalidateQueries({ queryKey: getListVendorsQueryKey({}) });
      toast({ title: "Vendor removed", description: "The vendor and their products have been deleted." });
    } catch (e) {
      toast({ title: "Error", description: "Could not remove vendor", variant: "destructive" });
    }
  };

  const approvedCount = vendors.data?.vendors.filter(v => v.status === "approved").length ?? 0;
  const pendingCount = vendors.data?.vendors.filter(v => v.status === "pending").length ?? 0;

  return (
    <div className="page-enter space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold">Vendor Portal</h1>
          <p className="text-muted-foreground mt-1">Partner with PersonaBox to get your products in front of thousands of subscribers.</p>
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2" data-testid="button-apply-vendor">
          <Plus size={16} />
          Apply as Vendor
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="stagger-child">
          <CardContent className="pt-5 pb-5">
            <p className="text-2xl font-bold">{vendors.data?.total ?? 0}</p>
            <p className="text-sm text-muted-foreground">Total Partners</p>
          </CardContent>
        </Card>
        <Card className="stagger-child">
          <CardContent className="pt-5 pb-5">
            <p className="text-2xl font-bold text-green-600">{approvedCount}</p>
            <p className="text-sm text-muted-foreground">Approved</p>
          </CardContent>
        </Card>
        <Card className="stagger-child">
          <CardContent className="pt-5 pb-5">
            <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
            <p className="text-sm text-muted-foreground">Pending Review</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>

        <TabsContent value={statusFilter} className="mt-6">
          {vendors.isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32" />)}
            </div>
          ) : vendors.data?.vendors.length === 0 ? (
            <Card>
              <CardContent className="text-center py-16">
                <Store size={48} className="mx-auto mb-4 text-muted-foreground opacity-30" />
                <p className="font-medium text-lg">No vendors found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {vendors.data?.vendors.map(vendor => {
                const meta = STATUS_META[vendor.status] ?? STATUS_META.pending;
                return (
                  <Card key={vendor.id} className="stagger-child" data-testid={`card-vendor-${vendor.id}`}>
                    <CardContent className="pt-5 pb-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{vendor.companyName}</p>
                            <Badge variant="outline" className="capitalize text-xs">{vendor.category}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{vendor.contactName} · {vendor.email}</p>
                        </div>
                        <Badge variant={meta.variant} className="capitalize flex items-center gap-1 flex-shrink-0">
                          <meta.icon size={10} />
                          {vendor.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{vendor.description}</p>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">{vendor.productCount} products · Applied {new Date(vendor.createdAt).toLocaleDateString()}</p>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="ghost" onClick={() => handleDeleteVendor(vendor.id)} className="text-destructive hover:bg-destructive/10">
                            <Trash2 size={16} />
                          </Button>
                          {vendor.status === "pending" && (
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => handleStatusChange(vendor.id, "rejected")} data-testid={`button-reject-${vendor.id}`}>
                                Reject
                              </Button>
                              <Button size="sm" onClick={() => handleStatusChange(vendor.id, "approved")} data-testid={`button-approve-${vendor.id}`}>
                                Approve
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Application Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">Vendor Application</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Company Name *</Label>
                <Input value={form.companyName} onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))} data-testid="input-company-name" />
              </div>
              <div className="space-y-1.5">
                <Label>Contact Name *</Label>
                <Input value={form.contactName} onChange={e => setForm(f => ({ ...f, contactName: e.target.value }))} data-testid="input-contact-name" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Email *</Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} data-testid="input-vendor-email" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Website (optional)</Label>
              <Input value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://" data-testid="input-website" />
            </div>
            <div className="space-y-1.5">
              <Label>About your products *</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Tell us what makes your products special..." rows={4} data-testid="textarea-vendor-description" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitVendor.isPending} data-testid="button-submit-vendor">
              {submitVendor.isPending ? "Submitting..." : "Submit Application"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
