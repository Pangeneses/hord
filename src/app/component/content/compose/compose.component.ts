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
import { RenderHTMLComponent } from '../../utility/renderHTML/render.html.component';

import { UserService } from 'src/app/service/user.service';
import { RouterEventService } from 'src/app/service/router.event.service';
import { DocumentService } from 'src/app/service/document.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { InfoComponent } from '../../source/info/info.component';
import { ImageComponent } from '../../source/image/image.component';
import { AudioComponent } from '../../source/audio/audio.component';
import { VideoComponent } from '../../source/video/video.component';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { RoleEnum } from 'src/app/types/enum.types';
import { HtmlDocument, HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-compose',
  imports: [
    CommonModule,
    FormsModule,
    InfoComponent,
    ImageComponent,
    AudioComponent,
    VideoComponent,
    RenderHTMLComponent,
    BlinkDirective,
  ],
  templateUrl: './compose.component.html',
  styleUrl: './compose.component.scss',
})
export class ComposeComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;
  readonly HEADING = 'article';

  @ViewChild(InfoComponent) infoComponent!: InfoComponent;
  @ViewChild(ImageComponent) imageComponent!: ImageComponent;
  @ViewChild(AudioComponent) audioComponent!: AudioComponent;
  @ViewChild(VideoComponent) videoComponent!: VideoComponent;

  @Input() CurrentUser: UserExtended | null = null;
  @Input() CurrentDoc: HtmlDocumentExtended | null = null;

  private destroy$ = new Subject<void>();

  RoleEnum = RoleEnum;

  platform: string = '';

  userRole = RoleEnum.Guest;

  isHTML = true;
  isCSS = false;
  isPreview = false;
  isDelete = false;
  isExit = false;

  html = '';
  css = '';

  isImage = true;
  isAudio = false;
  isVideo = false;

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
            this.html = this.CurrentDoc.html;
            this.css = this.CurrentDoc.css;
            this.imageComponent.loadProps(this.CurrentDoc!).then(() => {
              this.audioComponent.loadProps(this.CurrentDoc!).then(() => {
                this.videoComponent.loadProps(this.CurrentDoc!).then(() => {
                  this.cdr.detectChanges();
                });
              });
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

  onHTML(): void {
    this.isHTML = true;
    this.isCSS = false;
    this.isPreview = false;
  }

  onCSS(): void {
    this.isHTML = false;
    this.isCSS = true;
    this.isPreview = false;
  }

  onPreview(): void {
    this.isHTML = false;
    this.isCSS = false;
    this.isPreview = true;
  }

  onDelete(): void {
    this.isDelete = true;
  }

  onExit(): void {
    this.isExit = true;
  }

  onImage(): void {
    this.isImage = true;
    this.isAudio = false;
    this.isVideo = false;
  }

  onAudio(): void {
    this.isImage = false;
    this.isAudio = true;
    this.isVideo = false;
  }

  onVideo(): void {
    this.isImage = false;
    this.isAudio = false;
    this.isVideo = true;
  }

  @HostListener('window:pagehide')
  onPageHide(): void {
    const media = {
      img: this.imageComponent.propertiesArray.map((i) => i.url).filter((u) => u),
      audio: this.audioComponent.propertiesArray.map((a) => a.url).filter((u) => u),
      video: this.videoComponent.propertiesArray.map((v) => v.url).filter((u) => u),
    };
    if (media.img.length || media.audio.length || media.video.length) {
      this.documentService.discard(media);
    }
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
        html: this.html,
        css: this.css,
        img: this.imageComponent.propertiesArray.map((i) => i.url).filter((u) => u),
        audio: this.audioComponent.propertiesArray.map((a) => a.url).filter((u) => u),
        video: this.videoComponent.propertiesArray.map((v) => v.url).filter((u) => u),
        draft: draft,
      };

      if (!this.CurrentDoc || !this.CurrentDoc.DocumentID) {
        this.documentService.create(payload).subscribe((document) => {
          this.CurrentDoc = document;
          if (clear) {
            this.imageComponent.resetMedia();
            this.audioComponent.resetMedia();
            this.videoComponent.resetMedia();
          }
          if (exit) this.route.navigate(['/site', this.HEADING]);
        });

        this.isDelete = false;
        this.isExit = false;
        this.cdr.detectChanges();
        return;
      }

      Object.assign(this.CurrentDoc!, payload);

      this.documentService.patch(this.CurrentDoc!.DocumentID, this.CurrentDoc!).subscribe(() => {
        if (clear) {
          this.imageComponent.resetMedia();
          this.audioComponent.resetMedia();
          this.videoComponent.resetMedia();
        }
        if (exit) this.route.navigate(['/site', this.HEADING]);
      });

      this.isDelete = false;
      this.isExit = false;
      this.cdr.detectChanges();
      return;
    }

    if (de) {
      this.imageComponent.deleteAll();
      this.audioComponent.deleteAll();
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
      this.audioComponent.resetMedia();
      this.videoComponent.resetMedia();
    }

    if (exit && !save) {
      this.route.navigate(['/site', this.HEADING]);
    }

    this.isDelete = false;
    this.isExit = false;
    this.cdr.detectChanges();
  }
}