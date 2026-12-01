import { Injectable, signal } from '@angular/core';
import { Ingredient } from '../types/ingredient.types';

@Injectable({ providedIn: 'root' })
export class RecipeDraftService {
  readonly ingredients = signal<Ingredient[]>([]);
  readonly portions = signal(2);
  readonly cooks = signal(1);
  readonly cookingTime = signal('');
  readonly cuisine = signal('');
  readonly diet = signal('');

  /**
   * Resets all recipe draft fields to their initial values.
   *
   * @returns Nothing.
   */
  reset(): void {
    this.ingredients.set([]);
    this.portions.set(2);
    this.cooks.set(1);
    this.cookingTime.set('');
    this.cuisine.set('');
    this.diet.set('');
  }
}
