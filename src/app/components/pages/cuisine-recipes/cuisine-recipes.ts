import { Component, computed, effect, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CUISINES } from '../../../data/cuisines';
import { RecipesService } from '../../../services/recipes.service';
import { PaginationItem } from '../../../types/cuisine-view.types';
import { Cuisine, Recipe } from '../../../types/recipe.types';
import { buildPageNumbers } from '../../../utils/pagination.utils';
import { recipeTags } from '../../../utils/recipe-display.utils';

@Component({
  selector: 'app-cuisine-recipes',
  imports: [RouterLink],
  templateUrl: './cuisine-recipes.html',
  styleUrl: './cuisine-recipes.scss',
})
export class CuisineRecipes {
  private readonly route = inject(ActivatedRoute);
  private readonly recipesService = inject(RecipesService);

  protected readonly itemsPerPage = signal(this.resolveItemsPerPage());
  protected readonly recipes = signal<Recipe[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly currentPage = signal(1);
  protected readonly displayTags = recipeTags;

  private readonly cuisineSlug = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('cuisine') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('cuisine') ?? '' },
  );

  /** Resolves the route slug to a supported cuisine. */
  protected readonly cuisine = computed(() => {
    const slug = this.cuisineSlug();
    return slug in CUISINES ? (slug as Cuisine) : null;
  });

  /** Resolves display metadata for the selected cuisine. */
  protected readonly cuisineInfo = computed(() => {
    const cuisine = this.cuisine();
    return cuisine ? CUISINES[cuisine] : null;
  });

  /** Calculates the number of recipe pages available. */
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.recipes().length / this.itemsPerPage())),
  );

  /** Selects the recipes displayed on the current page. */
  protected readonly pagedRecipes = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    return this.recipes().slice(start, start + this.itemsPerPage());
  });

  /** Builds the compact pagination model, including ellipsis markers. */
  protected readonly pageNumbers = computed<PaginationItem[]>(() =>
    buildPageNumbers(this.totalPages(), this.currentPage()),
  );

  /** Watches the selected cuisine and reloads its recipes when it changes. */
  constructor() {
    effect(() => this.handleCuisineChange(this.cuisine()));
  }

  /**
   * Resets the page and loads recipes after a route change.
   *
   * @param cuisine - Cuisine resolved from the current route.
   * @returns Nothing.
   */
  private handleCuisineChange(cuisine: Cuisine | null): void {
    this.currentPage.set(1);
    this.recipes.set([]);
    this.errorMessage.set('');
    if (!cuisine) {
      this.isLoading.set(false);
      this.errorMessage.set('This cuisine could not be found.');
      return;
    }
    this.isLoading.set(true);
    void this.loadRecipes(cuisine);
  }

  /** Keeps pagination aligned with the mobile and desktop design variants. */
  @HostListener('window:resize')
  protected updateItemsPerPage(): void {
    const nextItemsPerPage = this.resolveItemsPerPage();

    if (nextItemsPerPage !== this.itemsPerPage()) {
      this.itemsPerPage.set(nextItemsPerPage);
      this.currentPage.set(1);
    }
  }

  /**
   * Navigates the recipe list to a valid page.
   *
   * @param page - One-based page number to display.
   */
  protected goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Loads recipes for the selected cuisine.
   *
   * @param cuisine - Cuisine used to filter the recipe collection.
   * @returns A promise that resolves when loading is complete.
   */
  private async loadRecipes(cuisine: Cuisine): Promise<void> {
    try {
      this.recipes.set(await this.recipesService.getByCuisine(cuisine));
    } catch (error) {
      console.error(error);
      this.errorMessage.set('Could not load recipes. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Resolves the page size used by the active responsive layout.
   *
   * @returns The number of recipes displayed on one page.
   */
  private resolveItemsPerPage(): number {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches
      ? 9
      : 15;
  }
}
