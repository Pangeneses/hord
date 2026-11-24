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
import { VideoComponent } from '../../source/video/video.component';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { CategoryEnum, AllEnum, RoleEnum } from 'src/app/types/enum.types';
import { HtmlDocument, HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-list',
  imports: [CommonModule, FormsModule, InfoComponent, ImageComponent, VideoComponent, BlinkDirective],
  templateUrl: './list.component.html',
  styleUrl: './list.component.scss',
})
export class ListComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;
  readonly HEADING = 'shop';

  @ViewChild(InfoComponent) infoComponent!: InfoComponent;
  @ViewChild(ImageComponent) imageComponent!: ImageComponent;
  @ViewChild(VideoComponent) videoComponent!: VideoComponent;

  @Input() CurrentUser: UserExtended | null = null;
  @Input() CurrentDoc: HtmlDocumentExtended | null = null;

  private destroy$ = new Subject<void>();

  RoleEnum = RoleEnum;
  userRole = RoleEnum.Guest;

  isImage = true;
  isVideo = false;

  private startNew = false;
  isDelete = false;
  isExit = false;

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
          this.documentService.getByID(payload.docID).subscribe((document) => {
            this.CurrentDoc = document;
            Promise.all([
              this.imageComponent.loadProps(this.CurrentDoc!),
              this.videoComponent.loadProps(this.CurrentDoc!),
            ]).then(() => this.cdr.detectChanges());
          });
        } else if (!this.CurrentDoc && this.CurrentUser) {
          this.documentService
            .create(this.blankDocument(this.CurrentUser.ID))
            .subscribe((document) => {
              this.CurrentDoc = document;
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

  onAbort(): void {
    this.startNew = false;
    this.update(false, false, false, false, false);
  }

  onNew(): void {
    this.startNew = true;
    this.isExit = true;
  }

  private leave(): void {
    if (this.startNew) {
      this.startNew = false;
      this.resetEditor();
      return;
    }
    const docID = this.CurrentDoc?.DocumentID;
    if (docID) {
      this.route.navigate(['/site/sale']).then(() => {
        setTimeout(() => this.routerEventService.emit(this.HEADING, 'load', { docID }), 100);
      });
    } else {
      this.route.navigate(['/site', this.HEADING]);
    }
  }

  private resetEditor(): void {
    this.CurrentDoc = null;
    this.imageComponent.resetMedia();
    this.videoComponent.resetMedia();
    this.infoComponent.m_title = '';
    this.infoComponent.m_desc = '';
    this.infoComponent.categoryComponent.selectedCategory = CategoryEnum.Shop;
    this.infoComponent.categoryComponent.selectedSubcategory = AllEnum.All;
    this.isImage = true;
    this.isVideo = false;
    this.cdr.detectChanges();
  }

  onImage(): void {
    this.isImage = true;
    this.isVideo = false;
  }

  onVideo(): void {
    this.isImage = false;
    this.isVideo = true;
  }

  private currentMedia(): { img: string[]; video: string[] } {
    return {
      img: this.imageComponent.propertiesArray.map((i) => i.url).filter((u) => u),
      video: this.videoComponent.propertiesArray.map((v) => v.url).filter((u) => u),
    };
  }

  private blankDocument(userID: string): HtmlDocument {
    return {
      userID,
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
    };
  }

  @HostListener('window:pagehide')
  onPageHide(): void {
    const media = this.currentMedia();
    if (media.img.length || media.video.length) this.documentService.discard(media);
  }

  update(save: boolean, draft: boolean, clear: boolean, de: boolean, exit: boolean): void {
    if (save) {
      if (!this.CurrentUser) {
        alert('No valid user; failed.');
        this.isDelete = false;
        this.isExit = false;
        return;
      }

      if (
        this.infoComponent.title() === '' ||
        this.infoComponent.info() === '' ||
        this.infoComponent.filter().category !== CategoryEnum.Shop ||
        this.infoComponent.filter().subcategory === 'All'
      ) {
        alert('Add title, info, and a Shop subcategory; failed.');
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
        img: this.currentMedia().img,
        audio: [],
        video: this.currentMedia().video,
        draft: draft,
      };

      if (!this.CurrentDoc || !this.CurrentDoc.DocumentID) {
        this.documentService.create(payload).subscribe((document) => {
          this.CurrentDoc = document;
          Object.assign(this.CurrentDoc, payload);
          this.documentService.patch(this.CurrentDoc.DocumentID, this.CurrentDoc).subscribe(() => {
            if (clear) {
              this.imageComponent.resetMedia();
              this.videoComponent.resetMedia();
            }
            if (exit) this.leave();
          });
        });
        this.isDelete = false;
        this.isExit = false;
        this.cdr.detectChanges();
        return;
      }

      Object.assign(this.CurrentDoc, payload);
      this.documentService.patch(this.CurrentDoc.DocumentID, this.CurrentDoc).subscribe(() => {
        if (clear) {
          this.imageComponent.resetMedia();
          this.videoComponent.resetMedia();
        }
        if (exit) this.leave();
      });
      this.isDelete = false;
      this.isExit = false;
      this.cdr.detectChanges();
      return;
    }

    if (de) {
      this.imageComponent.deleteAll();
      this.videoComponent.deleteAll();

      if (this.CurrentDoc) {
        this.documentService.delete(this.CurrentDoc.DocumentID).subscribe({
          error: (err) => console.error('Delete failed', err),
        });
        this.CurrentDoc = null;
      }
    }

    if (clear && !save) {
      this.imageComponent.resetMedia();
      this.videoComponent.resetMedia();
    }

    if (exit && !save) {
      this.leave();
    }

    this.isDelete = false;
    this.isExit = false;
    this.cdr.detectChanges();
  }

  currentImage(): string {
    return this.imageComponent?.propertiesArray[this.imageComponent.index]?.url ?? '';
  }

  currentVideo(): string {
    return this.videoComponent?.propertiesArray[this.videoComponent.index]?.url ?? '';
  }
}
