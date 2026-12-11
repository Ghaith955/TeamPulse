import { Component, HostBinding, Input, OnChanges } from '@angular/core';

/** Soft background + dark text pairs for initials. Every pair passes WCAG AA contrast. */
const PALETTE: [string, string][] = [
  ['#e9e1fc', '#4b2fa6'], // lavender
  ['#dcf2e4', '#22663a'], // mint
  ['#fde4d3', '#8a3d12'], // peach
  ['#dbeafb', '#1f4f86'], // sky
  ['#fbefc8', '#6e4c05'], // butter
  ['#fbe0e8', '#8c2346'], // rose
];

/**
 * <app-avatar [first]="e.firstName" [last]="e.lastName" [photo]="e.photo" [size]="72"></app-avatar>
 *
 * Shows the person's photo, or their initials on a soft colour when there is no
 * photo (or the link is broken). The colour comes from the name, so the same
 * person always gets the same colour on every page.
 */
@Component({
  selector: 'app-avatar',
  template: `
    <!-- Photo if there is one and it loaded; otherwise (else) the initials. -->
    <img *ngIf="photo && !broken; else initialsTpl" [src]="photo" alt="" (error)="broken = true" />
    <ng-template #initialsTpl>{{ initials }}</ng-template>
  `,
  styles: [
    `
      :host { display: inline-grid; place-items: center; flex: none; overflow: hidden; border-radius: 50%; font-weight: 650; letter-spacing: -0.01em; user-select: none; }
      img { width: 100%; height: 100%; object-fit: cover; display: block; }
    `,
  ],
})
export class AvatarComponent implements OnChanges {
  @Input() first = '';
  @Input() last = '';
  @Input() photo?: string | null;
  @Input() size = 40;

  initials = '';
  broken = false; // set when the photo fails to load

  // Size and colours are written onto the <app-avatar> element itself.
  @HostBinding('style.width.px') width = 40;
  @HostBinding('style.height.px') height = 40;
  @HostBinding('style.fontSize.px') fontSize = 15;
  @HostBinding('style.background') background = PALETTE[0][0];
  @HostBinding('style.color') color = PALETTE[0][1];
  // The name is always written next to the avatar, so screen readers can skip it.
  @HostBinding('attr.aria-hidden') readonly ariaHidden = 'true';

  ngOnChanges(): void {
    this.broken = false;
    this.initials = ((this.first || '').charAt(0) + (this.last || '').charAt(0)).toUpperCase() || '?';
    this.width = this.height = this.size;
    this.fontSize = Math.round(this.size * 0.38);
    // Add up the letters of the name -> the same name always picks the same colour.
    const sum = [...`${this.first}${this.last}`].reduce((total, ch) => total + ch.charCodeAt(0), 0);
    [this.background, this.color] = PALETTE[sum % PALETTE.length];
  }
}
