import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/pages/home/home').then((component) => component.Home),
  },
  {
    path: 'generate-recipe',
    loadComponent: () =>
      import('./components/pages/generate-recipe/generate-recipe').then(
        (component) => component.GenerateRecipe,
      ),
  },
  {
    path: 'generate-recipe/preferences',
    loadComponent: () =>
      import('./components/pages/preferences/preferences').then(
        (component) => component.Preferences,
      ),
  },
  {
    path: 'cookbook',
    loadComponent: () =>
      import('./components/pages/cookbook/cookbook').then((component) => component.Cookbook),
  },
  {
    path: 'cookbook/:cuisine',
    loadComponent: () =>
      import('./components/pages/cuisine-recipes/cuisine-recipes').then(
        (component) => component.CuisineRecipes,
      ),
  },
  {
    path: 'results',
    loadComponent: () =>
      import('./components/pages/results/results').then((component) => component.Results),
  },
  {
    path: 'recipe/:id',
    loadComponent: () =>
      import('./components/pages/recipe-detail/recipe-detail').then(
        (component) => component.RecipeDetail,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
