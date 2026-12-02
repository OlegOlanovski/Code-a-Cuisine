import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PreferenceIcon, PreferenceOption } from '../../../types/preferences.types';

@Component({
  selector: 'app-preference-selector',
  templateUrl: './preference-selector.html',
  styleUrl: './preference-selector.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PreferenceSelector {
  readonly title = input.required<string>();
  readonly icon = input.required<PreferenceIcon>();
  readonly options = input.required<readonly PreferenceOption[]>();
  readonly selectedValue = input.required<string>();
  readonly selectedValueChange = output<string>();

  protected readonly hasDescriptions = computed(() =>
    this.options().some((option) => Boolean(option.description)),
  );

  /** Emits the option selected by the user. */
  protected select(label: string): void {
    this.selectedValueChange.emit(label);
  }
}
