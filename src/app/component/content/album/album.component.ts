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
  ElementRef,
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
  selector: 'app-component-album',
  imports: [CommonModule],
  templateUrl: './album.component.html',
  styleUrl: './album.component.scss',
})
export class AlbumComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.photography.public;

  @ViewChild('videoPlayer') videoPlayer!: ElementRef<HTMLVideoElement>;

  @Input() CurrentUser: UserExtended | null = null;

  RoleEnum = RoleEnum;

  private destroy$ = new Subject<void>();

  CurrentDoc: HtmlDocumentExtended = {
    DocumentID: '',
    userID: this.CurrentUser ? this.CurrentUser.ID : '',
    title: '',
    info: '',
    heading: 'album',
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

  recordIndex = 0;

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
      this.recordIndex = 0;
    });
  }

  onLink(): void {
    const url = `${window.location.origin}/site/${this.CurrentDoc.DocumentID}`;
    navigator.clipboard.writeText(url);
  }

  onEdit(): void {
    this.router.navigate(['/site/record']).then(() => {
      setTimeout(() => {
        this.routerEventService.emit('album', 'load', { docID: this.CurrentDoc?.DocumentID });
      }, 100);
    });
  }

  onNew(): void {
    this.router.navigate(['/site/record']);
    this.routerEventService.emit('site', 'album', {});
  }

  onVideoPrev() {
    if (this.recordIndex === 0) return;
    this.recordIndex -= 1;
  }

  onVideoNext() {
    if (this.recordIndex === this.CurrentDoc.video.length - 1) return;
    this.recordIndex += 1;
  }

  onFullscreen() {
    this.isFullscreen = !this.isFullscreen;
  }

  onVideoEnded(): void {
    if (this.recordIndex < this.CurrentDoc.video.length - 1) {
      this.recordIndex += 1;
      setTimeout(() => {
        this.videoPlayer.nativeElement.load();
        this.videoPlayer.nativeElement.play();
      }, 100);
    }
  }
}
