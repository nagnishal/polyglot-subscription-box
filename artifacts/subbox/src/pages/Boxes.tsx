import { useState } from "react";
import { useListBoxes, getListBoxesQueryKey, useGetBox, getGetBoxQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Package, Star, Truck, CheckCircle, Clock } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const STATUS_META: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  upcoming: { label: "Upcoming", icon: Clock, color: "text-blue-500" },
  shipped: { label: "Shipped", icon: Truck, color: "text-amber-500" },
  delivered: { label: "Delivered", icon: CheckCircle, color: "text-green-500" },
  rated: { label: "Rated", icon: Star, color: "text-primary" },
};

const BOX_GRADIENTS: Record<string, string> = {
  beauty: "from-pink-100 to-rose-50 dark:from-pink-950/40 dark:to-rose-950/20",
  snacks: "from-amber-100 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/20",
  books: "from-blue-100 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/20",
  fitness: "from-green-100 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/20",
  home: "from-purple-100 to-violet-50 dark:from-purple-950/40 dark:to-violet-950/20",
};

function BoxDetail({ boxId, open, onClose }: { boxId: number; open: boolean; onClose: () => void }) {
  const box = useGetBox(boxId, { query: { enabled: open && !!boxId, queryKey: getGetBoxQueryKey(boxId) } });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif capitalize">
            {box.data?.boxType} Box — {box.data?.shipDate ? new Date(box.data.shipDate).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : ""}
          </DialogTitle>
        </DialogHeader>
        {box.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-4 text-sm text-muted-foreground">
              <span>{box.data?.productCount} products</span>
              <span>Value: ${box.data?.totalValue?.toFixed(2)}</span>
              {box.data?.trackingNumber && <span>Tracking: {box.data.trackingNumber}</span>}
            </div>
            {box.data?.products && box.data.products.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Products in this box</p>
                {box.data.products.map(p => (
                  <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
                    <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center">
                      <Package size={14} className="text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.category}</p>
                    </div>
                    <p className="text-sm font-medium">${p.price.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">Products will be revealed when your box ships.</p>
            )}
            {box.data?.rating && (
              <div className="flex items-center gap-1 pt-2">
                <p className="text-sm text-muted-foreground">Your rating:</p>
                <div className="flex">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={14} className={s <= Math.round(box.data!.rating!) ? "fill-amber-400 text-amber-400" : "text-muted-foreground"} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Boxes() {
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const [selectedBox, setSelectedBox] = useState<number | null>(null);
  const boxes = useListBoxes(
    { customerId },
    { query: { enabled: customerId > 0, queryKey: getListBoxesQueryKey({ customerId }) } }
  );

  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Box History</h1>
        <p className="text-muted-foreground mt-1">Your curated collection, past and present.</p>
      </div>

      {boxes.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : boxes.data?.boxes.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <Package size={48} className="mx-auto mb-4 text-muted-foreground opacity-30" />
            <p className="font-medium text-lg">No boxes yet</p>
            <p className="text-sm text-muted-foreground mt-2">Your first box will appear here once it ships.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {boxes.data?.boxes.map(box => {
            const meta = STATUS_META[box.status] ?? STATUS_META.upcoming;
            const gradient = BOX_GRADIENTS[box.boxType] ?? BOX_GRADIENTS.home;
            return (
              <Card
                key={box.id}
                className="stagger-child cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5"
                onClick={() => setSelectedBox(box.id)}
                data-testid={`card-box-${box.id}`}
              >
                <div className={`h-28 rounded-t-xl bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                  <Package size={36} className="text-primary/40" />
                </div>
                <CardContent className="pt-4 pb-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold capitalize font-serif">{box.boxType} Box</p>
                    <Badge variant="outline" className={`text-xs flex items-center gap-1 ${meta.color}`}>
                      <meta.icon size={10} />
                      {meta.label}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date(box.shipDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                  </p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{box.productCount} products</span>
                    <span>${box.totalValue.toFixed(2)} value</span>
                  </div>
                  {box.rating && (
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map(s => (
                        <Star key={s} size={11} className={s <= Math.round(box.rating!) ? "fill-amber-400 text-amber-400" : "text-muted-foreground"} />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {selectedBox !== null && (
        <BoxDetail boxId={selectedBox} open={true} onClose={() => setSelectedBox(null)} />
      )}
    </div>
  );
}
