import {
  Component,
  Input,
  OnChanges,
  AfterViewInit,
  ElementRef,
  ViewEncapsulation,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-component-render-html',
  imports: [],
  templateUrl: './render.html.component.html',
  styleUrls: ['./render.html.component.scss'],
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class RenderHTMLComponent implements OnChanges, AfterViewInit {
  @Input() html = '';
  @Input() css = '';

  safeHtml: SafeHtml = '';

  private styleEl: HTMLStyleElement = document.createElement('style');

  constructor(
    private host: ElementRef<HTMLElement>,
    private sanitizer: DomSanitizer,
  ) {}

  ngOnChanges(): void {
    this.safeHtml = this.sanitizer.bypassSecurityTrustHtml(this.html);
    this.styleEl.textContent = this.css;
  }

  ngAfterViewInit(): void {
    const root = this.host.nativeElement.shadowRoot;
    if (root && !this.styleEl.isConnected) {
      root.prepend(this.styleEl);
    }
  }
}