import { Component } from '@angular/core';

const CONTACT_EMAIL = 'entangledlogic@outlook.com';

@Component({
  selector: 'app-component-contact',
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent {
  email = CONTACT_EMAIL;
  mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Site Issue')}`;
}