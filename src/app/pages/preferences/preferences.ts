import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LoadingScreen } from '../../components/loading-screen/loading-screen';
import { RecipeDraftService } from '../../services/recipe-draft.service';
import { QuotaService } from '../../services/quota.service';
import { RecipeGeneratorService } from '../../services/recipe-generator.service';
import { Ingredient } from '../../types/ingredient.types';
import {
  GenerateRecipeRequest,
  GenerateRecipeResponse,
  RecipeGenerationError,
} from '../../types/recipe-generation.types';
import { Cuisine, Diet, TimeCategory } from '../../types/recipe.types';

@Component({
  selector: 'app-preferences',
  imports: [RouterLink, LoadingScreen],
  templateUrl: './preferences.html',
  styleUrl: './preferences.scss',
})
export class Preferences implements OnInit {
  private readonly minimumIngredientCount = 2;
  private readonly minimumAmountPerPortion = 150;
  private readonly recipeDraft = inject(RecipeDraftService);
  private readonly recipeGenerator = inject(RecipeGeneratorService);
  private readonly quotaService = inject(QuotaService);
  private readonly router = inject(Router);

  protected readonly portions = this.recipeDraft.portions;
  protected readonly cooks = this.recipeDraft.cooks;
  protected readonly cookingTime = this.recipeDraft.cookingTime;
  protected readonly cuisine = this.recipeDraft.cuisine;
  protected readonly diet = this.recipeDraft.diet;

  protected readonly cookingTimes = [
    { label: 'Quick', description: 'up to 20min' },
    { label: 'Medium', description: '20-45min' },
    { label: 'Complex', description: 'over 45min' },
  ];

  protected readonly cuisines = ['German', 'Italian', 'Indian', 'Japanese', 'Gourmet', 'Fusion'];
  protected readonly diets = ['Vegetarian', 'Vegan', 'Keto', 'No preferences'];
  protected readonly isErrorPopupOpen = signal(false);
  protected readonly errorPopupType = signal<'ingredients' | 'preferences'>('ingredients');
  protected readonly missingPreferences = signal<string[]>([]);
  protected readonly errorPopupTitle = computed(() =>
    this.errorPopupType() === 'preferences' ? 'Selection required' : 'Ups! Not quite enough...',
  );
  protected readonly errorPopupDescription = computed(() => {
    if (this.errorPopupType() === 'preferences') {
      return `You haven't selected ${this.formatList(this.missingPreferences())}.`;
    }

    return 'It looks like some ingredient quantities aren’t sufficient for your selected servings. Please add or adjust quantities and try again.';
  });
  protected readonly isGenerating = signal(false);
  protected readonly generationErrorMessage = signal<string | null>(null);
  protected readonly quotaStatus = this.quotaService.status;
  protected readonly isQuotaLoading = signal(true);

  /** Loads the daily allowance for the request's public IP address. */
  ngOnInit(): void {
    this.refreshQuotaStatus();
  }

  /**
   * Adjusts the number of portions within the supported range.
   *
   * @param amount - Signed amount added to the current portion count.
   */
  protected changePortions(amount: number): void {
    this.portions.update((value) => Math.min(12, Math.max(1, value + amount)));
  }

  /**
   * Adjusts the number of cooks within the supported range.
   *
   * @param amount - Signed amount added to the current cook count.
   */
  protected changeCooks(amount: number): void {
    this.cooks.update((value) => Math.min(3, Math.max(1, value + amount)));
  }

  /**
   * Selects a cooking-time preference.
   *
   * @param value - Cooking-time label selected by the user.
   */
  protected selectCookingTime(value: string): void {
    this.cookingTime.set(value);
  }

  /**
   * Selects a cuisine preference.
   *
   * @param value - Cuisine label selected by the user.
   */
  protected selectCuisine(value: string): void {
    this.cuisine.set(value);
  }

  /**
   * Selects a dietary preference.
   *
   * @param value - Diet label selected by the user.
   */
  protected selectDiet(value: string): void {
    this.diet.set(value);
  }

  /**
   * Validates the draft and requests generated recipes.
   *
   * @returns Nothing.
   */
  protected generateRecipe(): void {
    if (!this.isQuotaAvailable()) {
      return;
    }
    const missingPreferences = this.getMissingPreferences();
    if (missingPreferences.length > 0) {
      this.showMissingPreferences(missingPreferences);
      return;
    }
    if (!this.hasValidRecipeRequest()) {
      this.showIngredientError();
      return;
    }
    this.startGeneration();
  }

