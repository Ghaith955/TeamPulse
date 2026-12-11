import { Component } from '@angular/core';
import { LANGUAGES, Lang, currentLang, setLanguage } from './i18n';

/** A small Français / العربية / English picker, used on the sign-in page and in the top bar. */
@Component({
  selector: 'app-language-switch',
  template: `
    <label class="lang-switch">
      <span class="sr-only">{{ 'Language' | t }}</span>
      <select [value]="current" (change)="choose($any($event.target).value)" [attr.aria-label]="'Language' | t">
        <option *ngFor="let l of languages" [value]="l.code" [selected]="l.code === current">{{ l.label }}</option>
      </select>
    </label>
  `,
  styles: [
    `
      .lang-switch select {
        font: inherit;
        font-size: 13px;
        color: inherit;
        background: transparent;
        border: 1px solid currentColor;
        border-radius: 999px;
        padding: 6px 10px;
        opacity: 0.85;
        cursor: pointer;
      }
      .lang-switch select:hover { opacity: 1; }
      .lang-switch option { color: #1c1c21; }
    `,
  ],
})
export class LanguageSwitchComponent {
  readonly languages = LANGUAGES;
  readonly current = currentLang;

  choose(code: Lang): void {
    setLanguage(code);
  }
}
