import { useState, useEffect } from "react";
import {
  useGetQuestionnaire, getGetQuestionnaireQueryKey,
  useUpsertPreferences, useGetPreferences, getGetPreferencesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, ChevronRight, Sparkles, Package, Loader2, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";

const BOX_TYPES = ["beauty", "snacks", "books", "fitness", "home"] as const;
type BoxType = typeof BOX_TYPES[number];

const BOX_META: Record<BoxType, { emoji: string; color: string; description: string }> = {
  beauty: { emoji: "💄", color: "bg-pink-100 text-pink-700 border-pink-300 dark:bg-pink-950/40 dark:text-pink-300", description: "Skincare, cosmetics & wellness" },
  snacks: { emoji: "🍿", color: "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300", description: "Indian & global treats" },
  books: { emoji: "📚", color: "bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300", description: "Fiction, non-fiction & more" },
  fitness: { emoji: "💪", color: "bg-green-100 text-green-700 border-green-300 dark:bg-green-950/40 dark:text-green-300", description: "Gear, supplements & accessories" },
  home: { emoji: "🏠", color: "bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-950/40 dark:text-purple-300", description: "Décor, kitchen & lifestyle" },
};

function apiFetch(path: string, opts?: RequestInit) {
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
  return fetch(`${BASE}/api${path}`, { credentials: "include", ...opts }).then(r => {
    if (!r.ok) throw new Error("Failed");
    return r.json();
  });
}

function QuizForm({ boxType, customerId, onSaved }: { boxType: BoxType; customerId: number; onSaved: (answers: Record<string, unknown>) => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();

  const prefsQuery = useGetPreferences(customerId, { query: { queryKey: getGetPreferencesQueryKey(customerId) } });
  // The API returns a single preference object per customer; boxType is stored inside it
  const existingPrefs = (prefsQuery.data as any)?.boxType === boxType ? prefsQuery.data : null;

  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [hasInitialized, setHasInitialized] = useState(false);

  // Initialize with existing answers once loaded
  useEffect(() => {
    if (existingPrefs?.answers && !hasInitialized) {
      setAnswers(existingPrefs.answers);
      setHasInitialized(true);
    }
  }, [existingPrefs, hasInitialized]);

  const questionnaire = useGetQuestionnaire(boxType, { query: { queryKey: getGetQuestionnaireQueryKey(boxType) } });
  const upsert = useUpsertPreferences();

  const fields = questionnaire.data?.fields ?? [];
  const setValue = (key: string, value: unknown) => setAnswers(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    await upsert.mutateAsync({ customerId, data: { boxType, answers } });
    await qc.invalidateQueries({ queryKey: getGetPreferencesQueryKey(customerId) });
    toast({ title: "Preferences saved!", description: `Your ${boxType} preferences have been recorded.` });
    onSaved(answers);
  };

  if (questionnaire.isLoading) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-serif font-semibold">{questionnaire.data?.title}</h2>
      {fields.map((field: { key: string; label: string; type: string; options?: string[]; required: boolean }) => (
        <div key={field.key} className="space-y-2">
          <Label htmlFor={field.key}>
            {field.label}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </Label>

          {field.type === "text" && (
            <Input
              id={field.key}
              value={(answers[field.key] as string) ?? ""}
              onChange={e => setValue(field.key, e.target.value)}
              placeholder={`Enter your ${field.label.toLowerCase()}`}
              data-testid={`input-${field.key}`}
            />
          )}

          {field.type === "select" && (
            <div className="flex flex-wrap gap-2">
              {(field.options ?? []).map(opt => (
                <button
                  key={opt} type="button"
                  onClick={() => setValue(field.key, opt)}
                  className={`px-3 py-1.5 text-sm rounded-full border transition-all ${answers[field.key] === opt
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  data-testid={`option-${field.key}-${opt}`}
                >{opt}</button>
              ))}
            </div>
          )}

          {field.type === "multiselect" && (
            <div className="flex flex-wrap gap-2">
              {(field.options ?? []).map(opt => {
                const selected = Array.isArray(answers[field.key]) && (answers[field.key] as string[]).includes(opt);
                return (
                  <button
                    key={opt} type="button"
                    onClick={() => {
                      const current = (answers[field.key] as string[]) ?? [];
                      setValue(field.key, selected ? current.filter(v => v !== opt) : [...current, opt]);
                    }}
                    className={`px-3 py-1.5 text-sm rounded-full border transition-all ${selected ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/50 hover:bg-muted/50"
                      }`}
                    data-testid={`option-multi-${field.key}-${opt}`}
                  >{opt}</button>
                );
              })}
            </div>
          )}

          {field.type === "boolean" && (
            <div className="flex gap-2">
              {["Yes", "No"].map(opt => (
                <button
                  key={opt} type="button"
                  onClick={() => setValue(field.key, opt === "Yes")}
                  className={`px-4 py-1.5 text-sm rounded-full border transition-all ${answers[field.key] === (opt === "Yes")
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:border-primary/50"
                    }`}
                  data-testid={`option-bool-${field.key}-${opt}`}
                >{opt}</button>
              ))}
            </div>
          )}

          {field.type === "range" && (
            <div className="space-y-1">
              <input
                type="range" min={1} max={5} step={1}
                value={(answers[field.key] as number) ?? 3}
                onChange={e => setValue(field.key, Number(e.target.value))}
                className="w-full accent-primary"
                data-testid={`range-${field.key}`}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Safe & Familiar</span>
                <span className="font-medium text-primary">Level {(answers[field.key] as number) ?? 3}</span>
                <span>Very Adventurous</span>
              </div>
            </div>
          )}
        </div>
      ))}

      <Button onClick={handleSubmit} disabled={upsert.isPending} className="w-full" data-testid="button-save-preferences">
        {upsert.isPending ? "Saving..." : "Save & Continue"}
        <ChevronRight size={16} className="ml-1" />
      </Button>
    </div>
  );
}

export default function Quiz() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const customerId = user?.customerId ?? 0;

  const [selectedBox, setSelectedBox] = useState<BoxType | null>(null);
  const [savedAnswers, setSavedAnswers] = useState<Record<BoxType, Record<string, unknown>>>({} as any);
  const [completedBoxes, setCompletedBoxes] = useState<BoxType[]>([]);

  const [phase, setPhase] = useState<"quiz" | "select-category" | "creating" | "done">("quiz");
  const [chosenCategory, setChosenCategory] = useState<BoxType | null>(null);
  const [createdBox, setCreatedBox] = useState<any>(null);

  const prefsQuery = useGetPreferences(customerId, { query: { queryKey: getGetPreferencesQueryKey(customerId), enabled: !!customerId } });
  const pastPreferences = prefsQuery.data ? [(prefsQuery.data as any)] : [];

  const handleQuizSaved = (boxType: BoxType, answers: Record<string, unknown>) => {
    setSavedAnswers(prev => ({ ...prev, [boxType]: answers }));
    if (!completedBoxes.includes(boxType)) {
      setCompletedBoxes(prev => [...prev, boxType]);
    }
    setSelectedBox(null);
  };

  const handleCreateBox = async () => {
    if (!chosenCategory || !customerId) return;
    setPhase("creating");

    try {
      const allAnswers = Object.values(savedAnswers).reduce((acc, a) => ({ ...acc, ...a }), {});
      const result = await apiFetch(`/customers/${customerId}/curate-box`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boxType: chosenCategory, answers: allAnswers }),
      });
      setCreatedBox(result);
      setPhase("done");
      toast({ title: "🎉 Your box has been created!", description: "TensorFlow picked your top 3 products!" });
    } catch {
      toast({ title: "Could not create box", variant: "destructive" });
      setPhase("select-category");
    }
  };

  // ── Done screen ──────────────────────────────────────────────────────────
  if (phase === "done" && createdBox) {
    return (
      <div className="page-enter space-y-8 max-w-2xl mx-auto">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
            <CheckCircle size={32} className="text-green-500" />
          </div>
          <h1 className="text-3xl font-serif font-bold">Your Box is Ready! 🎉</h1>
          <p className="text-muted-foreground">
            Our TensorFlow engine analysed your quiz answers and curated 3 perfect products for your <span className="font-semibold capitalize text-primary">{createdBox.box.boxType}</span> box.
          </p>
        </div>

        <Card className="overflow-hidden border-primary/30">
          <div className="bg-primary/5 px-5 py-3 border-b border-border flex items-center justify-between">
            <p className="font-semibold flex items-center gap-2">
              <Sparkles size={15} className="text-primary" /> TF-Curated Products
            </p>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{createdBox.box.modelVersion}</span>
          </div>
          <div className="divide-y divide-border">
            {createdBox.box.products.map((p: any, i: number) => (
              <div key={p.id} className="flex items-center gap-4 px-5 py-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                  #{i + 1}
                </div>
                <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <Package size={16} className="text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{p.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{p.category} · ₹{p.price}</p>
                </div>
                <CheckCircle size={16} className="text-green-500 flex-shrink-0" />
              </div>
            ))}
          </div>
          <div className="bg-muted/30 px-5 py-3 border-t border-border text-xs text-muted-foreground">
            Ships on {new Date(createdBox.box.shipDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </div>
        </Card>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => { setPhase("quiz"); setCompletedBoxes([]); setSavedAnswers({} as any); }}>
            Retake Quiz
          </Button>
          <Button className="flex-1 gap-2" onClick={() => navigate("/subscriptions")}>
            View My Subscription <ArrowRight size={15} />
          </Button>
        </div>
      </div>
    );
  }

  // ── Category selection screen ────────────────────────────────────────────
  if (phase === "select-category" || phase === "creating") {
    return (
      <div className="page-enter space-y-8 max-w-2xl mx-auto">
        <div>
          <h1 className="text-3xl font-serif font-bold">Choose Your Box Category</h1>
          <p className="text-muted-foreground mt-1">
            Which category should TensorFlow use to curate your 3 products?
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BOX_TYPES.map(bt => (
            <button
              key={bt}
              onClick={() => setChosenCategory(bt)}
              className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${chosenCategory === bt
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40 hover:bg-muted/30"
                }`}
              data-testid={`button-category-${bt}`}
            >
              <span className="text-3xl">{BOX_META[bt].emoji}</span>
              <div>
                <p className="font-semibold capitalize">{bt}</p>
                <p className="text-xs text-muted-foreground">{BOX_META[bt].description}</p>
              </div>
              {chosenCategory === bt && <CheckCircle size={18} className="text-primary ml-auto flex-shrink-0" />}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setPhase("quiz")}>← Back to Quizzes</Button>
          <Button
            className="flex-1 gap-2"
            disabled={!chosenCategory || phase === "creating"}
            onClick={handleCreateBox}
          >
            {phase === "creating" ? (
              <><Loader2 size={15} className="animate-spin" /> TensorFlow is curating your box...</>
            ) : (
              <><Sparkles size={15} /> Create My Subscription Box</>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // ── Main quiz phase ──────────────────────────────────────────────────────
  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Preference Quiz</h1>
        <p className="text-muted-foreground mt-1">
          Complete each category quiz so our TensorFlow engine can perfectly curate your subscription box.
        </p>
      </div>

      {/* Progress: completed categories */}
      {completedBoxes.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium">Completed:</span>
          {completedBoxes.map(bt => (
            <span key={bt} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${BOX_META[bt].color}`}>
              {BOX_META[bt].emoji} <span className="capitalize">{bt}</span> <CheckCircle size={11} />
            </span>
          ))}
        </div>
      )}

      {/* Box type selector */}
      <div>
        <p className="text-sm font-medium text-muted-foreground mb-3">Choose a category to fill out:</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {BOX_TYPES.map(bt => (
            <button
              key={bt}
              onClick={() => setSelectedBox(bt)}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-center transition-all ${selectedBox === bt
                  ? "border-primary bg-primary/5 shadow-sm"
                  : completedBoxes.includes(bt)
                    ? `${BOX_META[bt].color} shadow-sm`
                    : "border-border hover:border-primary/40 hover:bg-muted/30"
                }`}
              data-testid={`button-box-type-${bt}`}
            >
              <span className="text-2xl">{BOX_META[bt].emoji}</span>
              <span className="text-xs font-medium capitalize">{bt}</span>
              {completedBoxes.includes(bt) && <CheckCircle size={12} className="text-current opacity-70" />}
            </button>
          ))}
        </div>
      </div>

      {/* Quiz form area */}
      {selectedBox ? (
        completedBoxes.includes(selectedBox) && savedAnswers[selectedBox] ? (
          <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
            <CardContent className="py-8 text-center">
              <CheckCircle size={40} className="mx-auto mb-3 text-green-500" />
              <p className="font-semibold text-lg capitalize">{selectedBox} preferences saved!</p>
              <p className="text-sm text-muted-foreground mt-1">Select another category or create your box below.</p>
              <Button variant="outline" className="mt-4" onClick={() => setSavedAnswers(prev => { const n = { ...prev }; delete (n as any)[selectedBox]; return n; })}>
                Redo This Quiz
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <QuizForm
                boxType={selectedBox}
                customerId={customerId}
                onSaved={(answers) => handleQuizSaved(selectedBox, answers)}
              />
            </CardContent>
          </Card>
        )
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Package size={40} className="mx-auto mb-3 text-muted-foreground opacity-30" />
            <p className="text-muted-foreground">Select a category above to start the quiz.</p>
          </CardContent>
        </Card>
      )}

      {/* Create box CTA once at least one quiz is done */}
      {completedBoxes.length >= 1 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-semibold flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                Ready to create your box?
              </p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {completedBoxes.length === BOX_TYPES.length
                  ? "All quizzes complete! TF will use all your answers."
                  : `${completedBoxes.length}/${BOX_TYPES.length} quizzes done — you can create now or complete more.`}
              </p>
            </div>
            <Button
              className="gap-2 shrink-0"
              onClick={() => { setChosenCategory(null); setPhase("select-category"); }}
            >
              <Sparkles size={15} /> Create My Subscription Box
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Past Quiz Data */}
      {pastPreferences.length > 0 && (
        <div className="mt-12 space-y-4">
          <h2 className="text-2xl font-serif font-bold pt-4 border-t border-border">Your Past Quiz Data</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pastPreferences.map((pref: any) => (
              <Card key={pref.boxType} className="overflow-hidden border-border shadow-sm">
                <div className={`px-4 py-3 border-b border-border flex items-center justify-between ${BOX_META[pref.boxType as BoxType]?.color}`}>
                  <span className="font-semibold capitalize flex items-center gap-2">
                    {BOX_META[pref.boxType as BoxType]?.emoji} {pref.boxType} Preferences
                  </span>
                  <span className="text-xs font-medium bg-background/50 px-2 py-1 rounded-md">
                    {new Date(pref.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <CardContent className="p-4 space-y-2">
                  {Object.entries(pref.answers || {}).map(([key, val]) => (
                    <div key={key} className="flex justify-between items-start text-sm py-1 border-b border-border/50 last:border-0">
                      <span className="text-muted-foreground capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="font-medium text-right max-w-[60%]">
                        {Array.isArray(val) ? val.join(", ") : String(val)}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
