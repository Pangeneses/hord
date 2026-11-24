import { CommonModule } from '@angular/common';
import { Component, OnInit, Input, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject, takeUntil } from 'rxjs';

import { UserService } from 'src/app/service/user.service';
import { DocumentService } from 'src/app/service/document.service';
import { RouterEventService } from 'src/app/service/router.event.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { CategoryEnum, RoleEnum, AllEnum } from 'src/app/types/enum.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

type ShopMedia = { kind: 'image' | 'video'; url: string };

@Component({
  selector: 'app-component-shop',
  imports: [CommonModule, BlinkDirective],
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.scss',
})
export class ShopComponent implements OnInit, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;
  readonly HEADING = 'shop';

  RoleEnum = RoleEnum;

  @Input() CurrentUser: UserExtended | null = null;

  private destroy$ = new Subject<void>();

  userRole = RoleEnum.Guest;

  listings: HtmlDocumentExtended[] = [];

  CurrentDoc: HtmlDocumentExtended = this.blankDocument();

  isListed = false;
  isFullscreen = false;
  mediaIndex = 0;

  constructor(
    private userService: UserService,
    private routerEventService: RouterEventService,
    private documentService: DocumentService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.userService.currentUser$.pipe(takeUntil(this.destroy$)).subscribe((user) => {
      this.CurrentUser = user;
      if (this.CurrentUser) this.userRole = this.CurrentUser.Role;
    });

    this.routerEventService
      .on(this.HEADING)
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.load(payload['docID'] as string);
        } else if (event === 'browse' && payload?.category) {
          this.browse(payload.category, payload.subcategory ?? '');
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /* ===================== DATA ===================== */

  private blankDocument(): HtmlDocumentExtended {
    return {
      DocumentID: '',
      userID: '',
      title: '',
      info: '',
      heading: this.HEADING,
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
  }

  browse(category: string, subcategory: string): void {
    this.isListed = false;
    this.isFullscreen = false;
    const user = this.CurrentUser;
    const docs$: Observable<HtmlDocumentExtended[]> =
      user?.ID && user.Role === RoleEnum.Baphomet
        ? this.documentService.drafts(user.ID, this.HEADING, category as CategoryEnum, subcategory)
        : this.documentService.fetch(this.HEADING, category as CategoryEnum, subcategory);

    docs$.subscribe((docs) => {
      this.listings = docs;
      this.cdr.detectChanges();
    });
  }

  load(id: string): void {
    this.documentService.getByID(id).subscribe((doc) => {
      this.CurrentDoc = doc;
      this.mediaIndex = 0;
      this.isListed = true;
      this.cdr.detectChanges();
    });
  }

  get media(): ShopMedia[] {
    return [
      ...this.CurrentDoc.img.filter((u) => u).map((url) => ({ kind: 'image' as const, url })),
      ...this.CurrentDoc.video.filter((u) => u).map((url) => ({ kind: 'video' as const, url })),
    ];
  }

  get currentMedia(): ShopMedia | null {
    return this.media[this.mediaIndex] ?? null;
  }

  /* ===================== UI ===================== */

  onListing(doc: HtmlDocumentExtended): void {
    this.routerEventService.emit(this.HEADING, 'load', { docID: doc.DocumentID });
  }

  onBack(): void {
    this.isListed = false;
    this.isFullscreen = false;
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

  onLink(): void {
    const url = `${window.location.origin}/site/${this.CurrentDoc.DocumentID}`;
    navigator.clipboard.writeText(url);
  }

  onEdit(): void {
    this.router.navigate(['/site/list']).then(() => {
      setTimeout(() => {
        this.routerEventService.emit(this.HEADING, 'load', { docID: this.CurrentDoc.DocumentID });
      }, 100);
    });
  }

  onNew(): void {
    this.router.navigate(['/site/list']);
    this.routerEventService.emit('site', this.HEADING, {});
  }
}
