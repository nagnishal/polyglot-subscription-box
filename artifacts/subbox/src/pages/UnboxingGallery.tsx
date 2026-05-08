import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, MessageCircle, Share2, Star } from "lucide-react";

// Mock data for unboxing gallery
const UNBOXING_POSTS = [
  {
    id: 1,
    customerName: "Sarah M.",
    boxType: "beauty",
    date: "2 days ago",
    image: "https://images.unsplash.com/photo-1512496015851-a1dc8a473fb4?q=80&w=600&auto=format&fit=crop",
    caption: "Absolutely loving this month's beauty curation! The new serum is to die for ✨ #PersonaBox #BeautyRoutine",
    likes: 124,
    comments: 12,
    rating: 5,
  },
  {
    id: 2,
    customerName: "Raj P.",
    boxType: "snacks",
    date: "5 days ago",
    image: "https://images.unsplash.com/photo-1599598425947-330026296b01?q=80&w=600&auto=format&fit=crop",
    caption: "Midnight cravings sorted! 🍿 The spicy trail mix is the best thing ever.",
    likes: 89,
    comments: 4,
    rating: 4,
  },
  {
    id: 3,
    customerName: "Priya K.",
    boxType: "books",
    date: "1 week ago",
    image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=600&auto=format&fit=crop",
    caption: "Cozy weekend sorted with my new mystery thriller from this month's book box! 📚☕️",
    likes: 210,
    comments: 34,
    rating: 5,
  },
  {
    id: 4,
    customerName: "Alex D.",
    boxType: "fitness",
    date: "2 weeks ago",
    image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=600&auto=format&fit=crop",
    caption: "New gym gear and protein snacks. The fitness box keeps me motivated! 💪",
    likes: 156,
    comments: 8,
    rating: 4,
  }
];

export default function UnboxingGallery() {
  return (
    <div className="page-enter space-y-8 max-w-5xl mx-auto">
      <div className="text-center space-y-3">
        <h1 className="text-4xl font-serif font-bold text-primary">Unboxing Gallery</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          See what our community is unboxing this month! Share your own PersonaBox experience using the hashtag <span className="font-medium text-foreground">#MyPersonaBox</span> to be featured.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {UNBOXING_POSTS.map((post) => (
          <Card key={post.id} className="overflow-hidden border-border/50 hover:border-primary/30 transition-colors duration-300">
            <div className="h-64 overflow-hidden relative group">
              <img 
                src={post.image} 
                alt="Unboxing" 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute top-3 left-3 flex gap-2">
                <Badge className="bg-background/80 backdrop-blur-md text-foreground hover:bg-background/90 capitalize border-none shadow-sm">
                  {post.boxType} Box
                </Badge>
              </div>
            </div>
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">{post.customerName}</p>
                  <p className="text-xs text-muted-foreground">{post.date}</p>
                </div>
                <div className="flex items-center text-amber-500">
                  <Star size={14} className="fill-amber-500" />
                  <span className="text-sm font-medium ml-1">{post.rating}.0</span>
                </div>
              </div>
              <p className="text-sm text-foreground/80 mb-4 line-clamp-2">
                "{post.caption}"
              </p>
              <div className="flex items-center gap-4 text-muted-foreground">
                <button className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors">
                  <Heart size={16} /> {post.likes}
                </button>
                <button className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors">
                  <MessageCircle size={16} /> {post.comments}
                </button>
                <div className="flex-1" />
                <button className="text-xs hover:text-primary transition-colors">
                  <Share2 size={16} />
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
