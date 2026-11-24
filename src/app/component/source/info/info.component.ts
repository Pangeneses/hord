import { CommonModule } from '@angular/common';
import {
  Component,
  ViewChild,
  OnInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  AfterViewInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';

import { DocumentService } from 'src/app/service/document.service';
import { RouterEventService } from 'src/app/service/router.event.service';

import { CategoryComponent } from '../../utility/category/category.component';
import { TitleComponent } from '../../utility/title/title.component';

import { CategoryFilter } from 'src/app/types/enum.types';

@Component({
  selector: 'app-component-info',
  imports: [CommonModule, FormsModule, CategoryComponent, TitleComponent],
  templateUrl: './info.component.html',
  styleUrl: './info.component.scss',
})
export class InfoComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  private destroy$ = new Subject<void>();

  @ViewChild(CategoryComponent) categoryComponent!: CategoryComponent;

  m_desc = '';

  m_title = '';

  constructor(
    private documentService: DocumentService,
    private routerEventService: RouterEventService,
  ) {}

  ngOnInit(): void {
    this.routerEventService
      .on('article')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.load(payload['docID'] as string);
        }
      });
    this.routerEventService
      .on('gallery')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.load(payload['docID'] as string);
        }
      });
    this.routerEventService
      .on('video')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.load(payload['docID'] as string);
        }
      });
    this.routerEventService
      .on('stream')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.load(payload['docID'] as string);
        }
      });
    this.routerEventService
      .on('album')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.load(payload['docID'] as string);
        }
      });
    this.routerEventService
      .on('shop')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.load(payload['docID'] as string);
        }
      });
  }

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  info(): string {
    return this.m_desc;
  }

  title(): string {
    return this.m_title;
  }

  filter(): CategoryFilter {
    return this.categoryComponent.filter;
  }

  load(id: string) {
    this.documentService.getByID(id).subscribe((doc) => {
      this.m_desc = doc.info;
      this.m_title = doc.title;
      this.categoryComponent.selectedCategory = doc.category;
      this.categoryComponent.selectedSubcategory = doc.subcategory;
    });
  }
}
