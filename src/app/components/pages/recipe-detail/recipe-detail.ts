import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RecipesService } from '../../../services/recipes.service';
import { Recipe } from '../../../types/recipe.types';
import {
  chefIcon,
  chefsUsed,
  dietLabel,
  formatIngredientAmount,
  timeCategoryLabel,
} from '../../../utils/recipe-display.utils';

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
  protected readonly formatIngredientAmount = formatIngredientAmount;
  protected readonly chefsUsed = chefsUsed;
  protected readonly chefIcon = chefIcon;
  protected readonly dietLabel = dietLabel;
  protected readonly timeCategoryLabel = timeCategoryLabel;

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
}
