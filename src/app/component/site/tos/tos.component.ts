import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-component-tos',
  imports: [],
  templateUrl: './tos.component.html',
  styleUrl: './tos.component.scss',
})
export class ToSComponent {
  constructor() {}

  @Output() notify = new EventEmitter<boolean>();

  onClose(): void {
    this.notify.emit(true);
  }
}
