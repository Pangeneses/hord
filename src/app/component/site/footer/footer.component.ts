import { Component } from '@angular/core';

import { AboutComponent } from '../about/about.component';
import { PrivacyComponent } from '../privacy/privacy.component';
import { LegalComponent } from '../legal/legal.component';
import { ToSComponent } from '../tos/tos.component';

type FooterPopUp = 'about' | 'tos' | 'privacy' | 'legal' | '';

@Component({
  selector: 'app-component-footer',
  imports: [AboutComponent, ToSComponent, PrivacyComponent, LegalComponent],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
})
export class FooterComponent {
  links: { key: FooterPopUp; label: string }[] = [
    { key: 'about', label: 'About' },
    { key: 'tos', label: 'Terms of Service' },
    { key: 'privacy', label: 'Privacy' },
    { key: 'legal', label: 'Legal' },
  ];

  active: FooterPopUp = '';

  readonly year = new Date().getFullYear();

  open(key: FooterPopUp): void {
    this.active = key;
  }

  close(): void {
    this.active = '';
  }
}
