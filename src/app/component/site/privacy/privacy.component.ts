import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-component-privacy',
  imports: [],
  templateUrl: './privacy.component.html',
  styleUrl: './privacy.component.scss',
})
export class PrivacyComponent {
  constructor() {}

  @Output() notify = new EventEmitter<boolean>();

  onClose(): void {
    this.notify.emit(true);
  }
}
