import { Cuisine } from './recipe.types';

/** Display data for one cuisine card on the cookbook page. */
export interface CuisineCard {
  name: string;
  emoji: string;
  image: string;
  slug: Cuisine;
}

/** Responsive display data for one cuisine header. */
export interface CuisineInfo {
  name: string;
  desktopImage: string;
  mobileImage: string;
}

/** Page number or gap marker displayed by recipe pagination. */
export type PaginationItem = number | 'ellipsis';
