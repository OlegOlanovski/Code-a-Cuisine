import { Component, HostListener, OnInit, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Ingredient } from '../../../../types/ingredient.types';

@Component({
  selector: 'app-ingredient-editor',
  imports: [FormsModule],
  templateUrl: './ingredient-editor.html',
  styleUrl: './ingredient-editor.scss',
})
export class IngredientEditor implements OnInit {
  readonly ingredient = input.required<Ingredient>();
  readonly units = input.required<readonly string[]>();
  readonly saved = output<Ingredient>();
  readonly removed = output<void>();

  protected quantity: number | null = null;
  protected unit = 'gram';
  protected isUnitMenuOpen = false;

  ngOnInit(): void {
    const ingredient = this.ingredient();
    this.quantity = ingredient.quantity;
    this.unit = ingredient.unit;
  }

  /** Toggles the unit menu without triggering the document click handler. */
  protected toggleUnitMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isUnitMenuOpen = !this.isUnitMenuOpen;
  }

  /** Applies a unit and closes the inline menu. */
  protected selectUnit(unit: string, event: MouseEvent): void {
    event.stopPropagation();
    this.unit = unit;
    this.isUnitMenuOpen = false;
  }

  /** Emits the edited ingredient when the quantity is valid. */
  protected save(): void {
    if (this.quantity === null || this.quantity <= 0) return;
    this.saved.emit({ ...this.ingredient(), quantity: this.quantity, unit: this.unit });
  }

  /** Closes the menu when the user clicks elsewhere. */
  @HostListener('document:click')
  protected closeUnitMenu(): void {
    this.isUnitMenuOpen = false;
  }
}
