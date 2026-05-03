import { useState } from "react";
import {
  useGetRecommendations, getGetRecommendationsQueryKey,
  useGetTrendingProducts, getGetTrendingProductsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Star, TrendingUp, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const BOX_TYPES = ["all", "beauty", "snacks", "books", "fitness", "home"] as const;

function ProductCard({ name, description, category, boxType, price, avgRating, reviewCount, reason, score }: {
  name: string; description: string; category: string; boxType: string; price: number;
  avgRating: number; reviewCount: number; reason?: string; score?: number;
}) {
  const gradient: Record<string, string> = {
    beauty: "from-pink-50 to-rose-50 dark:from-pink-950/30 dark:to-rose-950/20",
    snacks: "from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20",
    books: "from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20",
    fitness: "from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/20",
    home: "from-purple-50 to-violet-50 dark:from-purple-950/30 dark:to-violet-950/20",
  };

  return (
    <Card className="stagger-child hover:shadow-md transition-all hover:-translate-y-0.5 overflow-hidden">
      <div className={`h-20 bg-gradient-to-br ${gradient[boxType] ?? "from-muted to-muted/50"} flex items-center justify-center`}>
        <Package size={28} className="text-primary/30" />
      </div>
      <CardContent className="pt-3 pb-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-sm leading-tight">{name}</p>
          <Badge variant="outline" className="capitalize text-xs flex-shrink-0">{boxType}</Badge>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2">{description}</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Star size={11} className="fill-amber-400 text-amber-400" />
            <span className="text-xs font-medium">{avgRating > 0 ? avgRating.toFixed(1) : "New"}</span>
            {reviewCount > 0 && <span className="text-xs text-muted-foreground">({reviewCount})</span>}
          </div>
          <span className="text-sm font-bold">${price.toFixed(2)}</span>
        </div>
        {reason && (
          <p className="text-xs text-primary bg-primary/8 rounded-md px-2 py-1 flex items-center gap-1">
            <Sparkles size={10} />
            {reason}
          </p>
        )}
        {score !== undefined && (
          <div className="flex items-center gap-1.5">
            <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.min(100, (score / 5) * 100)}%` }} />
            </div>
            <span className="text-xs text-muted-foreground">{score}/5</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Recommendations() {
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const [filter, setFilter] = useState<string>("all");

  const recs = useGetRecommendations(
    customerId,
    { boxType: filter !== "all" ? filter : undefined, limit: 12 },
    { query: { enabled: customerId > 0, queryKey: getGetRecommendationsQueryKey(customerId, { boxType: filter !== "all" ? filter : undefined, limit: 12 }) } }
  );

  const trending = useGetTrendingProducts(
    { boxType: filter !== "all" ? filter : undefined, limit: 8 },
    { query: { queryKey: getGetTrendingProductsQueryKey({ boxType: filter !== "all" ? filter : undefined, limit: 8 }) } }
  );

  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Recommendations</h1>
        <p className="text-muted-foreground mt-1">Personalized picks based on your past boxes, ratings, and preferences.</p>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {BOX_TYPES.map(bt => (
          <button
            key={bt}
            onClick={() => setFilter(bt)}
            className={`px-4 py-1.5 text-sm rounded-full border capitalize transition-all ${
              filter === bt ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/40"
            }`}
            data-testid={`filter-${bt}`}
          >
            {bt}
          </button>
        ))}
      </div>

      {/* Personalized */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles size={18} className="text-primary" />
          <h2 className="text-xl font-serif font-semibold">Curated for You</h2>
          {recs.data?.modelVersion && (
            <Badge variant="outline" className="text-xs text-muted-foreground">AI-powered</Badge>
          )}
        </div>

        {recs.isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
          </div>
        ) : recs.data?.recommendations.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Sparkles size={40} className="mx-auto mb-3 text-muted-foreground opacity-30" />
              <p className="font-medium">Complete the preference quiz to unlock personalized recommendations.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {recs.data?.recommendations.map(r => (
              <ProductCard
                key={r.product.id}
                {...r.product}
                price={Number(r.product.price)}
                reason={r.reason}
                score={r.score}
              />
            ))}
          </div>
        )}
      </div>

      {/* Trending */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={18} className="text-accent" />
          <h2 className="text-xl font-serif font-semibold">Trending Now</h2>
        </div>

        {trending.isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {trending.data?.map(p => (
              <ProductCard
                key={p.id}
                {...p}
                price={Number(p.price)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
