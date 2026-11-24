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
import { CategoryEnum, RoleEnum } from 'src/app/types/enum.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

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
          this.openSale(payload.docID);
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

  browse(category: string, subcategory: string): void {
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

  /* ===================== NAVIGATION ===================== */

  onListing(doc: HtmlDocumentExtended): void {
    this.openSale(doc.DocumentID);
  }

  private openSale(docID: string): void {
    this.router.navigate(['/site/sale']).then(() => {
      setTimeout(() => this.routerEventService.emit(this.HEADING, 'load', { docID }), 100);
    });
  }

  onNew(): void {
    this.router.navigate(['/site/list']);
    this.routerEventService.emit('site', this.HEADING, {});
  }
}
