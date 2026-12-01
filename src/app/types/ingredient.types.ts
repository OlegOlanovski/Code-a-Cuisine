/** Ingredient entered by the user while preparing a recipe request. */
export interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
}

/** Multiplier and suffix used to format a recipe ingredient amount. */
export interface IngredientUnitConversion {
  multiplier: number;
  suffix: string;
}
