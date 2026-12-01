import { Component, computed, effect, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Cuisine, Recipe } from '../../types/recipe.types';
import { RecipesService } from '../../services/recipes.service';
import { CuisineInfo, PaginationItem } from '../../types/cuisine-view.types';

const CUISINES: Record<Cuisine, CuisineInfo> = {
  italian: {
    name: 'Italian cuisine',
    desktopImage: '/images/cuisine/italian.png',
    mobileImage: '/images/cuisine/italian-mobile.png',
  },
  german: {
    name: 'German cuisine',
    desktopImage: '/images/cuisine/german.png',
    mobileImage: '/images/cuisine/german-mobile.png',
  },
  japanese: {
    name: 'Japanese cuisine',
    desktopImage: '/images/cuisine/japanese.png',
    mobileImage: '/images/cuisine/japanese-mobile.png',
  },
  gourmet: {
    name: 'Gourmet cuisine',
    desktopImage: '/images/cuisine/gourmet.png',
    mobileImage: '/images/cuisine/gourmet-mobile.png',
  },
  indian: {
    name: 'Indian cuisine',
    desktopImage: '/images/cuisine/indian.png',
    mobileImage: '/images/cuisine/indian-mobile.png',
  },
  fusion: {
    name: 'Fusion cuisine',
    desktopImage: '/images/cuisine/fusion.png',
    mobileImage: '/images/cuisine/fusion-mobile.png',
  },
};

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
    this.buildPageNumbers(this.totalPages(), this.currentPage()),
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

  /**
   * Builds visible page numbers and inserts gap markers.
   *
   * @param total - Total number of available pages.
   * @param current - Currently active page.
   * @returns Ordered page numbers and ellipsis markers.
   */
  private buildPageNumbers(total: number, current: number): PaginationItem[] {
    return this.insertPageGaps(this.getVisiblePages(total, current));
  }

  /**
   * Selects page numbers that should be visible around the current page.
   *
   * @param total - Total number of available pages.
   * @param current - Currently active page.
   * @returns Sorted valid page numbers.
   */
  private getVisiblePages(total: number, current: number): number[] {
    const pages = new Set([1, total, current - 1, current, current + 1]);
    this.addBoundaryPages(pages, total, current);
    return [...pages]
      .filter((page) => page >= 1 && page <= total)
      .sort((first, second) => first - second);
  }

  /**
   * Adds extra pages near the beginning and end of pagination.
   *
   * @param pages - Mutable collection of visible page numbers.
   * @param total - Total number of available pages.
   * @param current - Currently active page.
   * @returns Nothing.
   */
  private addBoundaryPages(pages: Set<number>, total: number, current: number): void {
    if (current <= 3) {
      pages.add(2);
      pages.add(3);
    }
    if (current >= total - 2) {
      pages.add(total - 2);
      pages.add(total - 1);
    }
  }

  /**
   * Inserts an ellipsis wherever consecutive page numbers have a gap.
   *
   * @param pages - Sorted visible page numbers.
   * @returns Pagination items including ellipsis markers.
   */
  private insertPageGaps(pages: number[]): PaginationItem[] {
    return pages.flatMap((page, index) =>
      index > 0 && page - pages[index - 1] > 1 ? ['ellipsis', page] : [page],
    );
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
   * Builds the labels displayed on a recipe card.
   *
   * @param recipe - Recipe whose metadata is displayed.
   * @returns Diet and time-category labels for the card.
   */
  protected displayTags(recipe: Recipe): string[] {
    const tags: string[] = [];

    if (recipe.diet !== 'none') {
      tags.push(this.capitalize(recipe.diet));
    }

    tags.push(this.capitalize(recipe.timeCategory));
    return tags;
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
   * Uppercases the first character of a value.
   *
   * @param value - Text to capitalize.
   * @returns The capitalized text.
   */
  private capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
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
