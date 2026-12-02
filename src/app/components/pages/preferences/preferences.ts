import { Component, HostListener, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PreferencesFacadeService } from '../../../services/preferences-facade.service';
import { ErrorDialog } from '../../shared/error-dialog/error-dialog';
import { LoadingScreen } from '../../shared/loading-screen/loading-screen';
import { PreferenceCounter } from '../../shared/preference-counter/preference-counter';
import { PreferenceSelector } from '../../shared/preference-selector/preference-selector';

@Component({
  selector: 'app-preferences',
  imports: [RouterLink, LoadingScreen, PreferenceCounter, PreferenceSelector, ErrorDialog],
  providers: [PreferencesFacadeService],
  templateUrl: './preferences.html',
  styleUrl: './preferences.scss',
})
export class Preferences implements OnInit {
  protected readonly preferences = inject(PreferencesFacadeService);

  /** Loads quota information when the page is opened. */
  ngOnInit(): void {
    this.preferences.initialize();
  }

  /** Closes open dialogs when Escape is pressed. */
  @HostListener('document:keydown.escape')
  protected closeDialogs(): void {
    this.preferences.closeErrors();
  }
}
