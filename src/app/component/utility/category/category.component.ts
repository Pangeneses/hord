import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import {
  CategoryEnum,
  AllEnum,
  NewsEnum,
  AcademiaEnum,
  ScienceEnum,
  ArtsEnum,
  MusicEnum,
  EntertainmentEnum,
  ShopEnum,
  Pangeneses,
  SubcategoryEnum,
  CategoryFilter,
  SocialEnum,
} from 'src/app/types/enum.types';

@Component({
  selector: 'app-component-category',
  imports: [CommonModule],
  templateUrl: './category.component.html',
  styleUrls: ['./category.component.scss'],
})
export class CategoryComponent {
  @Output() categoryChanged = new EventEmitter<CategoryFilter>();

  CategoryEnum = CategoryEnum;

  isCategoryOpen = false;
  isSubcategoryOpen = false;

  constructor(private router: Router) {
    if (this.isProducePage) this.selectedCategory = CategoryEnum.Music;
  }

  get isProducePage(): boolean {
    return this.router.url === '/produce';
  }

  categoryOptions = Object.values(CategoryEnum).map((value) => ({ label: value, value }));

  selectedCategory: CategoryEnum = CategoryEnum.All;

  private readonly subcategoryMapping: Record<CategoryEnum, any> = {
    [CategoryEnum.All]: AllEnum,
    [CategoryEnum.Social]: SocialEnum,
    [CategoryEnum.Arts]: ArtsEnum,
    [CategoryEnum.Music]: MusicEnum,
    [CategoryEnum.Entertainment]: EntertainmentEnum,
    [CategoryEnum.News]: NewsEnum,
    [CategoryEnum.Academia]: AcademiaEnum,
    [CategoryEnum.Science]: ScienceEnum,
    [CategoryEnum.Shop]: ShopEnum,
    [CategoryEnum.Pangeneses]: Pangeneses,
  };

  selectedSubcategory: SubcategoryEnum = AllEnum.All;

  get selectedCategoryLabel(): string {
    return this.selectedCategory;
  }

  get selectedSubcategoryLabel(): string {
    return this.selectedSubcategory as string;
  }

  get currentSubcategoryOptions(): { label: string; value: SubcategoryEnum }[] {
    const enumType = this.subcategoryMapping[this.selectedCategory];
    if (!enumType) return [];
    return Object.values(enumType).map((value) => ({
      label: value as string,
      value: value as SubcategoryEnum,
    }));
  }

  toggleCategory(): void {
    if (this.isProducePage) return;
    this.isCategoryOpen = !this.isCategoryOpen;
    this.isSubcategoryOpen = false;
  }

  toggleSubcategory(): void {
    this.isSubcategoryOpen = !this.isSubcategoryOpen;
    this.isCategoryOpen = false;
  }

  selectCategory(category: { label: string; value: CategoryEnum }): void {
    this.selectedCategory = category.value;
    this.isCategoryOpen = false;
    const enumType = this.subcategoryMapping[this.selectedCategory];
    if (enumType) this.selectedSubcategory = enumType.All as SubcategoryEnum;
  }

  selectSubcategory(subcategory: { label: string; value: SubcategoryEnum }): void {
    this.selectedSubcategory = subcategory.value;
    this.isSubcategoryOpen = false;
  }

  @Input()
  get filter(): CategoryFilter {
    return { category: this.selectedCategory, subcategory: this.selectedSubcategory };
  }
  set filter(value: CategoryFilter) {
    this.selectedCategory = value.category;
    this.selectedSubcategory = value.subcategory;
  }
}
