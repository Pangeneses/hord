import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ListRestoreService {
  category = '';
  subcategory = '';

  set(category: string, subcategory: string): void {
    this.category = category;
    this.subcategory = subcategory;
  }

  clear(): void {
    this.category = '';
    this.subcategory = '';
  }
}
