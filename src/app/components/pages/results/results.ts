import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecipeGeneratorService } from '../../../services/recipe-generator.service';
import { TimeCategory } from '../../../types/recipe.types';

@Component({
  selector: 'app-results',
  imports: [RouterLink],
  templateUrl: './results.html',
  styleUrl: './results.scss',
})
export class Results {
  private readonly recipeGenerator = inject(RecipeGeneratorService);

  private readonly timeCategoryLabels: Record<TimeCategory, string> = {
    quick: 'Quick',
    medium: 'Medium',
    elaborate: 'Complex',
  };

  protected readonly recipes = this.recipeGenerator.results;

  /** Derives the display label for the generated recipes' cuisine. */
  protected readonly cuisine = computed(() => {
    const cuisine = this.recipes()[0]?.cuisine ?? '';

    return cuisine ? cuisine.charAt(0).toUpperCase() + cuisine.slice(1) : '';
  });

  /** Derives the display label for the generated recipes' cooking time. */
  protected readonly cookingTime = computed(() => {
    const category = this.recipes()[0]?.timeCategory;

    return category ? this.timeCategoryLabels[category] : '';
  });
}