  /**
   * Checks whether the current quota allows another request.
   *
   * @returns `true` when generation may continue.
   */
  private isQuotaAvailable(): boolean {
    const quota = this.quotaStatus();
    if (!quota || quota.canGenerate) {
      return true;
    }
    this.generationErrorMessage.set(quota.message);
    return false;
  }

  /**
   * Displays the missing-preferences dialog.
   *
   * @param missingPreferences - Preference labels that still need a selection.
   * @returns Nothing.
   */
  private showMissingPreferences(missingPreferences: string[]): void {
    this.generationErrorMessage.set(null);
    this.errorPopupType.set('preferences');
    this.missingPreferences.set(missingPreferences);
    this.isErrorPopupOpen.set(true);
  }

  /**
   * Displays the invalid-ingredient dialog.
   *
   * @returns Nothing.
   */
  private showIngredientError(): void {
    this.generationErrorMessage.set(null);
    this.errorPopupType.set('ingredients');
    this.missingPreferences.set([]);
    this.isErrorPopupOpen.set(true);
  }

  /**
   * Starts the recipe request and connects its result handlers.
   *
   * @returns Nothing.
   */
  private startGeneration(): void {
    this.prepareGeneration();
    this.recipeGenerator.generate(this.createGenerationRequest()).subscribe({
      next: (response) => this.handleGenerationSuccess(response),
      error: (error: RecipeGenerationError) => this.handleGenerationError(error),
    });
  }

  /**
   * Resets messages before a generation request starts.
   *
   * @returns Nothing.
   */
  private prepareGeneration(): void {
    this.generationErrorMessage.set(null);
    this.isErrorPopupOpen.set(false);
    this.isGenerating.set(true);
  }

  /**
   * Builds the validated request sent to the generation service.
   *
   * @returns The current ingredients and selected recipe preferences.
   */
  private createGenerationRequest(): GenerateRecipeRequest {
    return {
      ingredients: this.recipeDraft.ingredients(),
      servings: this.portions(),
      timeCategory: this.resolveTimeCategory(),
      cuisine: this.cuisine().toLowerCase() as Cuisine,
      diet: this.resolveDiet(),
      helperCount: this.cooks(),
    };
  }

  /**
   * Converts the selected cooking-time label to its request value.
   *
   * @returns The selected time category.
   */
  private resolveTimeCategory(): TimeCategory {
    return this.cookingTime() === 'Complex'
      ? 'elaborate'
      : (this.cookingTime().toLowerCase() as TimeCategory);
  }

  /**
   * Converts the selected diet label to its request value.
   *
   * @returns The selected diet.
   */
  private resolveDiet(): Diet {
    return this.diet() === 'No preferences' ? 'none' : (this.diet().toLowerCase() as Diet);
  }

  /**
   * Stores successful results and opens the results page.
   *
   * @param response - Recipes and quota returned by the generation service.
   * @returns Nothing.
   */
  private handleGenerationSuccess(response: GenerateRecipeResponse): void {
    this.recipeGenerator.results.set(response.recipes);
    this.quotaService.status.set(response.quota);
    this.recipeDraft.reset();
    void this.router.navigate(['/results']);
  }

  /**
   * Displays a failed generation request.
   *
   * @param error - Error returned by the generation service.
   * @returns Nothing.
   */
  private handleGenerationError(error: RecipeGenerationError): void {
    console.error('Recipe generation failed:', error);
    const quota = error.error?.quota;
    if (quota) {
      this.quotaService.status.set(quota);
    }
    this.generationErrorMessage.set(this.getGenerationErrorMessage(error));
    this.isGenerating.set(false);
  }

  /**
   * Resolves the best user-facing message from a generation error.
   *
   * @param error - Error returned by the generation service.
   * @returns A specific backend message or the default fallback.
   */
  private getGenerationErrorMessage(error: RecipeGenerationError): string {
    return (
      error.error?.message ??
      error.error?.details?.join(' ') ??
      'We could not generate recipes. Please check that the processing workflow is running and try again.'
    );
  }

