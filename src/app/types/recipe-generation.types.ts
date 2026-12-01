import { Ingredient } from './ingredient.types';
import { Cuisine, Diet, Recipe, TimeCategory } from './recipe.types';

/** Data sent to the n8n recipe-generation workflow. */
export interface GenerateRecipeRequest {
  ingredients: Ingredient[];
  servings: number;
  timeCategory: TimeCategory;
  cuisine: Cuisine;
  diet: Diet;
  helperCount: number;
}

/** Successful response returned by the recipe-generation queue. */
export interface GenerateRecipeResponse {
  recipes: Recipe[];
  quota: QuotaStatus;
}

/** Error details returned by the Firebase generation queue. */
export interface RecipeGenerationError {
  error?: {
    details?: string[];
    message?: string;
    quota?: QuotaStatus;
  };
}

/** Current usage and availability of the shared recipe quota. */
export interface QuotaStatus {
  date: string;
  perIpLimit: number;
  systemLimit: number;
  ipUsed: number;
  totalUsed: number;
  remainingRecipes: number;
  canGenerate: boolean;
  message: string;
}

/** Firebase record updated by the n8n generation workflow. */
export interface GenerationQueueRecord {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  recipes?: Recipe[];
  quota?: QuotaStatus;
  errorMessage?: string;
}

/** Quota counter stored for one anonymous demo user. */
export interface QuotaCounter {
  count?: number;
}

/** Daily quota counters keyed by their synthetic user identifiers. */
export type DailyQuota = Record<string, QuotaCounter>;
