import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { COOKING_TIME_OPTIONS, CUISINE_OPTIONS, DIET_OPTIONS } from '../data/preference-options';
import { ErrorDialogConfig, RecipeDraftSnapshot } from '../types/preferences.types';
import {
  GenerateRecipeRequest,
  GenerateRecipeResponse,
  QuotaStatus,
  RecipeGenerationError,
} from '../types/recipe-generation.types';
import {
  buildGenerationRequest,
  formatList,
  getMissingPreferences,
  isValidRecipeDraft,
} from '../utils/recipe-request.utils';
import { QuotaService } from './quota.service';
import { RecipeDraftService } from './recipe-draft.service';
import { RecipeGeneratorService } from './recipe-generator.service';

const INGREDIENT_ERROR: ErrorDialogConfig = {
  title: 'Ups! Not quite enough...',
  description:
    'It looks like some ingredient quantities aren’t sufficient for your selected servings. Please add or adjust quantities and try again.',
  actionLabel: 'Go back to ingredients',
  actionRoute: '/generate-recipe',
};

@Injectable()
export class PreferencesFacadeService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly recipeDraft = inject(RecipeDraftService);
  private readonly recipeGenerator = inject(RecipeGeneratorService);
  private readonly quotaService = inject(QuotaService);
  private readonly router = inject(Router);
  private readonly errorType = signal<'ingredients' | 'preferences'>('ingredients');
  private readonly missingPreferences = signal<string[]>([]);

  readonly portions = this.recipeDraft.portions;
  readonly cooks = this.recipeDraft.cooks;
  readonly cookingTime = this.recipeDraft.cookingTime;
  readonly cuisine = this.recipeDraft.cuisine;
  readonly diet = this.recipeDraft.diet;
  readonly cookingTimeOptions = COOKING_TIME_OPTIONS;
  readonly cuisineOptions = CUISINE_OPTIONS;
  readonly dietOptions = DIET_OPTIONS;
  readonly isRequestErrorOpen = signal(false);
  readonly isGenerating = signal(false);
  readonly generationErrorMessage = signal<string | null>(null);
  readonly quotaStatus = this.quotaService.status;
  readonly isQuotaLoading = signal(true);
  readonly requestErrorDialog = computed(() => this.createRequestErrorDialog());

  /** Loads the current daily generation allowance. */
  initialize(): void {
    this.refreshQuotaStatus();
  }

  /** Adjusts the portion count within its supported range. */
  changePortions(amount: number): void {
    this.portions.update((value) => Math.min(12, Math.max(1, value + amount)));
  }

  /** Adjusts the helper count within its supported range. */
  changeCooks(amount: number): void {
    this.cooks.update((value) => Math.min(3, Math.max(1, value + amount)));
  }

  /** Stores a selected cooking-time label. */
  selectCookingTime(value: string): void {
    this.cookingTime.set(value);
  }

  /** Stores a selected cuisine label. */
  selectCuisine(value: string): void {
    this.cuisine.set(value);
  }

  /** Stores a selected dietary label. */
  selectDiet(value: string): void {
    this.diet.set(value);
  }

  /** Validates the draft and starts recipe generation. */
  generateRecipe(): void {
    if (!this.isQuotaAvailable()) return;
    const draft = this.createDraftSnapshot();
    const missing = getMissingPreferences(draft);
    if (missing.length > 0) return this.showPreferenceError(missing);
    if (!isValidRecipeDraft(draft)) return this.showIngredientError();
    this.startGeneration(buildGenerationRequest(draft));
  }

  /** Refreshes quota information without consuming a request. */
  refreshQuotaStatus(): void {
    this.isQuotaLoading.set(true);
    this.quotaService
      .getStatus()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (quota) => this.storeQuota(quota),
        error: () => this.isQuotaLoading.set(false),
      });
  }

  /** Closes the draft-validation dialog. */
  closeRequestError(): void {
    this.isRequestErrorOpen.set(false);
  }

  /** Dismisses a recipe-generation error. */
  closeGenerationError(): void {
    this.generationErrorMessage.set(null);
  }

  /** Closes every open error dialog. */
  closeErrors(): void {
    this.closeRequestError();
    this.closeGenerationError();
  }

  /** Checks whether the loaded quota allows another request. */
  private isQuotaAvailable(): boolean {
    const quota = this.quotaStatus();
    if (!quota || quota.canGenerate) return true;
    this.generationErrorMessage.set(quota.message);
    return false;
  }

  /** Opens the missing-preferences dialog. */
  private showPreferenceError(missing: string[]): void {
    this.generationErrorMessage.set(null);
    this.errorType.set('preferences');
    this.missingPreferences.set(missing);
    this.isRequestErrorOpen.set(true);
  }

  /** Opens the invalid-ingredient dialog. */
  private showIngredientError(): void {
    this.generationErrorMessage.set(null);
    this.errorType.set('ingredients');
    this.missingPreferences.set([]);
    this.isRequestErrorOpen.set(true);
  }

  /** Builds the currently active validation-dialog content. */
  private createRequestErrorDialog(): ErrorDialogConfig {
    return this.errorType() === 'preferences'
      ? this.createPreferenceErrorDialog()
      : INGREDIENT_ERROR;
  }

  /** Builds the missing-preferences dialog content. */
  private createPreferenceErrorDialog(): ErrorDialogConfig {
    return {
      title: 'Selection required',
      description: `You haven't selected ${formatList(this.missingPreferences())}.`,
      actionLabel: 'Back to preferences',
      actionRoute: null,
    };
  }

  /** Creates an immutable snapshot of the current form state. */
  private createDraftSnapshot(): RecipeDraftSnapshot {
    return {
      ingredients: this.recipeDraft.ingredients(),
      servings: this.portions(),
      helperCount: this.cooks(),
      cookingTime: this.cookingTime(),
      cuisine: this.cuisine(),
      diet: this.diet(),
    };
  }

  /** Sends a validated request and connects its result handlers. */
  private startGeneration(request: GenerateRecipeRequest): void {
    this.prepareGeneration();
    this.recipeGenerator
      .generate(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.handleGenerationSuccess(response),
        error: (error: RecipeGenerationError) => this.handleGenerationError(error),
      });
  }

  /** Resets transient messages before generation starts. */
  private prepareGeneration(): void {
    this.generationErrorMessage.set(null);
    this.isRequestErrorOpen.set(false);
    this.isGenerating.set(true);
  }

  /** Stores generated recipes and opens the results page. */
  private handleGenerationSuccess(response: GenerateRecipeResponse): void {
    this.recipeGenerator.results.set(response.recipes);
    this.quotaService.status.set(response.quota);
    this.recipeDraft.reset();
    void this.router.navigate(['/results']);
  }

  /** Converts a failed request into page state. */
  private handleGenerationError(error: RecipeGenerationError): void {
    console.error('Recipe generation failed:', error);
    if (error.error?.quota) this.quotaService.status.set(error.error.quota);
    this.generationErrorMessage.set(this.getGenerationErrorMessage(error));
    this.isGenerating.set(false);
  }

  /** Resolves the best user-facing message from a generation error. */
  private getGenerationErrorMessage(error: RecipeGenerationError): string {
    return (
      error.error?.message ??
      error.error?.details?.join(' ') ??
      'We could not generate recipes. Please check that the processing workflow is running and try again.'
    );
  }

  /** Stores a successfully loaded quota. */
  private storeQuota(quota: QuotaStatus): void {
    this.quotaService.status.set(quota);
    this.isQuotaLoading.set(false);
  }
}
