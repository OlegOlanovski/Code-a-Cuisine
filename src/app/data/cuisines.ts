import { CuisineView } from '../types/cuisine-view.types';
import { Cuisine } from '../types/recipe.types';

/** Shared cuisine metadata keyed by its route slug. */
export const CUISINES: Record<Cuisine, CuisineView> = {
  italian: {
    slug: 'italian',
    name: 'Italian cuisine',
    optionLabel: 'Italian',
    emoji: '🤌',
    cardImage: '/images/cookbook/italian.png',
    desktopImage: '/images/cuisine/italian.png',
    mobileImage: '/images/cuisine/italian-mobile.png',
  },
  german: {
    slug: 'german',
    name: 'German cuisine',
    optionLabel: 'German',
    emoji: '🥨',
    cardImage: '/images/cookbook/german.png',
    desktopImage: '/images/cuisine/german.png',
    mobileImage: '/images/cuisine/german-mobile.png',
  },
  japanese: {
    slug: 'japanese',
    name: 'Japanese cuisine',
    optionLabel: 'Japanese',
    emoji: '🥢',
    cardImage: '/images/cookbook/japanese.png',
    desktopImage: '/images/cuisine/japanese.png',
    mobileImage: '/images/cuisine/japanese-mobile.png',
  },
  gourmet: {
    slug: 'gourmet',
    name: 'Gourmet cuisine',
    optionLabel: 'Gourmet',
    emoji: '✨',
    cardImage: '/images/cookbook/gourmet.png',
    desktopImage: '/images/cuisine/gourmet.png',
    mobileImage: '/images/cuisine/gourmet-mobile.png',
  },
  indian: {
    slug: 'indian',
    name: 'Indian cuisine',
    optionLabel: 'Indian',
    emoji: '🍛',
    cardImage: '/images/cookbook/indian.png',
    desktopImage: '/images/cuisine/indian.png',
    mobileImage: '/images/cuisine/indian-mobile.png',
  },
  fusion: {
    slug: 'fusion',
    name: 'Fusion cuisine',
    optionLabel: 'Fusion',
    emoji: '🍢',
    cardImage: '/images/cookbook/fusion.png',
    desktopImage: '/images/cuisine/fusion.png',
    mobileImage: '/images/cuisine/fusion-mobile.png',
  },
};

/** Cuisine metadata in the order used by the cookbook. */
export const CUISINE_LIST: readonly CuisineView[] = [
  CUISINES.italian,
  CUISINES.german,
  CUISINES.japanese,
  CUISINES.gourmet,
  CUISINES.indian,
  CUISINES.fusion,
];
