import { useState } from "react";
import {
  useGetQuestionnaire, getGetQuestionnaireQueryKey,
  useUpsertPreferences, useGetPreferences, getGetPreferencesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

const BOX_TYPES = ["beauty", "snacks", "books", "fitness", "home"] as const;
type BoxType = typeof BOX_TYPES[number];

const BOX_COLORS: Record<BoxType, string> = {
  beauty: "bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300",
  snacks: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  books: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300",
  fitness: "bg-green-100 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300",
  home: "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300",
};

function QuizForm({ boxType, customerId, onSaved }: { boxType: BoxType; customerId: number; onSaved: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  const questionnaire = useGetQuestionnaire(boxType, { query: { queryKey: getGetQuestionnaireQueryKey(boxType) } });
  const preferences = useGetPreferences(customerId, { query: { enabled: customerId > 0, queryKey: getGetPreferencesQueryKey(customerId) } });
  const upsert = useUpsertPreferences();

  const fields = questionnaire.data?.fields ?? [];

  const setValue = (key: string, value: unknown) => setAnswers(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    await upsert.mutateAsync({ customerId, data: { boxType, answers } });
    await qc.invalidateQueries({ queryKey: getGetPreferencesQueryKey(customerId) });
    toast({ title: "Preferences saved!", description: `Your ${boxType} box will be curated based on your answers.` });
    onSaved();
  };

  if (questionnaire.isLoading) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-serif font-semibold">{questionnaire.data?.title}</h2>
      {fields.map((field: {key: string; label: string; type: string; options: string[]; required: boolean}) => (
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
              {field.options.map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setValue(field.key, opt)}
                  className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                    answers[field.key] === opt
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:border-primary/50 hover:bg-muted/50"
                  }`}
                  data-testid={`option-${field.key}-${opt}`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {field.type === "multiselect" && (
            <div className="flex flex-wrap gap-2">
              {field.options.map(opt => {
                const selected = Array.isArray(answers[field.key]) && (answers[field.key] as string[]).includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      const current = (answers[field.key] as string[]) ?? [];
                      setValue(field.key, selected ? current.filter(v => v !== opt) : [...current, opt]);
                    }}
                    className={`px-3 py-1.5 text-sm rounded-full border transition-all ${
                      selected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border hover:border-primary/50 hover:bg-muted/50"
                    }`}
                    data-testid={`option-multi-${field.key}-${opt}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {field.type === "boolean" && (
            <div className="flex gap-2">
              {["Yes", "No"].map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setValue(field.key, opt === "Yes")}
                  className={`px-4 py-1.5 text-sm rounded-full border transition-all ${
                    answers[field.key] === (opt === "Yes")
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:border-primary/50"
                  }`}
                  data-testid={`option-bool-${field.key}-${opt}`}
                >
                  {opt}
                </button>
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
        {upsert.isPending ? "Saving..." : "Save Preferences"}
        <ChevronRight size={16} className="ml-1" />
      </Button>
    </div>
  );
}

export default function Quiz() {
  const { user } = useAuth();
  const customerId = user?.customerId ?? 0;
  const [selectedBox, setSelectedBox] = useState<BoxType | null>(null);
  const [saved, setSaved] = useState<BoxType | null>(null);

  return (
    <div className="page-enter space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Preference Quiz</h1>
        <p className="text-muted-foreground mt-1">Tell us about yourself so we can curate the perfect box. Your answers help our recommendation engine every month.</p>
      </div>

      {/* Box type selector */}
      <div>
        <p className="text-sm font-medium text-muted-foreground mb-3">Choose a box type to customize:</p>
        <div className="flex flex-wrap gap-2">
          {BOX_TYPES.map(bt => (
            <button
              key={bt}
              onClick={() => { setSelectedBox(bt); setSaved(null); }}
              className={`px-4 py-2 rounded-full text-sm font-medium border capitalize transition-all ${
                selectedBox === bt ? BOX_COLORS[bt] + " shadow-sm" : "border-border hover:border-primary/40"
              }`}
              data-testid={`button-box-type-${bt}`}
            >
              {bt}
              {saved === bt && <CheckCircle size={12} className="inline ml-1" />}
            </button>
          ))}
        </div>
      </div>

      {selectedBox ? (
        saved === selectedBox ? (
          <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
            <CardContent className="py-8 text-center">
              <CheckCircle size={40} className="mx-auto mb-3 text-green-500" />
              <p className="font-semibold text-lg capitalize">{selectedBox} preferences saved!</p>
              <p className="text-sm text-muted-foreground mt-1">Your recommendations will be updated for your next box.</p>
              <Button variant="outline" className="mt-4" onClick={() => setSaved(null)} data-testid="button-edit-again">
                Edit Again
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
              <QuizForm boxType={selectedBox} customerId={customerId} onSaved={() => setSaved(selectedBox)} />
            </CardContent>
          </Card>
        )
      ) : (
        <Card>
          <CardContent className="text-center py-16">
            <p className="text-muted-foreground">Select a box type above to start your preference quiz.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
