"use client";

import { CheckCircle2, ChefHat, Clock, Plus, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown, Input } from "@/components/ui/Input";
import type { ChefRecipesOutput } from "@/lib/coaches/schemas";

const PRESET_PANTRIES = [
  ["Chicken breast", "Garlic", "Lemon", "Olive oil"],
  ["Eggs", "Spinach", "Feta", "Sourdough"],
  ["Salmon", "Soy sauce", "Ginger", "Jasmine rice"],
];

export function ChefStudio({
  onContextChange,
}: {
  onContextChange: (ctx: string) => void;
}) {
  const [ingredients, setIngredients] = useState<string[]>([
    "Chicken thighs",
    "Garlic",
    "Cherry tomatoes",
    "Basil",
  ]);
  const [newIngredient, setNewIngredient] = useState("");
  const [cuisine, setCuisine] = useState("Mediterranean");
  const [maxMinutes, setMaxMinutes] = useState("30");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ChefRecipesOutput | null>(null);
  const [activeRecipeIndex, setActiveRecipeIndex] = useState(0);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  function addIngredient() {
    const trimmed = newIngredient.trim();
    if (!trimmed) return;
    if (!ingredients.includes(trimmed)) {
      setIngredients((prev) => [...prev, trimmed]);
    }
    setNewIngredient("");
  }

  async function generateRecipes() {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "chef",
          mode: "recipes",
          input: {
            ingredients: ingredients.join(", "),
            cuisine,
            maxMinutes: Number(maxMinutes),
          },
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        data?: ChefRecipesOutput;
        error?: string;
      } | null;
      if (!response.ok || !payload?.data) {
        setError(payload?.error ?? "Could not generate recipes right now.");
        return;
      }
      setResult(payload.data);
      setActiveRecipeIndex(0);
      setCheckedSteps({});
      onContextChange(
        `Cuisine: ${cuisine}, Ingredients: ${ingredients.join(", ")}, Active recipe: ${payload.data.recipes[0]?.title ?? ""}`
      );
    } catch {
      setError("Network error while generating recipes.");
    } finally {
      setLoading(false);
    }
  }

  const activeRecipe = result?.recipes[activeRecipeIndex];

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Pantry &amp; Recipe Studio</h2>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_PANTRIES.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setIngredients(preset)}
                className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
              >
                {preset[0]} + {preset[1]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <label
            htmlFor="chef-ingredient-input"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            Ingredients on hand
          </label>
          <div className="flex gap-2">
            <Input
              id="chef-ingredient-input"
              value={newIngredient}
              onChange={(e) => setNewIngredient(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addIngredient();
                }
              }}
              placeholder="Add an ingredient (e.g., chickpeas, rosemary)..."
            />
            <Button variant="secondary" onClick={addIngredient}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {ingredients.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--badge-border)] bg-[var(--badge-bg)] px-3 py-1 text-xs font-medium text-[var(--badge-text)]"
              >
                {item}
                <button
                  type="button"
                  aria-label={`Remove ${item}`}
                  onClick={() =>
                    setIngredients((prev) => prev.filter((i) => i !== item))
                  }
                  className="hover:text-white"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="chef-cuisine"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Cuisine / Style
            </label>
            <Dropdown
              id="chef-cuisine"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
            >
              <option value="Any">Any Style</option>
              <option value="Mediterranean">Mediterranean</option>
              <option value="Asian">Asian Stir-Fry &amp; Bowls</option>
              <option value="High-Protein">High-Protein Prep</option>
              <option value="Vegetarian">Vegetarian</option>
              <option value="Comfort Classic">Comfort Classic</option>
            </Dropdown>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="chef-time"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Time Limit
            </label>
            <Dropdown
              id="chef-time"
              value={maxMinutes}
              onChange={(e) => setMaxMinutes(e.target.value)}
            >
              <option value="15">15 minutes (Quick)</option>
              <option value="30">30 minutes (Weeknight)</option>
              <option value="45">45+ minutes (Chef Mode)</option>
            </Dropdown>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm"
          >
            {error}
          </div>
        )}

        <Button
          variant="primary"
          size="md"
          onClick={generateRecipes}
          loading={loading}
          disabled={ingredients.length === 0}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Discover Recipes
        </Button>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {result.recipes.map((recipe, idx) => {
              const selected = idx === activeRecipeIndex;
              return (
                <button
                  key={recipe.title}
                  type="button"
                  onClick={() => {
                    setActiveRecipeIndex(idx);
                    onContextChange(`Active recipe: ${recipe.title}`);
                  }}
                  className={`rounded-lg border p-4 text-left transition ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--accent)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {recipe.cookTime}
                    </span>
                    <span>{recipe.difficulty}</span>
                  </div>
                  <p className="mt-1.5 font-display text-base font-bold text-[var(--text)]">
                    {recipe.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {recipe.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {activeRecipe && (
            <div className="nexora-card space-y-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <ChefHat className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold">
                    {activeRecipe.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2 py-0.5 text-xs font-medium text-[var(--badge-text)]">
                    {activeRecipe.cookTime}
                  </span>
                  <SaveCoachItemButton
                    coachSlug="chef"
                    itemType="recipe"
                    title={activeRecipe.title}
                    content={activeRecipe}
                    label="Save recipe"
                  />
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Ingredients
                </h4>
                <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
                  {activeRecipe.ingredients.map((ing) => (
                    <li
                      key={ing}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
                    >
                      {ing}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Cooking Instructions (Click step to check off)
                </h4>
                <ol className="space-y-2">
                  {activeRecipe.steps.map((step, idx) => {
                    const key = `${activeRecipe.title}-${idx}`;
                    const done = Boolean(checkedSteps[key]);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedSteps((prev) => ({
                              ...prev,
                              [key]: !done,
                            }))
                          }
                          className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left text-sm transition ${
                            done
                              ? "border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--text-muted)] line-through"
                              : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)] hover:border-[var(--border-hover)]"
                          }`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              done ? "text-[var(--success)]" : "text-[var(--accent)]"
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="mr-1.5 text-[var(--accent)]">
                              {idx + 1}.
                            </strong>
                            {step}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="rounded-lg border border-[var(--badge-border)] bg-[var(--badge-bg)] p-3.5 text-xs text-[var(--text)]">
                <strong className="text-[var(--badge-text)]">Chef Tip:</strong>{" "}
                {activeRecipe.chefTip}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
