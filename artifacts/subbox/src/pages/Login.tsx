import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { LandingAnimation } from "@/components/LandingAnimation";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Eye, EyeOff, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showAnimation, setShowAnimation] = useState(true);

  // Check if we already showed it this session so it doesn't get annoying
  useEffect(() => {
    if (sessionStorage.getItem("landingShown")) {
      setShowAnimation(false);
    }
  }, []);

  const handleAnimationComplete = () => {
    sessionStorage.setItem("landingShown", "true");
    setShowAnimation(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === "admin" ? "/vendor" : user.role === "vendor" ? "/vendor-dashboard" : "/");
    } catch (err: unknown) {
      toast({
        title: "Login failed",
        description: err instanceof Error ? err.message : "Invalid credentials",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {showAnimation && <LandingAnimation onComplete={handleAnimationComplete} />}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: showAnimation ? 0 : 1, scale: showAnimation ? 0.95 : 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="min-h-screen bg-background flex flex-col p-4 relative"
      >
        {/* Top Left Logo */}
        <div className="absolute top-6 left-6 flex items-center gap-3">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
            <Package size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-primary italic leading-none">PersonaBox</h1>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md">
            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl font-serif text-center">Sign in to your account</CardTitle>
                <p className="text-center text-sm text-muted-foreground mt-1">Curated for you</p>
              </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@gmail.com"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      className="pl-9"
                      required
                      data-testid="input-email"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPw ? "text" : "password"}
                      placeholder="Your password"
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      className="pl-9 pr-9"
                      required
                      data-testid="input-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={loading} data-testid="button-login">
                  {loading ? "Signing in…" : "Sign In"}
                </Button>
              </form>

              {/* Quick Demo Logins */}
              <div className="mt-5">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">Quick Demo Login</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {[
                    { label: "Admin", email: "admin@demo.com", color: "border-purple-300 hover:bg-purple-50 text-purple-700" },
                    { label: "Vendor", email: "vendor@demo.com", color: "border-amber-300 hover:bg-amber-50 text-amber-700" },
                    { label: "Customer", email: "customer@demo.com", color: "border-green-300 hover:bg-green-50 text-green-700" },
                  ].map(({ label, email, color }) => (
                    <button
                      key={label}
                      type="button"
                      className={`rounded-lg border-2 py-2 px-1 text-xs font-semibold transition-all ${color}`}
                      onClick={async () => {
                        setLoading(true);
                        try {
                          const user = await login(email, "demo1234");
                          navigate(user.role === "admin" ? "/vendor" : user.role === "vendor" ? "/vendor-dashboard" : "/");
                        } catch (err: any) {
                          toast({ title: "Demo login failed", description: err instanceof Error ? err.message : String(err), variant: "destructive" });
                        } finally { setLoading(false); }
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-center text-xs text-muted-foreground mt-2">password: demo1234</p>
              </div>

              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Don't have an account?{" "}
                  <button
                    onClick={() => navigate("/register")}
                    className="text-primary font-medium hover:underline"
                    data-testid="link-register"
                  >
                    Create one
                  </button>
                </p>
              </div>

            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
    </>
  );
}
