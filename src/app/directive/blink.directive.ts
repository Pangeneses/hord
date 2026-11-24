import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({ selector: '[appBlink]' })
export class BlinkDirective {
  constructor(private el: ElementRef<HTMLElement>) {}

  @HostListener('click')
  onClick(): void {
    const node = this.el.nativeElement;
    node.classList.remove('ux-blink');
    void node.offsetWidth;
    node.classList.add('ux-blink');
  }

  @HostListener('animationend')
  onEnd(): void {
    this.el.nativeElement.classList.remove('ux-blink');
  }
}