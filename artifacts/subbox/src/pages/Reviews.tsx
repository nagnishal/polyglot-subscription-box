import { useState } from "react";
import { useListReviews, getListReviewsQueryKey, useCreateReview, useListBoxes, getListBoxesQueryKey, useListProducts, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Star, Plus, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(s => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          data-testid={`star-${s}`}
        >
          <Star
            size={24}
            className={`transition-colors ${s <= (hover || value) ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}
          />
        </button>
      ))}
    </div>
  );
}

export default function Reviews() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const [showDialog, setShowDialog] = useState(false);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [productId, setProductId] = useState("");
  const [boxId, setBoxId] = useState("");

  const reviews = useListReviews({}, { query: { queryKey: getListReviewsQueryKey({}) } });
  const boxes = useListBoxes({ customerId }, { query: { enabled: customerId > 0, queryKey: getListBoxesQueryKey({ customerId }) } });
  const products = useListProducts({}, { query: { queryKey: getListProductsQueryKey({}) } });
  const createReview = useCreateReview();

  const handleSubmit = async () => {
    if (!rating || !body || !productId || !boxId) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    await createReview.mutateAsync({ data: { customerId, productId: Number(productId), boxId: Number(boxId), rating, body } });
    await qc.invalidateQueries({ queryKey: getListReviewsQueryKey({}) });
    toast({ title: "Review submitted!", description: "Thank you for your feedback." });
    setShowDialog(false);
    setRating(0); setBody(""); setProductId(""); setBoxId("");
  };

  const avgRating = reviews.data?.reviews.length
    ? reviews.data.reviews.reduce((s, r) => s + r.rating, 0) / reviews.data.reviews.length
    : 0;

  return (
    <div className="page-enter space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold">Reviews</h1>
          <p className="text-muted-foreground mt-1">Community feedback on products from our subscribers.</p>
        </div>
        <Button onClick={() => setShowDialog(true)} className="gap-2" data-testid="button-write-review">
          <Plus size={16} />
          Write Review
        </Button>
      </div>

      {/* Stats */}
      {!reviews.isLoading && reviews.data && reviews.data.reviews.length > 0 && (
        <Card className="stagger-child">
          <CardContent className="pt-5 pb-5 flex items-center gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold">{avgRating.toFixed(1)}</p>
              <div className="flex justify-center mt-1">
                {[1,2,3,4,5].map(s => (
                  <Star key={s} size={13} className={s <= Math.round(avgRating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground"} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Average rating</p>
            </div>
            <div className="h-12 w-px bg-border" />
            <div>
              <p className="text-2xl font-bold">{reviews.data.total}</p>
              <p className="text-xs text-muted-foreground">Total reviews</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reviews List */}
      {reviews.isLoading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : reviews.data?.reviews.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <MessageSquare size={48} className="mx-auto mb-4 text-muted-foreground opacity-30" />
            <p className="font-medium text-lg">No reviews yet</p>
            <p className="text-sm text-muted-foreground mt-2">Be the first to share your thoughts on a product.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.data?.reviews.map(review => (
            <Card key={review.id} className="stagger-child" data-testid={`card-review-${review.id}`}>
              <CardContent className="pt-5 pb-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                      {review.customerName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{review.customerName}</p>
                      <p className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1,2,3,4,5].map(s => (
                      <Star key={s} size={12} className={s <= review.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"} />
                    ))}
                  </div>
                </div>
                <p className="font-medium text-sm text-primary">{review.productName}</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{review.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Review Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">Write a Review</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Product</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger data-testid="select-product">
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.data?.products.map(p => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>From which box?</Label>
              <Select value={boxId} onValueChange={setBoxId}>
                <SelectTrigger data-testid="select-box">
                  <SelectValue placeholder="Select a box" />
                </SelectTrigger>
                <SelectContent>
                  {boxes.data?.boxes.filter(b => b.status !== "upcoming").map(b => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.boxType} — {new Date(b.shipDate).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Your Rating</Label>
              <StarRating value={rating} onChange={setRating} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="review-body">Your Review</Label>
              <Textarea
                id="review-body"
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder="Share your honest thoughts..."
                rows={4}
                data-testid="textarea-review-body"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createReview.isPending} data-testid="button-submit-review">
              {createReview.isPending ? "Submitting..." : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
