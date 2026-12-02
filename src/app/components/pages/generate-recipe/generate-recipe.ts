import { Component, HostListener, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { findCatalogIngredient, INGREDIENT_SUGGESTIONS } from '../../../data/ingredient-catalog';
import { RecipeDraftService } from '../../../services/recipe-draft.service';
import { Ingredient } from '../../../types/ingredient.types';

@Component({
  selector: 'app-generate-recipe',
  imports: [FormsModule, RouterLink],
  templateUrl: './generate-recipe.html',
  styleUrl: './generate-recipe.scss',
})
export class GenerateRecipe {
  private readonly recipeDraft = inject(RecipeDraftService);

  protected ingredientName = '';
  protected ingredientError = '';
  protected quantity: number | null = null;
  protected unit = 'gram';
  protected readonly units = ['piece', 'ml', 'gram'];
  protected readonly ingredientSuggestions = INGREDIENT_SUGGESTIONS;
  protected isUnitMenuOpen = false;
  protected isIngredientMenuOpen = false;
  protected editingIngredientIndex: number | null = null;
  protected readonly ingredients = this.recipeDraft.ingredients;

  /**
   * Filters ingredient suggestions by the current input.
   *
   * @returns Up to three matching ingredient names.
   */
  protected get filteredIngredientSuggestions(): string[] {
    const query = this.ingredientName.trim().toLocaleLowerCase();

    if (!query) {
      return [];
    }

    return this.ingredientSuggestions
      .filter((suggestion) => suggestion.toLocaleLowerCase().startsWith(query))
      .slice(0, 3);
  }

  /**
   * Toggles the unit menu without triggering the document click handler.
   *
   * @param event - Click event originating from the unit selector.
   */
  protected toggleUnitMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isIngredientMenuOpen = false;
    this.isUnitMenuOpen = !this.isUnitMenuOpen;
  }

  /**
   * Selects an ingredient unit and closes the unit menu.
   *
   * @param unit - Unit selected by the user.
   * @param event - Click event originating from the unit option.
   */
  protected selectUnit(unit: string, event: MouseEvent): void {
    event.stopPropagation();
    this.unit = unit;
    this.isUnitMenuOpen = false;
  }

  /**
   * Updates and validates the ingredient name input.
   *
   * @param value - Current ingredient name input.
   */
  protected updateIngredientMenu(value: string): void {
    this.ingredientName = value;
    this.ingredientError = this.hasOnlyEnglishCharacters(value)
      ? ''
      : 'Please enter the ingredient name in English.';
    this.isUnitMenuOpen = false;
    this.isIngredientMenuOpen = this.filteredIngredientSuggestions.length > 0;
  }

  /**
   * Applies an ingredient suggestion to the form.
   *
   * @param ingredient - Suggested ingredient name to select.
   * @param event - Click event originating from the suggestion.
   */
  protected selectIngredient(ingredient: string, event: MouseEvent): void {
    event.stopPropagation();
    this.ingredientName = ingredient;
    this.ingredientError = '';
    this.isIngredientMenuOpen = false;
  }

  /** Closes the unit and ingredient suggestion menus. */
  @HostListener('document:click')
  protected closeMenus(): void {
    this.isUnitMenuOpen = false;
    this.isIngredientMenuOpen = false;
  }

  /**
   * Adds a valid ingredient or saves changes to the ingredient being edited.
   *
   * @returns Nothing.
   */
  protected addIngredient(): void {
    const ingredient = this.createIngredient();
    if (!ingredient) {
      return;
    }
    this.saveIngredient(ingredient);
    this.resetIngredientForm();
  }

  /**
   * Creates an ingredient from the current form values.
   *
   * @returns A validated ingredient, or `null` for incomplete input.
   */
  private createIngredient(): Ingredient | null {
    const name = this.validateIngredientName(this.ingredientName.trim());
    if (!name || this.quantity === null || this.quantity <= 0) {
      return null;
    }
    return { name, quantity: this.quantity, unit: this.unit };
  }

  /**
   * Validates and normalizes an entered ingredient name.
   *
   * @param name - Trimmed ingredient name entered by the user.
   * @returns The catalog name, or `null` when the value is invalid.
   */
  private validateIngredientName(name: string): string | null {
    if (!name) {
      return null;
    }
    if (!this.hasOnlyEnglishCharacters(name)) {
      this.ingredientError = 'Please enter the ingredient name in English.';
      return null;
    }
    const catalogIngredient = findCatalogIngredient(name);
    if (!catalogIngredient) {
      this.showUnknownIngredientError();
    }
    return catalogIngredient;
  }

  /**
   * Displays the unknown-ingredient validation message.
   *
   * @returns Nothing.
   */
  private showUnknownIngredientError(): void {
    this.ingredientError = 'Please choose a valid ingredient from the suggestions.';
    this.isIngredientMenuOpen = this.filteredIngredientSuggestions.length > 0;
  }

  /**
   * Inserts a new ingredient or replaces the entry currently being edited.
   *
   * @param ingredient - Validated ingredient to store in the draft.
   * @returns Nothing.
   */
  private saveIngredient(ingredient: Ingredient): void {
    const editingIndex = this.editingIngredientIndex;
    if (editingIndex === null) {
      this.ingredients.update((ingredients) => [ingredient, ...ingredients]);
      return;
    }
    this.ingredients.update((ingredients) =>
      ingredients.map((current, index) => (index === editingIndex ? ingredient : current)),
    );
  }

  /**
   * Clears the ingredient form after a successful save.
   *
   * @returns Nothing.
   */
  private resetIngredientForm(): void {
    this.ingredientName = '';
    this.ingredientError = '';
    this.quantity = null;
    this.editingIngredientIndex = null;
    this.isIngredientMenuOpen = false;
  }

  /**
   * Loads an existing ingredient into the form for editing.
   *
   * @param index - Index of the ingredient to edit.
   */
  protected editIngredient(index: number): void {
    const ingredient = this.ingredients()[index];

    if (!ingredient) {
      return;
    }

    this.ingredientName = ingredient.name;
    this.ingredientError = '';
    this.quantity = ingredient.quantity;
    this.unit = ingredient.unit;
    this.editingIngredientIndex = index;
    this.closeMenus();
  }

  /**
   * Removes an ingredient and clears any active edit state.
   *
   * @param index - Index of the ingredient to remove.
   */
  protected removeIngredient(index: number): void {
    this.ingredients.update((ingredients) =>
      ingredients.filter((_, ingredientIndex) => ingredientIndex !== index),
    );

    if (this.editingIngredientIndex !== null) {
      this.ingredientName = '';
      this.ingredientError = '';
      this.quantity = null;
      this.editingIngredientIndex = null;
    }
  }

  /**
   * Converts a stored ingredient unit to its display abbreviation.
   *
   * @param unit - Stored ingredient unit.
   * @returns The abbreviated display unit.
   */
  protected unitAbbreviation(unit: string): string {
    if (unit === 'gram') {
      return 'g';
    }

    if (unit === 'piece') {
      return '';
    }

    return unit;
  }

  /**
   * Builds a singular or plural display label for an ingredient unit.
   *
   * @param unit - Stored unit value.
   * @returns A quantity-aware unit label.
   */
  protected unitLabel(unit: string): string {
    const isPlural = this.quantity !== null && this.quantity !== 1;
    if (unit === 'piece') {
      return isPlural ? 'pieces' : 'piece';
    }
    if (unit === 'gram') {
      return isPlural ? 'grams' : 'gram';
    }
    return unit;
  }

  /**
   * Checks whether an ingredient name contains only supported English characters.
   *
   * @param value - Ingredient name to validate.
   * @returns `true` when the name is empty or contains only supported characters.
   */
  private hasOnlyEnglishCharacters(value: string): boolean {
    const name = value.trim();
    return !name || /^[A-Za-z][A-Za-z '\u2019-]*$/.test(name);
  }
}
