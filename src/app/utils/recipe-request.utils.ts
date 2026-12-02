import { COOKING_TIME_OPTIONS, CUISINE_OPTIONS, DIET_OPTIONS } from '../data/preference-options';
import { Ingredient } from '../types/ingredient.types';
import { GenerateRecipeRequest } from '../types/recipe-generation.types';
import { RecipeDraftSnapshot, PreferenceOption } from '../types/preferences.types';
import { Cuisine, Diet, TimeCategory } from '../types/recipe.types';

const MINIMUM_INGREDIENT_COUNT = 2;
const MINIMUM_AMOUNT_PER_PORTION = 150;

/**
 * Returns preference labels that still require a valid selection.
 *
 * @param draft - Current recipe draft values.
 * @returns Missing preference labels in display order.
 */
export function getMissingPreferences(draft: RecipeDraftSnapshot): string[] {
  const checks: Array<[boolean, string]> = [
    [!hasOption(COOKING_TIME_OPTIONS, draft.cookingTime), 'Cooking time'],
    [!hasOption(CUISINE_OPTIONS, draft.cuisine), 'Cuisine'],
    [!hasOption(DIET_OPTIONS, draft.diet), 'Diet preferences'],
  ];
  return checks.filter(([missing]) => missing).map(([, label]) => label);
}

/**
 * Validates counters, selections and ingredient quantities.
 *
 * @param draft - Current recipe draft values.
 * @returns Whether the draft can be sent for generation.
 */
export function isValidRecipeDraft(draft: RecipeDraftSnapshot): boolean {
  return (
    hasValidCounters(draft) &&
    getMissingPreferences(draft).length === 0 &&
    hasValidIngredients(draft.ingredients, draft.servings)
  );
}

/**
 * Converts a validated draft into the backend request format.
 *
 * @param draft - Validated recipe draft values.
 * @returns Request accepted by the recipe-generation service.
 */
export function buildGenerationRequest(draft: RecipeDraftSnapshot): GenerateRecipeRequest {
  return {
    ingredients: draft.ingredients,
    servings: draft.servings,
    helperCount: draft.helperCount,
    timeCategory: resolveTimeCategory(draft.cookingTime),
    cuisine: draft.cuisine.toLowerCase() as Cuisine,
    diet: resolveDiet(draft.diet),
  };
}

/**
 * Formats labels using natural English conjunctions.
 *
 * @param values - Labels to combine.
 * @returns A comma-separated list with a final `and`.
 */
export function formatList(values: string[]): string {
  if (values.length <= 1) return values[0] ?? '';
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(', ')} and ${values.at(-1)}`;
}

/** Checks whether a selectable value exists in an option collection. */
function hasOption(options: readonly PreferenceOption[], value: string): boolean {
  return options.some((option) => option.label === value);
}

/** Checks whether the portion and helper counters are supported. */
function hasValidCounters(draft: RecipeDraftSnapshot): boolean {
  return (
    Number.isInteger(draft.servings) &&
    draft.servings >= 1 &&
    Number.isInteger(draft.helperCount) &&
    draft.helperCount >= 1
  );
}

/** Checks ingredient fields and their total comparable amount. */
function hasValidIngredients(ingredients: Ingredient[], servings: number): boolean {
  if (ingredients.length < MINIMUM_INGREDIENT_COUNT || !ingredients.every(isIngredientValid)) {
    return false;
  }
  const total = ingredients.reduce((sum, item) => sum + getIngredientAmount(item), 0);
  return total >= servings * MINIMUM_AMOUNT_PER_PORTION;
}

/** Checks the required values of one ingredient. */
function isIngredientValid(ingredient: Ingredient): boolean {
  return (
    Boolean(ingredient.name.trim()) &&
    Number.isFinite(ingredient.quantity) &&
    ingredient.quantity > 0
  );
}

/** Converts an ingredient quantity to a comparable amount. */
function getIngredientAmount(ingredient: Ingredient): number {
  if (ingredient.unit === 'piece') return ingredient.quantity * 100;
  return ingredient.unit === 'gram' || ingredient.unit === 'ml' ? ingredient.quantity : Number.NaN;
}

/** Converts a displayed time label to its API value. */
function resolveTimeCategory(cookingTime: string): TimeCategory {
  return cookingTime === 'Complex' ? 'elaborate' : (cookingTime.toLowerCase() as TimeCategory);
}

/** Converts a displayed diet label to its API value. */
function resolveDiet(diet: string): Diet {
  return diet === 'No preferences' ? 'none' : (diet.toLowerCase() as Diet);
}
