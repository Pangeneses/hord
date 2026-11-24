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
  ChangeDetectorRef,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, takeUntil } from 'rxjs';

import { UserService } from 'src/app/service/user.service';
import { RouterEventService } from 'src/app/service/router.event.service';
import { DocumentService } from 'src/app/service/document.service';
import { StreamService } from 'src/app/service/stream.service';
import { ChatService } from 'src/app/service/chat.service';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { CategoryEnum, RoleEnum, AllEnum } from 'src/app/types/enum.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';
import { Router } from '@angular/router';
import { ChatMessage } from 'src/app/types/chat.types';

@Component({
  selector: 'app-component-stream',
  imports: [CommonModule, FormsModule],
  templateUrl: './stream.component.html',
  styleUrl: './stream.component.scss',
})
export class StreamComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.photography.public;

  @ViewChild('livePlayer') livePlayer!: ElementRef<HTMLVideoElement>;

  @Input() CurrentUser: UserExtended | null = null;

  private destroy$ = new Subject<void>();

  liveMediaStream: MediaStream | null = null;

  RoleEnum = RoleEnum;

  CurrentDoc: HtmlDocumentExtended = {
    DocumentID: '',
    userID: this.CurrentUser ? this.CurrentUser.ID : '',
    title: '',
    info: '',
    heading: 'video',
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

  broadcastIndex = 0;

  chatInput = '';
  messages: ChatMessage[] = [];

  names: Record<string, string> = {};

  private chatSub?: Subscription;
  private pollSub?: Subscription;

  private querySub: any;

  isFullscreen = false;

  constructor(
    private userService: UserService,
    private routerEventService: RouterEventService,
    private documentService: DocumentService,
    private streamService: StreamService,
    private chatService: ChatService,
    private router: Router,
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
      .on('stream')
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
    this.chatSub?.unsubscribe();
    this.pollSub?.unsubscribe();
    this.chatService.leave();

    this.streamService.disconnectSocket();

    if (this.querySub) this.querySub.unsubscribe();

    if (this.CurrentDoc?.video.length === 0 && this.CurrentDoc?.html) {
      this.streamService.stopConsuming(this.CurrentDoc?.html);
    }

    this.destroy$.next();
    this.destroy$.complete();
  }

  load(id: string): void {
    this.documentService.getByID(id).subscribe((doc) => {
      this.CurrentDoc = doc;
      if (doc.html) {
        this.startViewing(doc.html);
        this.chatService.join(doc.html);
        this.chatSub = this.chatService.messages$.subscribe((msgs) => {
          this.messages = msgs;
          this.resolveNames(msgs);
        });
        this.pollSub = this.chatService.startPolling(1000).subscribe();
      }
    });
  }

  async startViewing(streamId: string): Promise<void> {
    this.streamService.connectSocket();
    try {
      this.liveMediaStream = await this.streamService.startConsuming(streamId);
      this.cdr.detectChanges();
      setTimeout(() => {
        if (this.livePlayer?.nativeElement) {
          const video = this.livePlayer.nativeElement;
          video.srcObject = this.liveMediaStream;
          video.onloadedmetadata = () => {
            video
              .play()
              .then(() => console.log('playing'))
              .catch((e) => console.error('play error', e));
          };
          video.onerror = (e) => console.error('video error', e);
        }
      }, 200);
    } catch (err) {
      console.error('startViewing error', err);
    }
  }

  onLink(): void {
    const url = `${window.location.origin}/site/${this.CurrentDoc.DocumentID}`;
    navigator.clipboard.writeText(url);
  }

  onEdit(): void {
    this.router.navigate(['/site/broadcast']).then(() => {
      setTimeout(() => {
        this.routerEventService.emit('stream', 'load', { docID: this.CurrentDoc?.DocumentID });
      }, 100);
    });
  }

  onNew(): void {
    this.router.navigate(['/site/broadcast']);
    this.routerEventService.emit('stream', 'video', {});
  }

  private resolveNames(msgs: ChatMessage[]): void {
    for (const id of new Set(msgs.map((m) => m.UserID))) {
      if (id in this.names) continue;
      this.names[id] = '';
      this.userService.getPublicUserByID(id).subscribe({
        next: (user) => (this.names[id] = user.Username),
        error: () => (this.names[id] = 'Unknown'),
      });
    }
  }

  sendMessage(): void {
    const text = this.chatInput.trim();
    if (!text || !this.CurrentDoc?.html) return;
    this.chatInput = '';
    this.chatService.send(this.CurrentUser!.ID, text).subscribe();
  }

  onFullscreen() {
    this.isFullscreen = !this.isFullscreen;
    if (this.CurrentDoc.html) {
      this.startViewing(this.CurrentDoc.html);
    }
    this.cdr.detectChanges();
  }
}
