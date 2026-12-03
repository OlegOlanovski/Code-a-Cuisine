import { IngredientUnitConversion } from '../types/ingredient.types';
import { Recipe } from '../types/recipe.types';

const UNIT_CONVERSIONS: Readonly<Record<string, IngredientUnitConversion>> = {
  g: { multiplier: 1, suffix: 'g' },
  gram: { multiplier: 1, suffix: 'g' },
  grams: { multiplier: 1, suffix: 'g' },
  gramme: { multiplier: 1, suffix: 'g' },
  grammes: { multiplier: 1, suffix: 'g' },
  kg: { multiplier: 1000, suffix: 'g' },
  kilogram: { multiplier: 1000, suffix: 'g' },
  kilograms: { multiplier: 1000, suffix: 'g' },
  ml: { multiplier: 1, suffix: 'ml' },
  milliliter: { multiplier: 1, suffix: 'ml' },
  milliliters: { multiplier: 1, suffix: 'ml' },
  millilitre: { multiplier: 1, suffix: 'ml' },
  millilitres: { multiplier: 1, suffix: 'ml' },
  l: { multiplier: 1000, suffix: 'ml' },
  liter: { multiplier: 1000, suffix: 'ml' },
  litre: { multiplier: 1000, suffix: 'ml' },
  tbsp: { multiplier: 15, suffix: 'ml' },
  tablespoon: { multiplier: 15, suffix: 'ml' },
  tsp: { multiplier: 5, suffix: 'ml' },
  teaspoon: { multiplier: 5, suffix: 'ml' },
  piece: { multiplier: 1, suffix: ' piece' },
  pieces: { multiplier: 1, suffix: ' piece' },
  pc: { multiplier: 1, suffix: ' piece' },
  pcs: { multiplier: 1, suffix: ' piece' },
  stück: { multiplier: 1, suffix: ' piece' },
  stueck: { multiplier: 1, suffix: ' piece' },
  '': { multiplier: 1, suffix: ' piece' },
};

/** Formats an ingredient amount using the normalized display unit. */
export function formatIngredientAmount(amount: number | string | null, unit: string): string {
  if (amount === null) return '';
  const conversion = UNIT_CONVERSIONS[unit.trim().toLowerCase()];
  const value = Number(amount) * (conversion?.multiplier ?? 1);
  return `${formatNumber(value)}${conversion?.suffix ?? ''}`;
}

/** Returns unique chef numbers in ascending order. */
export function chefsUsed(recipe: Recipe): number[] {
  return [...new Set(recipe.directions.map((direction) => direction.chef))].sort(
    (first, second) => first - second,
  );
}

/** Resolves the icon path for a chef number. */
export function chefIcon(chef: number): string {
  return `/images/recipe-detail/chef-${Math.min(4, Math.max(1, chef))}.svg`;
}

/** Builds the human-readable diet label for a recipe. */
export function dietLabel(recipe: Recipe): string {
  return recipe.diet === 'none' ? 'No preferences' : capitalize(recipe.diet);
}

/** Builds the human-readable cooking-time category label. */
export function timeCategoryLabel(recipe: Recipe): string {
  return recipe.timeCategory === 'elaborate' ? 'Complex' : capitalize(recipe.timeCategory);
}

/** Builds the labels displayed on a recipe card. */
export function recipeTags(recipe: Recipe): string[] {
  const tags = recipe.diet === 'none' ? [] : [capitalize(recipe.diet)];
  return [...tags, capitalize(recipe.timeCategory)];
}

/** Uppercases the first character of a value. */
function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Rounds a number to at most two decimal places. */
function formatNumber(value: number): string {
  return Number.isFinite(value) ? Number(value.toFixed(2)).toString() : '';
}
