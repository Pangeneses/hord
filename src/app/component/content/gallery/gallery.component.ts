import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  Input,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  AfterViewInit,
} from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { UserService } from 'src/app/service/user.service';
import { DocumentService } from 'src/app/service/document.service';
import { RouterEventService } from 'src/app/service/router.event.service';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { CategoryEnum, RoleEnum, AllEnum } from 'src/app/types/enum.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-gallery',
  imports: [CommonModule],
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.scss',
})
export class GalleryComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.photography.public;

  RoleEnum = RoleEnum;

  @Input() CurrentUser: UserExtended | null = null;

  private destroy$ = new Subject<void>();

  CurrentDoc: HtmlDocumentExtended = {
    DocumentID: '',
    userID: this.CurrentUser ? this.CurrentUser.ID : '',
    title: '',
    info: '',
    heading: 'gallery',
    category: CategoryEnum.All,
    subcategory: AllEnum.All,
    html: '',
    css: '',
    img: [],
    audio: [],
    video: [],
    draft: true,
    CreatedDate: '',
  };

  platform: string = '';

  userRole = RoleEnum.Guest;

  shootIndex = 0;

  isFullscreen = false;

  constructor(
    private userService: UserService,
    private routerEventService: RouterEventService,
    private documentService: DocumentService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.userService.currentUser$.pipe(takeUntil(this.destroy$)).subscribe((user) => {
      this.CurrentUser = user;

      if (this.CurrentUser) {
        this.userRole = this.CurrentUser.Role;
        return;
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
  }

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(id: string): void {
    this.documentService.getByID(id).subscribe((doc) => {
      this.CurrentDoc = doc;
    });
  }

  onLink(): void {
    const url = `${window.location.origin}/site/${this.CurrentDoc.DocumentID}`;
    navigator.clipboard.writeText(url);
  }

  onEdit(): void {
    this.router.navigate(['/site/shoot']).then(() => {
      setTimeout(() => {
        this.routerEventService.emit('gallery', 'load', { docID: this.CurrentDoc?.DocumentID });
      }, 100);
    });
  }

  onNew(): void {
    this.router.navigate(['/site/shoot']);
    this.routerEventService.emit('site', 'gallery', {});
  }

  onGalleryPrev() {
    if (this.CurrentDoc) {
      if (this.shootIndex === 0) return;
      this.shootIndex -= 1;
    }
  }

  onGalleryNext() {
    if (this.CurrentDoc) {
      if (this.shootIndex === this.CurrentDoc.img.length - 1) return;
      this.shootIndex += 1;
    }
  }

  onFullscreen() {
    this.isFullscreen = !this.isFullscreen;
  }
}
