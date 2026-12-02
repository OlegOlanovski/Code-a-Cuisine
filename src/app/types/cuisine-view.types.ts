import { Cuisine } from './recipe.types';

/** Shared display data used by every cuisine view. */
export interface CuisineView {
  slug: Cuisine;
  name: string;
  optionLabel: string;
  emoji: string;
  cardImage: string;
  desktopImage: string;
  mobileImage: string;
}

/** Page number or gap marker displayed by recipe pagination. */
export type PaginationItem = number | 'ellipsis';
