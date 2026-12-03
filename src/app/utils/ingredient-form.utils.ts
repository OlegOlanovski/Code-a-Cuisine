import { findCatalogIngredient, INGREDIENT_SUGGESTIONS } from '../data/ingredient-catalog';
import { Ingredient } from '../types/ingredient.types';

/** Returns up to three ingredient suggestions matching the entered prefix. */
export function filterIngredientSuggestions(value: string): string[] {
  const query = value.trim().toLocaleLowerCase();
  return query
    ? INGREDIENT_SUGGESTIONS.filter((item) => item.toLocaleLowerCase().startsWith(query)).slice(
        0,
        3,
      )
    : [];
}

/** Checks whether an ingredient contains only supported English characters. */
export function hasOnlyEnglishCharacters(value: string): boolean {
  const name = value.trim();
  return !name || /^[A-Za-z][A-Za-z '\u2019-]*$/.test(name);
}

/** Creates an ingredient when all form values are valid. */
export function createIngredient(
  name: string,
  quantity: number | null,
  unit: string,
): Ingredient | null {
  const catalogName = findCatalogIngredient(name.trim());
  return catalogName && quantity !== null && quantity > 0
    ? { name: catalogName, quantity, unit }
    : null;
}

/** Converts a stored ingredient unit to its display abbreviation. */
export function unitAbbreviation(unit: string): string {
  return unit === 'gram' ? 'g' : unit === 'piece' ? '' : unit;
}

/** Builds a singular or plural display label for an ingredient unit. */
export function unitLabel(unit: string, quantity: number | null): string {
  const isPlural = quantity !== null && quantity !== 1;
  if (unit === 'piece') return isPlural ? 'pieces' : 'piece';
  if (unit === 'gram') return isPlural ? 'grams' : 'gram';
  return unit;
}
