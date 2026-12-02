import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RecipesService } from '../../../services/recipes.service';
import { IngredientUnitConversion } from '../../../types/ingredient.types';
import { Recipe } from '../../../types/recipe.types';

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

@Component({
  selector: 'app-recipe-detail',
  imports: [RouterLink],
  templateUrl: './recipe-detail.html',
  styleUrls: ['./recipe-detail.scss', './recipe-detail-mobile.scss'],
})
export class RecipeDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly recipesService = inject(RecipesService);

  protected readonly recipe = signal<Recipe | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly likeErrorMessage = signal('');
  protected readonly isLiking = signal(false);
  protected readonly liked = signal(false);
  protected readonly ingredientsExpanded = signal(true);
  protected readonly directionsExpanded = signal(true);

  /**
   * Loads the recipe identified by the current route.
   *
   * @returns A promise that resolves when loading is complete.
   */
  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.handleMissingRecipeId();
      return;
    }
    await this.loadRecipe(id);
  }

  /**
   * Displays the missing route-parameter error.
   *
   * @returns Nothing.
   */
  private handleMissingRecipeId(): void {
    this.errorMessage.set('Recipe ID is missing.');
    this.isLoading.set(false);
  }

  /**
   * Loads and applies a recipe from Firebase.
   *
   * @param id - Firebase ID of the requested recipe.
   * @returns A promise that resolves when loading is complete.
   */
  private async loadRecipe(id: string): Promise<void> {
    try {
      const recipe = await this.recipesService.getById(id);
      this.applyLoadedRecipe(id, recipe);
    } catch (error) {
      console.error(error);
      this.errorMessage.set('Could not load the recipe.');
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Stores a loaded recipe or displays its missing-record error.
   *
   * @param id - Firebase ID of the requested recipe.
   * @param recipe - Loaded recipe, or `null` when it does not exist.
   * @returns Nothing.
   */
  private applyLoadedRecipe(id: string, recipe: Recipe | null): void {
    if (!recipe) {
      this.errorMessage.set('Recipe not found.');
      return;
    }
    this.recipe.set(recipe);
    this.liked.set(localStorage.getItem(`liked-${id}`) === 'true');
  }

  /**
   * Formats an ingredient amount using the display unit expected by the recipe page.
   *
   * @param amount - Numeric ingredient amount, or `null` when no amount is specified.
   * @param unit - Unit supplied by the recipe data.
   * @returns The formatted amount and normalized unit.
   */
  protected formatIngredientAmount(amount: number | null, unit: string): string {
    if (amount === null) {
      return '';
    }
    const normalizedUnit = unit.trim().toLowerCase();
    const conversion = UNIT_CONVERSIONS[normalizedUnit];
    return conversion
      ? `${this.formatNumber(amount * conversion.multiplier)}${conversion.suffix}`
      : this.formatNumber(amount);
  }

  /**
   * Finds the chefs assigned to at least one recipe direction.
   *
   * @param recipe - Recipe whose directions are inspected.
   * @returns Unique chef numbers in ascending order.
   */
  protected chefsUsed(recipe: Recipe): number[] {
    return [...new Set(recipe.directions.map((direction) => direction.chef))].sort(
      (firstChef, secondChef) => firstChef - secondChef,
    );
  }

  /**
   * Resolves the icon path for a chef number.
   *
   * @param chef - Chef number to represent.
   * @returns The path to the corresponding chef icon.
   */
  protected chefIcon(chef: number): string {
    const validChef = Math.min(4, Math.max(1, chef));
    return `/images/recipe-detail/chef-${validChef}.svg`;
  }

  /**
   * Builds the human-readable diet label for a recipe.
   *
   * @param recipe - Recipe whose diet is displayed.
   * @returns A display label for the recipe diet.
   */
  protected dietLabel(recipe: Recipe): string {
    if (recipe.diet === 'none') {
      return 'No preferences';
    }

    return this.capitalize(recipe.diet);
  }

  /**
   * Builds the human-readable time category label for a recipe.
   *
   * @param recipe - Recipe whose time category is displayed.
   * @returns A display label for the cooking-time category.
   */
  protected timeCategoryLabel(recipe: Recipe): string {
    if (recipe.timeCategory === 'elaborate') {
      return 'Complex';
    }

    return this.capitalize(recipe.timeCategory);
  }

  /**
   * Resolves the heart icon for the current liked state.
   *
   * @returns The path to the empty or filled heart icon.
   */
  protected heartIcon(): string {
    return this.liked()
      ? '/images/recipe-detail/heart-full.svg'
      : '/images/recipe-detail/heart.svg';
  }

  /**
   * Optimistically likes the current recipe and persists the updated count.
   *
   * @returns A promise that resolves after the like operation finishes.
   */
  protected async likeRecipe(): Promise<void> {
    const recipe = this.recipe();
    if (!this.canLikeRecipe(recipe)) {
      return;
    }
    this.applyOptimisticLike(recipe);
    await this.persistLike(recipe);
  }

  /**
   * Checks whether the current recipe can receive a like.
   *
   * @param recipe - Current recipe value.
   * @returns `true` when the recipe has an ID and is not already being liked.
   */
  private canLikeRecipe(recipe: Recipe | null): recipe is Recipe & { id: string } {
    return Boolean(recipe?.id) && !this.liked() && !this.isLiking();
  }

  /**
   * Applies the immediate local state for a like action.
   *
   * @param recipe - Recipe receiving the optimistic like.
   * @returns Nothing.
   */
  private applyOptimisticLike(recipe: Recipe & { id: string }): void {
    this.likeErrorMessage.set('');
    this.isLiking.set(true);
    this.liked.set(true);
    this.recipe.set({ ...recipe, likes: recipe.likes + 1 });
    localStorage.setItem(`liked-${recipe.id}`, 'true');
  }

  /**
   * Persists a like and rolls back the optimistic state on failure.
   *
   * @param recipe - Recipe being liked.
   * @returns A promise that resolves after persistence completes.
   */
  private async persistLike(recipe: Recipe & { id: string }): Promise<void> {
    try {
      const likes = await this.recipesService.likeRecipe(recipe.id);
      this.recipe.update((currentRecipe) =>
        currentRecipe ? { ...currentRecipe, likes } : currentRecipe,
      );
    } catch (error) {
      console.error(error);
      this.rollbackLike(recipe);
    } finally {
      this.isLiking.set(false);
    }
  }

  /**
   * Restores recipe state after a failed like request.
   *
   * @param recipe - Recipe state captured before the optimistic update.
   * @returns Nothing.
   */
  private rollbackLike(recipe: Recipe & { id: string }): void {
    this.recipe.set(recipe);
    this.liked.set(false);
    localStorage.removeItem(`liked-${recipe.id}`);
    this.likeErrorMessage.set('Could not save your like. Please try again.');
  }

  /**
   * Uppercases the first character of a value.
   *
   * @param value - Text to capitalize.
   * @returns The capitalized text.
   */
  private capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  /**
   * Rounds a number to at most two decimal places for display.
   *
   * @param value - Number to format.
   * @returns A compact decimal string.
   */
  private formatNumber(value: number): string {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue)) {
      return '';
    }

    return Number(numberValue.toFixed(2)).toString();
  }
}
