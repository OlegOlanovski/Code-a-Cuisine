import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { QuotaService } from '../../../services/quota.service';
import { RecipeDraftService } from '../../../services/recipe-draft.service';
import { RecipeGeneratorService } from '../../../services/recipe-generator.service';
import { QuotaStatus } from '../../../types/recipe-generation.types';
import { Recipe } from '../../../types/recipe.types';
import { Preferences } from './preferences';

const availableQuota: QuotaStatus = {
  date: '2026-11-12',
  perIpLimit: 9,
  systemLimit: 12,
  ipUsed: 0,
  totalUsed: 0,
  remainingRecipes: 9,
  canGenerate: true,
  message: '9 recipes are available today for this network.',
};

const recipeGeneratorMock = {
  results: signal<Recipe[]>([]),
  generate: vi.fn(() => NEVER),
};

const quotaServiceMock = {
  status: signal<QuotaStatus | null>(null),
  getStatus: vi.fn(() => of(availableQuota)),
};

describe('Preferences', () => {
  beforeEach(async () => {
    recipeGeneratorMock.results.set([]);
    recipeGeneratorMock.generate.mockReset().mockReturnValue(NEVER);
    quotaServiceMock.status.set(null);
    quotaServiceMock.getStatus.mockReset().mockReturnValue(of(availableQuota));

    await TestBed.configureTestingModule({
      imports: [Preferences],
      providers: [
        provideRouter([]),
        { provide: RecipeGeneratorService, useValue: recipeGeneratorMock },
        { provide: QuotaService, useValue: quotaServiceMock },
      ],
    }).compileComponents();
  });

  it('shows the remaining daily recipe quota', () => {
    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.quota-summary')?.textContent).toContain(
      'Recipes left today: 9',
    );
    expect(fixture.nativeElement.querySelector('.generate-action .quota-summary')).toBeTruthy();
  });

  it('uses the checklist cooking-time range for the medium option', () => {
    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('20-45min');
    expect(fixture.nativeElement.textContent).not.toContain('25-40min');
  });

  it('limits the number of cooks to three', () => {
    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const increaseButton = element.querySelector<HTMLButtonElement>(
      '[aria-label="Increase cooks"]',
    );

    for (let click = 0; click < 4; click += 1) {
      increaseButton?.click();
    }
    fixture.detectChanges();

    const cooksOutput = increaseButton?.parentElement?.querySelector('output');
    expect(cooksOutput?.textContent?.trim()).toBe('3');
  });

  it('does not generate a recipe with only one ingredient', () => {
    const recipeDraft = TestBed.inject(RecipeDraftService);
    recipeDraft.ingredients.set([{ name: 'Potato', quantity: 800, unit: 'gram' }]);
    recipeDraft.portions.set(5);
    recipeDraft.cookingTime.set('Quick');
    recipeDraft.cuisine.set('German');
    recipeDraft.diet.set('No preferences');

    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();
    clickGenerate(fixture.nativeElement);

    fixture.detectChanges();

    expect(recipeGeneratorMock.generate).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeTruthy();
  });

  it('does not generate when the daily quota is exhausted', () => {
    const exhaustedQuota: QuotaStatus = {
      ...availableQuota,
      ipUsed: 9,
      remainingRecipes: 0,
      canGenerate: false,
      message:
        'You have reached your daily limit of 9 recipes for this network. Please try again tomorrow.',
    };
    quotaServiceMock.getStatus.mockReturnValue(of(exhaustedQuota));

    const recipeDraft = TestBed.inject(RecipeDraftService);
    setValidDraft(recipeDraft);

    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();
    clickGenerate(fixture.nativeElement);
    fixture.detectChanges();

    expect(recipeGeneratorMock.generate).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('#generation-error-description')?.textContent,
    ).toContain('daily limit of 9 recipes');
  });

  it('lists every preference that has not been selected', () => {
    const recipeDraft = TestBed.inject(RecipeDraftService);
    recipeDraft.ingredients.set([
      { name: 'Pasta', quantity: 400, unit: 'gram' },
      { name: 'Tomato', quantity: 400, unit: 'gram' },
    ]);

    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();

    clickGenerate(fixture.nativeElement);
    fixture.detectChanges();

    const popup = fixture.nativeElement.querySelector('[role="alertdialog"]');

    expect(popup).toBeTruthy();
    expect(popup.querySelector('#recipe-error-title')?.textContent).toContain('Selection required');
    expect(popup.querySelector('#recipe-error-description')?.textContent).toContain(
      "You haven't selected Cooking time, Cuisine and Diet preferences.",
    );
    expect(popup.querySelector('.error-popup-action')?.textContent).toContain(
      'Back to preferences',
    );
  });

  it('names cooking time when it is the only missing preference', () => {
    const recipeDraft = TestBed.inject(RecipeDraftService);
    setValidDraft(recipeDraft);
    recipeDraft.cookingTime.set('');

    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();
    clickGenerate(fixture.nativeElement);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('#recipe-error-description')?.textContent?.trim(),
    ).toBe("You haven't selected Cooking time.");
    expect(recipeGeneratorMock.generate).not.toHaveBeenCalled();
  });

  it('shows the error popup when quantities are insufficient for the portions', () => {
    const recipeDraft = TestBed.inject(RecipeDraftService);
    recipeDraft.ingredients.set([
      { name: 'Pasta', quantity: 100, unit: 'gram' },
      { name: 'Tomato', quantity: 100, unit: 'gram' },
    ]);
    recipeDraft.portions.set(5);
    recipeDraft.cookingTime.set('Quick');
    recipeDraft.cuisine.set('Italian');
    recipeDraft.diet.set('No preferences');

    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();

    clickGenerate(fixture.nativeElement);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeTruthy();
  });

  it('shows the loading screen when the recipe request is valid', () => {
    const recipeDraft = TestBed.inject(RecipeDraftService);
    setValidDraft(recipeDraft);

    const fixture = TestBed.createComponent(Preferences);
    fixture.detectChanges();

    clickGenerate(fixture.nativeElement);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.preferences-page')).toBeFalsy();
  });
});

/**
 * Clicks the recipe generation button in a test fixture.
 *
 * @param element - Root element of the rendered preferences component.
 */
function clickGenerate(element: HTMLElement): void {
  const button = element.querySelector<HTMLButtonElement>('.generate-button');
  button?.click();
}

/** Populates a draft that passes the recipe request validation. */
function setValidDraft(recipeDraft: RecipeDraftService): void {
  recipeDraft.ingredients.set([
    { name: 'Pasta', quantity: 400, unit: 'gram' },
    { name: 'Tomato', quantity: 400, unit: 'gram' },
  ]);
  recipeDraft.portions.set(5);
  recipeDraft.cookingTime.set('Quick');
  recipeDraft.cuisine.set('Italian');
  recipeDraft.diet.set('No preferences');
}
