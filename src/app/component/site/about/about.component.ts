import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-component-about',
  imports: [],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent {
  constructor() {}

  @Output() notify = new EventEmitter<boolean>();

  onClose(): void {
    this.notify.emit(true);
  }
}
