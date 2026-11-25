import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { DocumentService } from 'src/app/service/document.service';
import { RouterEventService } from 'src/app/service/router.event.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { environment } from 'src/app/environments/environment';

import { CategoryEnum, AllEnum } from 'src/app/types/enum.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

type SaleMedia = { kind: 'image' | 'video'; url: string };

@Component({
  selector: 'app-component-sale',
  imports: [CommonModule, BlinkDirective],
  templateUrl: './sale.component.html',
  styleUrl: './sale.component.scss',
})
export class SaleComponent implements OnInit, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;
  readonly HEADING = 'shop';

  private destroy$ = new Subject<void>();

  CurrentDoc: HtmlDocumentExtended = {
    DocumentID: '',
    userID: '',
    title: '',
    info: '',
    heading: 'shop',
    category: CategoryEnum.Shop,
    subcategory: AllEnum.All,
    html: '',
    css: '',
    img: [],
    audio: [],
    video: [],
    draft: true,
    CreatedDate: '',
  };

  mediaIndex = 0;
  isFullscreen = false;

  constructor(
    private documentService: DocumentService,
    private routerEventService: RouterEventService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params.get('docid');
      if (id) this.load(id);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(id: string): void {
    this.documentService.getByID(id).subscribe((doc) => {
      this.CurrentDoc = doc;
      this.mediaIndex = 0;
      this.isFullscreen = false;
      this.cdr.detectChanges();
    });
  }

  get media(): SaleMedia[] {
    return [
      ...this.CurrentDoc.img.filter((u) => u).map((url) => ({ kind: 'image' as const, url })),
      ...this.CurrentDoc.video.filter((u) => u).map((url) => ({ kind: 'video' as const, url })),
    ];
  }

  get currentMedia(): SaleMedia | null {
    return this.media[this.mediaIndex] ?? null;
  }

  onBack(): void {
        console.log('1 back', this.CurrentDoc.category, this.CurrentDoc.subcategory);
    this.routerEventService.emit('site', 'restore', {
      category: this.CurrentDoc.category,
      subcategory: this.CurrentDoc.subcategory,
    });
  }

  onPrev(): void {
    if (this.mediaIndex > 0) this.mediaIndex -= 1;
  }

  onNext(): void {
    if (this.mediaIndex < this.media.length - 1) this.mediaIndex += 1;
  }

  onFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
  }
}
