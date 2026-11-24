import { Component, Input, forwardRef, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-component-title',
  imports: [FormsModule, CommonModule],
  templateUrl: './title.component.html',
  styleUrl: './title.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TitleComponent),
      multi: true,
    },
  ],
})
export class TitleComponent implements ControlValueAccessor, AfterViewInit {
  @Input() placeholder: string = 'TITLE';
  @Input() minHeight: number = 2.5;
  @Input() maxHeight: number = 5.0;
  @Input() readonly: boolean = false;

  @ViewChild('titleInput') titleInputRef!: ElementRef<HTMLDivElement>;

  value: string = '';
  showPlaceholder = true;
  disabled = false;
  currentHeight: number = 2.5;

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  ngAfterViewInit(): void {
    this.adjustHeight();
  }

  onFocus(): void {
    this.showPlaceholder = false;
  }

  onBlur(event: FocusEvent): void {
    const content = (event.target as HTMLElement).textContent?.trim() || '';
    this.value = content;
    this.showPlaceholder = content === '';
    this.onChange(content);
    this.onTouched();
  }

  onInput(event: Event): void {
    const content = (event.target as HTMLElement).textContent?.trim() || '';
    this.value = content;
    this.showPlaceholder = content === '';
    this.onChange(content);
    this.adjustHeight();
  }

  private adjustHeight(): void {
    if (!this.titleInputRef) return;

    const element = this.titleInputRef.nativeElement;

    element.style.height = `${this.minHeight}rem`;

    const scrollHeight = element.scrollHeight;
    const minPx = this.minHeight * 16;
    const maxPx = this.maxHeight * 16;

    const newHeightPx = Math.min(Math.max(scrollHeight, minPx), maxPx);
    const newHeightRem = newHeightPx / 16;

    this.currentHeight = newHeightRem;
    element.style.height = `${newHeightRem}rem`;
  }

  writeValue(value: string): void {
    this.value = value || '';
    this.showPlaceholder = !this.value;
    setTimeout(() => {
      const element = this.titleInputRef?.nativeElement;
      if (element && !this.readonly && document.activeElement !== element) {
        element.textContent = this.value;
      }
      this.adjustHeight();
    }, 0);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }
}
