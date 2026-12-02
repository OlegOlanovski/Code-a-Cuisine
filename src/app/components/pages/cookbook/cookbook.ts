import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CUISINE_LIST } from '../../../data/cuisines';
import { RecipesService } from '../../../services/recipes.service';
import { Recipe } from '../../../types/recipe.types';

@Component({
  selector: 'app-cookbook',
  imports: [RouterLink],
  templateUrl: './cookbook.html',
  styleUrl: './cookbook.scss',
})
export class Cookbook implements OnInit {
  private readonly recipesService = inject(RecipesService);

  protected readonly mostLiked = signal<Recipe[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  protected readonly cuisines = CUISINE_LIST;

  /**
   * Loads the most-liked recipes shown on the cookbook page.
   *
   * @returns A promise that resolves when loading is complete.
   */
  async ngOnInit(): Promise<void> {
    try {
      this.mostLiked.set(await this.recipesService.getMostLiked(3));
    } catch (error) {
      console.error(error);
      this.errorMessage.set('Could not load recipes.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
