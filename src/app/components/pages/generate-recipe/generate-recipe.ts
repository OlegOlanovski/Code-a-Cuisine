import { Component, HostListener, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RecipeDraftService } from '../../../services/recipe-draft.service';
import { Ingredient } from '../../../types/ingredient.types';
import {
  createIngredient,
  filterIngredientSuggestions,
  hasOnlyEnglishCharacters,
  unitAbbreviation,
} from '../../../utils/ingredient-form.utils';
import { IngredientEditor } from './ingredient-editor/ingredient-editor';

@Component({
  selector: 'app-generate-recipe',
  imports: [FormsModule, RouterLink, IngredientEditor],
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
  protected isUnitMenuOpen = false;
  protected isIngredientMenuOpen = false;
  protected editingIngredientIndex: number | null = null;
  protected readonly ingredients = this.recipeDraft.ingredients;

  /** Returns up to three suggestions matching the current input. */
  protected get filteredIngredientSuggestions(): string[] {
    return filterIngredientSuggestions(this.ingredientName);
  }

  /** Toggles the unit menu without triggering the document click handler. */
  protected toggleUnitMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isIngredientMenuOpen = false;
    this.isUnitMenuOpen = !this.isUnitMenuOpen;
  }

  /** Selects a unit and closes its menu. */
  protected selectUnit(unit: string, event: MouseEvent): void {
    event.stopPropagation();
    this.unit = unit;
    this.isUnitMenuOpen = false;
  }

  /** Updates validation and suggestions for the ingredient input. */
  protected updateIngredientMenu(value: string): void {
    this.ingredientName = value;
    this.ingredientError = hasOnlyEnglishCharacters(value)
      ? ''
      : 'Please enter the ingredient name in English.';
    this.isUnitMenuOpen = false;
    this.isIngredientMenuOpen = this.filteredIngredientSuggestions.length > 0;
  }

  /** Applies a selected ingredient suggestion to the form. */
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

  /** Adds a valid ingredient to the beginning of the list. */
  protected addIngredient(): void {
    const ingredient = this.createIngredient();
    if (!ingredient) {
      return;
    }
    this.ingredients.update((ingredients) => [ingredient, ...ingredients]);
    this.clearIngredientEdit();
    this.resetIngredientForm();
  }

  /** Creates an ingredient from the current form values. */
  private createIngredient(): Ingredient | null {
    const ingredient = createIngredient(this.ingredientName, this.quantity, this.unit);
    if (!ingredient) this.showIngredientError();
    return ingredient;
  }

  /** Displays the appropriate ingredient validation error. */
  private showIngredientError(): void {
    if (!this.ingredientName.trim() || this.quantity === null || this.quantity <= 0) return;
    this.ingredientError = hasOnlyEnglishCharacters(this.ingredientName)
      ? 'Please choose a valid ingredient from the suggestions.'
      : 'Please enter the ingredient name in English.';
    this.isIngredientMenuOpen = this.filteredIngredientSuggestions.length > 0;
  }

  /** Clears the ingredient form after a successful save. */
  private resetIngredientForm(): void {
    this.ingredientName = '';
    this.ingredientError = '';
    this.quantity = null;
    this.isIngredientMenuOpen = false;
  }

  /** Opens inline controls for an existing ingredient. */
  protected editIngredient(index: number): void {
    const ingredient = this.ingredients()[index];
    if (!ingredient) return;
    this.editingIngredientIndex = index;
    this.closeMenus();
  }

  /** Saves the inline quantity and unit changes. */
  protected saveIngredientEdit(index: number, updatedIngredient: Ingredient): void {
    this.ingredients.update((ingredients) =>
      ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? updatedIngredient : ingredient,
      ),
    );
    this.clearIngredientEdit();
  }

  /** Removes an ingredient and clears active edit state. */
  protected removeIngredient(index: number): void {
    this.ingredients.update((ingredients) =>
      ingredients.filter((_, ingredientIndex) => ingredientIndex !== index),
    );

    this.clearIngredientEdit();
  }

  /** Closes the active inline ingredient editor. */
  private clearIngredientEdit(): void {
    this.editingIngredientIndex = null;
  }

  /** Converts a stored unit to its display abbreviation. */
  protected unitAbbreviation(unit: string): string {
    return unitAbbreviation(unit);
  }
}
