import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-preference-counter',
  templateUrl: './preference-counter.html',
  styleUrl: './preference-counter.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PreferenceCounter {
  readonly title = input.required<string>();
  readonly controlName = input.required<string>();
  readonly singularLabel = input.required<string>();
  readonly pluralLabel = input.required<string>();
  readonly value = input.required<number>();
  readonly adjustment = output<number>();

  protected readonly displayLabel = computed(() =>
    this.value() === 1 ? this.singularLabel() : this.pluralLabel(),
  );

  /**
   * Emits the requested counter adjustment.
   *
   * @param amount - Signed amount added to the current value.
   */
  protected change(amount: number): void {
    this.adjustment.emit(amount);
  }
}
