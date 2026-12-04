import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { findCatalogIngredient } from '../../../data/ingredient-catalog';
import { RecipeDraftService } from '../../../services/recipe-draft.service';
import { IngredientEditor } from './ingredient-editor/ingredient-editor';
import { GenerateRecipe } from './generate-recipe';

describe('GenerateRecipe', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GenerateRecipe],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('opens all unit options below the measurement button', () => {
    const fixture = TestBed.createComponent(GenerateRecipe);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const unitButton = element.querySelector<HTMLButtonElement>('.measurement-button');
    unitButton?.click();
    fixture.detectChanges();

    const menu = element.querySelector('.measurement-menu');

    expect(menu).toBeTruthy();
    expect(menu?.querySelectorAll('[role="option"]')).toHaveLength(3);
  });

  it('keeps unit labels unchanged for every quantity', () => {
    const fixture = TestBed.createComponent(GenerateRecipe);
    const component = fixture.componentInstance as unknown as {
      quantity: number | null;
      unit: string;
    };

    component.quantity = 20;
    component.unit = 'piece';
    fixture.detectChanges();

    const unitButton = fixture.nativeElement.querySelector('.measurement-button');
    expect(unitButton.textContent.trim()).toContain('piece');
    expect(unitButton.textContent.trim()).not.toContain('pieces');
  });

  it('rejects text that is not a known ingredient', () => {
    const fixture = TestBed.createComponent(GenerateRecipe);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance as unknown as {
      ingredientName: string;
      ingredientError: string;
      quantity: number | null;
      addIngredient: () => void;
    };

    component.ingredientName = 'asdfgh';
    component.quantity = 100;
    component.addIngredient();
    fixture.detectChanges();

    expect(component.ingredientError).toContain('Please choose a valid ingredient');
    expect(element.querySelectorAll('.ingredients-card li')).toHaveLength(0);
  });

  it('accepts a known ingredient and uses its catalogue spelling', () => {
    const fixture = TestBed.createComponent(GenerateRecipe);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance as unknown as {
      ingredientName: string;
      quantity: number | null;
      addIngredient: () => void;
    };

    component.ingredientName = 'pasta';
    component.quantity = 100;
    component.addIngredient();
    fixture.detectChanges();

    expect(element.querySelector('.ingredient-list-name')?.textContent?.trim()).toBe('Pasta');
    expect(element.querySelector('.field-error')).toBeNull();
  });

  it('accepts common ground meat names and stores their catalogue spelling', () => {
    expect(findCatalogIngredient('ground meat')).toBe('Ground meat');
    expect(findCatalogIngredient('minced meat')).toBe('Ground meat');
    expect(findCatalogIngredient('ground beef')).toBe('Ground beef');
    expect(findCatalogIngredient('minced beef')).toBe('Ground beef');
    expect(findCatalogIngredient('ground chicken')).toBe('Ground chicken');
    expect(findCatalogIngredient('ground pork')).toBe('Ground pork');
    expect(findCatalogIngredient('ground turkey')).toBe('Ground turkey');
  });

  it('maps British and plural ingredient aliases to catalogue names', () => {
    expect(findCatalogIngredient('courgette')).toBe('Zucchini');
    expect(findCatalogIngredient('aubergine')).toBe('Eggplant');
    expect(findCatalogIngredient('prawns')).toBe('Shrimp');
    expect(findCatalogIngredient('coriander')).toBe('Cilantro');
    expect(findCatalogIngredient('eggs')).toBe('Egg');
    expect(findCatalogIngredient('tomatoes')).toBe('Tomato');
  });

  it('shows canonical autocomplete values without plural aliases', () => {
    const fixture = TestBed.createComponent(GenerateRecipe);
    const component = fixture.componentInstance as unknown as {
      ingredientName: string;
      filteredIngredientSuggestions: string[];
    };

    component.ingredientName = 'egg';
    expect(component.filteredIngredientSuggestions.length).toBeLessThanOrEqual(3);
    expect(component.filteredIngredientSuggestions).toEqual(['Egg', 'Eggplant']);
    expect(component.filteredIngredientSuggestions).not.toContain('Eggs');
  });

  it('enables the next step only after two ingredients are added', () => {
    const recipeDraft = TestBed.inject(RecipeDraftService);
    recipeDraft.ingredients.set([{ name: 'Pasta', quantity: 100, unit: 'gram' }]);

    const fixture = TestBed.createComponent(GenerateRecipe);
    fixture.detectChanges();

    const nextButton = fixture.nativeElement.querySelector('.next-button');

    expect(nextButton).toBeTruthy();
    expect(nextButton.getAttribute('aria-disabled')).toBe('true');
    expect(nextButton.getAttribute('href')).toBeNull();

    recipeDraft.ingredients.update((ingredients) => [
      ...ingredients,
      { name: 'Tomato', quantity: 100, unit: 'gram' },
    ]);
    fixture.detectChanges();

    expect(nextButton.getAttribute('aria-disabled')).toBe('false');
    expect(nextButton.getAttribute('href')).toBeTruthy();
  });

  it('edits an existing ingredient inline without filling the add form', () => {
    const recipeDraft = TestBed.inject(RecipeDraftService);
    recipeDraft.ingredients.set([{ name: 'Cheese', quantity: 100, unit: 'gram' }]);
    const fixture = TestBed.createComponent(GenerateRecipe);
    const component = fixture.componentInstance as unknown as {
      ingredientName: string;
      editIngredient: (index: number) => void;
    };

    component.editIngredient(0);
    fixture.detectChanges();

    expect(component.ingredientName).toBe('');
    expect(fixture.nativeElement.querySelector('.ingredient-edit-form')).toBeTruthy();
    fixture.nativeElement.querySelector('.ingredient-edit-unit')?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.ingredient-edit-unit-menu')).toBeTruthy();

    const editor = fixture.debugElement.query(By.directive(IngredientEditor))
      .componentInstance as unknown as { quantity: number | null; save: () => void };
    editor.quantity = 5;
    editor.save();
    fixture.detectChanges();

    expect(recipeDraft.ingredients()).toEqual([{ name: 'Cheese', quantity: 5, unit: 'gram' }]);
    expect(fixture.nativeElement.querySelector('.ingredient-edit-form')).toBeNull();
  });
});
