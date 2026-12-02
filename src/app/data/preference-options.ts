import { CUISINES } from './cuisines';
import { Cuisine } from '../types/recipe.types';
import { PreferenceOption } from '../types/preferences.types';

const CUISINE_OPTION_ORDER: readonly Cuisine[] = [
  'german',
  'italian',
  'indian',
  'japanese',
  'gourmet',
  'fusion',
];

/** Cooking-time choices displayed on the preferences page. */
export const COOKING_TIME_OPTIONS: readonly PreferenceOption[] = [
  { label: 'Quick', description: 'up to 20min' },
  { label: 'Medium', description: '20-45min' },
  { label: 'Complex', description: 'over 45min' },
];

/** Cuisine choices derived from the shared cuisine metadata. */
export const CUISINE_OPTIONS: readonly PreferenceOption[] = CUISINE_OPTION_ORDER.map((slug) => ({
  label: CUISINES[slug].optionLabel,
}));

/** Dietary choices displayed on the preferences page. */
export const DIET_OPTIONS: readonly PreferenceOption[] = [
  { label: 'Vegetarian' },
  { label: 'Vegan' },
  { label: 'Keto' },
  { label: 'No preferences' },
];
