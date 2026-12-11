import { Component, HostBinding, Input, OnChanges } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * The app's line icons, drawn on a 24×24 grid. Each entry is the inside of an
 * <svg> element. They use stroke="currentColor", so an icon takes the text
 * colour of whatever it sits in (white on the dark band, grey in a card...).
 */
const ICONS: Record<string, string> = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="2.6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-4 3.4-6.8 7.5-6.8s7.5 2.8 7.5 6.8"/>',
  users: '<circle cx="9" cy="8.2" r="3.6"/><path d="M2.8 20c0-3.6 2.8-6.3 6.2-6.3s6.2 2.7 6.2 6.3"/><path d="M15.6 4.8a3.6 3.6 0 0 1 0 6.8"/><path d="M17.8 13.9c2 .8 3.4 3 3.4 6.1"/>',
  building: '<rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M9 7.5h1.5M13.5 7.5H15M9 11.5h1.5M13.5 11.5H15M9 15.5h1.5M13.5 15.5H15"/><path d="M10 21v-2.5h4V21"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  bell: '<path d="M18 16.5v-5.2a6 6 0 1 0-12 0v5.2L4.5 18.5h15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  phone: '<path d="M5.2 3.8h3.2l1.7 4.4-2.2 1.4a11.5 11.5 0 0 0 6.5 6.5l1.4-2.2 4.4 1.7v3.2a1.7 1.7 0 0 1-1.8 1.7A16.8 16.8 0 0 1 3.5 5.6a1.7 1.7 0 0 1 1.7-1.8z"/>',
  'map-pin': '<path d="M12 21s-7-6.1-7-11.4a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.6" r="2.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10.5h18M15.5 15.5h2"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12"/><path d="M12 8C10.6 4.3 7 4.3 7 6.3 7 8 12 8 12 8zm0 0c1.4-3.7 5-3.7 5-1.7C17 8 12 8 12 8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  edit: '<path d="M4 20h4.2L19.3 8.9a2.9 2.9 0 0 0-4.2-4.2L4 15.8z"/><path d="m13.6 6.2 4.2 4.2"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 5.6c.5-.1.9-.1 1.4-.1 6 0 9.5 6.5 9.5 6.5a17.3 17.3 0 0 1-2.6 3.4M6.5 7.6C4 9.3 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.3-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  more: '<circle cx="12" cy="5.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="18.5" r="1.6" fill="currentColor" stroke="none"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-left': '<path d="m15 6-6 6 6 6"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  login: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="m9.5 16.5 4.5-4.5-4.5-4.5M14 12H3.5"/>',
  logout: '<path d="M10 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4"/><path d="m16 16.5 4.5-4.5L16 7.5M20.5 12H9"/>',
  inbox: '<path d="M3.5 13.5 6 5.5h12l2.5 8V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.2"/><circle cx="12" cy="16.3" r="1" fill="currentColor" stroke="none"/>',
  pulse: '<path d="M3 12h4l2.5-6.5 5 13 2.5-6.5h4"/>',
};

/**
 * <app-icon name="users" [size]="18"></app-icon>
 *
 * Draws one of the icons above as inline SVG. Icons are decorative
 * (aria-hidden); a button that shows only an icon gets an aria-label instead.
 */
@Component({
  selector: 'app-icon',
  template: '',
})
export class IconComponent implements OnChanges {
  @Input() name = '';
  @Input() size = 18;

  // @HostBinding writes a value straight onto the <app-icon> element itself.
  @HostBinding('attr.aria-hidden') readonly ariaHidden = 'true';
  @HostBinding('innerHTML') svg: SafeHtml = '';

  constructor(private sanitizer: DomSanitizer) {}

  // Angular calls ngOnChanges whenever `name` or `size` changes.
  ngOnChanges(): void {
    const shapes = ICONS[this.name] ?? '';
    // bypassSecurityTrustHtml stops Angular from stripping the SVG. That is safe only
    // because the markup comes from the constant above, never from user input.
    this.svg = this.sanitizer.bypassSecurityTrustHtml(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.size}" height="${this.size}" viewBox="0 0 24 24" ` +
        `fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`
    );
  }
}
