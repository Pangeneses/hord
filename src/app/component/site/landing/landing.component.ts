import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';

import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-component-landing',
  imports: [],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class LandingComponent implements OnInit {
  readonly IMAGE_REPO = environment.endpoints.photography.public;

  landingUrl = '';

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {
    this.landingUrl = `${this.IMAGE_REPO}/Landing.webp`;
  }

  ngOnInit(): void {
    this.cdr.reattach();
    this.cdr.detectChanges();
  }

  onEnter(): void {
    this.router.navigate(['/site']).then(() => {
      this.cdr.detectChanges();
    });
  }
}
