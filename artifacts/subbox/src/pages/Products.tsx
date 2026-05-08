import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { Package, Star, TrendingUp, Plus, Lock, AlertCircle, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";


function apiFetch(path: string, opts?: any) {
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
  return fetch(`${BASE}/api${path}`, { 
    ...opts,
    credentials: "include",
    headers: { ...opts?.headers, "Content-Type": "application/json" }
  }).then((res) => {
    if (!res.ok) throw new Error("Failed to fetch");
    return res.json();
  });
}

export default function Products() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  
  const [showAdd, setShowAdd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", category: "skincare", boxType: "beauty", price: 0, stockQty: 0, imageUrl: "" });

  const { data: vendorData, isLoading: isLoadingVendor } = useQuery({
    queryKey: ["/vendors", user?.vendorId],
    queryFn: () => apiFetch(`/vendors/${user?.vendorId}`),
    enabled: !!user?.vendorId,
  });

  const isApproved = vendorData?.status === "approved";

  const handleAddProduct = async () => {
    if (!form.name || !form.description || form.price <= 0) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    try {
      setIsSubmitting(true);
      await apiFetch("/products", {
        method: "POST",
        body: JSON.stringify({ ...form, vendorId: user?.vendorId }),
      });
      await qc.invalidateQueries({ queryKey: ["/products", { vendorId: user?.vendorId }] });
      setShowAdd(false);
      setForm({ name: "", description: "", category: "skincare", boxType: "beauty", price: 0, stockQty: 0, imageUrl: "" });
      toast({ title: "Product added successfully" });
    } catch (err: any) {
      toast({ title: err.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm("Are you sure you want to remove this product?")) return;
    try {
      await apiFetch(`/products/${id}`, { method: "DELETE" });
      await qc.invalidateQueries({ queryKey: ["/products", { vendorId: user?.vendorId }] });
      toast({ title: "Product removed" });
    } catch (err: any) {
      toast({ title: err.message, variant: "destructive" });
    }
  };

  const { data, isLoading } = useQuery<{ products: any[], total: number }>({
    queryKey: ["/products", { vendorId: user?.vendorId }],
    queryFn: () => apiFetch(`/products?vendorId=${user?.vendorId}`),
    enabled: !!user?.vendorId,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter">
        <h1 className="text-3xl font-serif font-bold text-primary">My Products</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      </div>
    );
  }

  const products = data?.products || [];

  return (
    <div className="space-y-6 page-enter">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-serif font-bold text-primary">My Products</h1>
          <p className="text-muted-foreground mt-1">Manage your catalog and inventory</p>
        </div>
        <Button 
          className="gap-2" 
          onClick={() => setShowAdd(true)}
          disabled={!isApproved}
        >
          {isApproved ? <Plus size={16} /> : <Lock size={16} />} 
          Add Product
        </Button>
      </div>

      {!isApproved && !isLoadingVendor && (
        <Alert variant="destructive" className="bg-amber-50 border-amber-200 text-amber-800">
          <AlertCircle className="h-4 w-4 stroke-amber-800" />
          <AlertTitle className="font-serif font-bold">Account Pending Approval</AlertTitle>
          <AlertDescription>
            Your vendor account is currently pending approval by the administrator. You will be able to add products once your account has been reviewed and approved.
          </AlertDescription>
        </Alert>
      )}

      {products.length === 0 ? (
        <Card className="border-dashed bg-muted/50">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Package className="text-primary h-6 w-6" />
            </div>
            <h3 className="text-lg font-medium mb-1">No products found</h3>
            <p className="text-muted-foreground text-sm max-w-sm mb-4">
              You haven't listed any products yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {products.map(product => (
            <Card key={product.id} className="overflow-hidden border-border/50 hover:border-primary/30 transition-all duration-300">
              <div className="h-48 overflow-hidden bg-muted relative">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <Package size={40} className="opacity-20" />
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  <Badge variant={product.inStock ? "default" : "destructive"}>
                    {product.inStock ? "In Stock" : "Out of Stock"}
                  </Badge>
                </div>
              </div>

              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <Badge variant="outline" className="mb-2 capitalize text-xs">
                      {product.boxType} Box
                    </Badge>
                    <CardTitle className="text-lg">{product.name}</CardTitle>
                  </div>
                  <div className="font-bold text-primary">₹{product.price}</div>
                </div>
                <CardDescription className="line-clamp-2 mt-2 text-xs">
                  {product.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-2">
                <div className="flex items-center justify-between text-sm text-muted-foreground mt-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-1.5">
                    <Star size={14} className="text-amber-500 fill-amber-500" />
                    <span>{product.avgRating} ({product.reviewCount})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <TrendingUp size={14} />
                      <span>Qty: {product.stockQty}</span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteProduct(product.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {/* Add Product Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">Add New Product</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Product Name *</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Box Type *</Label>
                <Select value={form.boxType} onValueChange={v => setForm(f => ({ ...f, boxType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["beauty", "snacks", "books", "fitness", "home"].map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="e.g. skincare" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Price (₹) *</Label>
                <Input type="number" value={form.price || ""} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Stock Quantity *</Label>
                <Input type="number" value={form.stockQty || ""} onChange={e => setForm(f => ({ ...f, stockQty: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Image URL (Optional)</Label>
              <Input value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} placeholder="https://" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAddProduct} disabled={isSubmitting}>
              {isSubmitting ? "Adding..." : "Add Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
