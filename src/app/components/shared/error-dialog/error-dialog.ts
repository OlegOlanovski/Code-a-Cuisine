import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-error-dialog',
  imports: [RouterLink],
  templateUrl: './error-dialog.html',
  styleUrl: './error-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorDialog {
  readonly dialogId = input('recipe-error');
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly actionLabel = input.required<string>();
  readonly actionRoute = input<string | null>(null);
  readonly generationError = input(false);
  readonly closed = output<void>();
  readonly actionTriggered = output<void>();
}
