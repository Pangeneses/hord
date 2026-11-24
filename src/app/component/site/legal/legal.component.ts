import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-component-legal',
  imports: [],
  templateUrl: './legal.component.html',
  styleUrl: './legal.component.scss',
})
export class LegalComponent {
  constructor() {}

  @Output() notify = new EventEmitter<boolean>();

  onClose(): void {
    this.notify.emit(true);
  }
}
