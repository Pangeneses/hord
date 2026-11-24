import { CommonModule } from '@angular/common';
import { Component, OnInit, Input, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject, takeUntil } from 'rxjs';

import { UserService } from 'src/app/service/user.service';
import { DocumentService } from 'src/app/service/document.service';
import { RouterEventService } from 'src/app/service/router.event.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { SaleComponent } from '../sale/sale.component';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { CategoryEnum, RoleEnum, AllEnum } from 'src/app/types/enum.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-shop',
  imports: [CommonModule, BlinkDirective, SaleComponent],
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

  isSale = false;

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
        if (event === 'load' && payload?.docID) {
          this.load(payload.docID);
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
    this.isSale = false;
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
      this.isSale = true;
      this.cdr.detectChanges();
    });
  }

  /* ===================== NAVIGATION ===================== */

  onListing(doc: HtmlDocumentExtended): void {
    this.routerEventService.emit(this.HEADING, 'load', { docID: doc.DocumentID });
  }

  onBack(): void {
    this.isSale = false;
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
