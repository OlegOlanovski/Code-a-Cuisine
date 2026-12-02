import { Ingredient } from './ingredient.types';

/** One selectable value displayed in a preference group. */
export interface PreferenceOption {
  label: string;
  description?: string;
}

/** Icons supported by the shared preference selector. */
export type PreferenceIcon = 'time' | 'cuisine' | 'diet';

/** Current values required to validate and build a generation request. */
export interface RecipeDraftSnapshot {
  ingredients: Ingredient[];
  servings: number;
  helperCount: number;
  cookingTime: string;
  cuisine: string;
  diet: string;
}

/** Text and navigation displayed by the shared error dialog. */
export interface ErrorDialogConfig {
  title: string;
  description: string;
  actionLabel: string;
  actionRoute: string | null;
}
