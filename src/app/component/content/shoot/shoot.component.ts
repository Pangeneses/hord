import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  Input,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  AfterViewInit,
  ViewChild,
  ChangeDetectorRef,
  HostListener,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { Router } from '@angular/router';

import { UserService } from 'src/app/service/user.service';
import { RouterEventService } from 'src/app/service/router.event.service';
import { DocumentService } from 'src/app/service/document.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { InfoComponent } from '../../source/info/info.component';
import { ImageComponent } from '../../source/image/image.component';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { RoleEnum } from 'src/app/types/enum.types';
import { HtmlDocument, HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-shoot',
  imports: [CommonModule, FormsModule, InfoComponent, ImageComponent, BlinkDirective],
  templateUrl: './shoot.component.html',
  styleUrl: './shoot.component.scss',
})
export class ShootComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;
  readonly HEADING = 'gallery';

  @ViewChild(InfoComponent) infoComponent!: InfoComponent;
  @ViewChild(ImageComponent) imageComponent!: ImageComponent;

  @Input() CurrentUser: UserExtended | null = null;
  @Input() CurrentDoc: HtmlDocumentExtended | null = null;

  private destroy$ = new Subject<void>();

  RoleEnum = RoleEnum;
  userRole = RoleEnum.Guest;

  isFullscreen = false;
  isDelete = false;
  isExit = false;

  isLoading = false;

  constructor(
    private userService: UserService,
    private routerEventService: RouterEventService,
    private documentService: DocumentService,
    private route: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.userService.currentUser$.pipe(takeUntil(this.destroy$)).subscribe((user) => {
      this.CurrentUser = user;
      if (this.CurrentUser) {
        this.userRole = this.CurrentUser.Role;
      }
    });

    this.routerEventService
      .on(this.HEADING)
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.isLoading = true;
          this.documentService.getByID(payload.docID).subscribe((document) => {
            this.CurrentDoc = document;
            this.imageComponent
              .loadProps(document)
              .then(() => {
                this.isLoading = false;
                this.cdr.detectChanges();
              })
              .catch((err) => {
                console.error('loadProps failed', err);
                alert('Could not load this gallery\'s images — saving is disabled to protect them.');
              });
          });
        }
      });
  }

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onDelete(): void {
    this.isDelete = true;
  }

  onExit(): void {
    this.isExit = true;
  }

  @HostListener('window:pagehide')
  onPageHide(): void {
    const media = { img: this.imageComponent.propertiesArray.map((i) => i.url).filter((u) => u) };
    if (media.img.length) this.documentService.discard(media);
  }

  update(save: boolean, draft: boolean, clear: boolean, de: boolean, exit: boolean): void {
    if (save) {
      if (this.isLoading) {
        alert('Images are still loading; try again in a moment.');
        this.isDelete = false;
        this.isExit = false;
        return;
      }

      if (!this.CurrentUser) {
        alert('No valid user; failed.');
        this.isDelete = false;
        this.isExit = false;
        return;
      }

      if (
        this.infoComponent.title() === '' ||
        this.infoComponent.info() === '' ||
        this.infoComponent.filter().category === 'All' ||
        this.infoComponent.filter().subcategory === 'All'
      ) {
        alert('Add title, info, and specify categories; failed.');
        this.isDelete = false;
        this.isExit = false;
        return;
      }

      const payload: HtmlDocument = {
        userID: this.CurrentUser.ID,
        title: this.infoComponent.title(),
        info: this.infoComponent.info(),
        heading: this.HEADING,
        category: this.infoComponent.filter().category,
        subcategory: this.infoComponent.filter().subcategory,
        html: '',
        css: '',
        img: this.imageComponent.propertiesArray.map((i) => i.url).filter((u) => u),
        audio: [],
        video: [],
        draft: draft,
      };

      if (!this.CurrentDoc || !this.CurrentDoc.DocumentID) {
        this.documentService.create(payload).subscribe((document) => {
          this.CurrentDoc = document;
          if (clear) this.imageComponent.resetMedia();
          if (exit) this.route.navigate(['/site', this.HEADING]);
        });
        this.isDelete = false;
        this.isExit = false;
        this.cdr.detectChanges();
        return;
      }

      Object.assign(this.CurrentDoc, payload);
      this.documentService.patch(this.CurrentDoc.DocumentID, this.CurrentDoc).subscribe(() => {
        if (clear) this.imageComponent.resetMedia();
        if (exit) this.route.navigate(['/site', this.HEADING]);
      });
      this.isDelete = false;
      this.isExit = false;
      this.cdr.detectChanges();
      return;
    }

    if (de) {
      this.imageComponent.deleteAll();

      if (this.CurrentDoc) {
        this.documentService.delete(this.CurrentDoc.DocumentID).subscribe({
          error: (err) => console.error('Delete failed', err),
        });
        this.CurrentDoc = null;
      }
    }

    if (clear && !save) {
      this.imageComponent.resetMedia();
    }

    if (exit && !save) {
      this.route.navigate(['/site', this.HEADING]);
    }

    this.isDelete = false;
    this.isExit = false;
    this.cdr.detectChanges();
  }

  current(): string {
    return this.imageComponent?.propertiesArray[this.imageComponent.index]?.url ?? '';
  }
}