  /** Refreshes the quota without consuming a recipe generation. */
  protected refreshQuotaStatus(): void {
    this.isQuotaLoading.set(true);

    this.quotaService.getStatus().subscribe({
      next: (quota) => {
        this.quotaService.status.set(quota);
        this.isQuotaLoading.set(false);
      },
      error: () => {
        this.isQuotaLoading.set(false);
      },
    });
  }

  /** Closes the invalid-request popup. */
  protected closeErrorPopup(): void {
    this.isErrorPopupOpen.set(false);
  }

  /** Dismisses the recipe generation error. */
  protected closeGenerationError(): void {
    this.generationErrorMessage.set(null);
  }

  /** Closes any open error message when Escape is pressed. */
  @HostListener('document:keydown.escape')
  protected closeErrorPopupOnEscape(): void {
    this.closeErrorPopup();
    this.closeGenerationError();
  }

  /**
   * Checks whether the current draft contains a valid recipe request.
   *
   * @returns `true` when all preferences and ingredient quantities are valid.
   */
  private hasValidRecipeRequest(): boolean {
    return this.hasValidCounters() && this.hasValidPreferences() && this.hasValidIngredients();
  }

  /**
   * Validates the numeric portion and cook selections.
   *
   * @returns `true` when both counters contain supported values.
   */
  private hasValidCounters(): boolean {
    const portions = this.portions();
    const cooks = this.cooks();
    return Number.isInteger(portions) && portions >= 1 && Number.isInteger(cooks) && cooks >= 1;
  }

  /**
   * Validates all selected recipe preferences.
   *
   * @returns `true` when every preference contains a supported option.
   */
  private hasValidPreferences(): boolean {
    const hasCookingTime = this.cookingTimes.some((item) => item.label === this.cookingTime());
    return (
      hasCookingTime && this.cuisines.includes(this.cuisine()) && this.diets.includes(this.diet())
    );
  }

  /**
   * Validates ingredient entries and their total quantity.
   *
   * @returns `true` when enough valid ingredients are available.
   */
  private hasValidIngredients(): boolean {
    const ingredients = this.recipeDraft.ingredients();
    if (
      ingredients.length < this.minimumIngredientCount ||
      !ingredients.every(this.isIngredientValid)
    ) {
      return false;
    }
    const total = ingredients.reduce((sum, item) => sum + this.getIngredientAmount(item), 0);
    return total >= this.portions() * this.minimumAmountPerPortion;
  }

  /**
   * Checks the required fields of one ingredient.
   *
   * @param ingredient - Ingredient entry to validate.
   * @returns `true` when its name and quantity are valid.
   */
  private readonly isIngredientValid = (ingredient: Ingredient): boolean => {
    return (
      Boolean(ingredient.name.trim()) &&
      Number.isFinite(ingredient.quantity) &&
      ingredient.quantity > 0
    );
  };

  /**
   * Converts an ingredient quantity to its validation weight.
   *
   * @param ingredient - Ingredient whose amount is converted.
   * @returns The comparable amount or `NaN` for an unsupported unit.
   */
  private getIngredientAmount(ingredient: Ingredient): number {
    if (ingredient.unit === 'piece') {
      return ingredient.quantity * 100;
    }
    return ingredient.unit === 'gram' || ingredient.unit === 'ml'
      ? ingredient.quantity
      : Number.NaN;
  }

  /**
   * Returns the labels of preference groups that still require a selection.
   *
   * @returns Missing preference labels in display order.
   */
  private getMissingPreferences(): string[] {
    const checks: Array<[boolean, string]> = [
      [!this.cookingTimes.some((item) => item.label === this.cookingTime()), 'Cooking time'],
      [!this.cuisines.includes(this.cuisine()), 'Cuisine'],
      [!this.diets.includes(this.diet()), 'Diet preferences'],
    ];
    return checks.filter(([missing]) => missing).map(([, label]) => label);
  }

  /**
   * Formats a list using natural English conjunctions.
   *
   * @param values - Labels to combine into one sentence fragment.
   * @returns The labels separated by commas and a final `and`.
   */
  private formatList(values: string[]): string {
    if (values.length <= 1) {
      return values[0] ?? '';
    }

    if (values.length === 2) {
      return `${values[0]} and ${values[1]}`;
    }

    return `${values.slice(0, -1).join(', ')} and ${values.at(-1)}`;
  }
}
