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
import { Router } from '@angular/router';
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
import { ChatMessage } from 'src/app/types/chat.types';

@Component({
  selector: 'app-component-stream',
  imports: [CommonModule, FormsModule],
  templateUrl: './stream.component.html',
  styleUrl: './stream.component.scss',
})
export class StreamComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;
  readonly HEADING = 'stream';

  private player?: ElementRef<HTMLVideoElement>;

  // The template swaps the <video #livePlayer> element when fullscreen toggles;
  // attach the existing live stream to whichever element is current.
  @ViewChild('livePlayer') set livePlayer(el: ElementRef<HTMLVideoElement> | undefined) {
    this.player = el;
    this.attachPlayer();
  }

  @Input() CurrentUser: UserExtended | null = null;

  private destroy$ = new Subject<void>();

  liveMediaStream: MediaStream | null = null;

  RoleEnum = RoleEnum;

  CurrentDoc: HtmlDocumentExtended = this.blankDocument();

  platform: string = '';

  userRole = RoleEnum.Guest;

  broadcastIndex = 0;

  chatInput = '';
  messages: ChatMessage[] = [];

  names: Record<string, string> = {};

  private chatSub?: Subscription;
  private pollSub?: Subscription;

  private consumingId = '';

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
      .on(this.HEADING)
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.docID) {
          this.load(payload.docID);
        }
      });
  }

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {}

  ngOnDestroy(): void {
    this.stopLive();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private blankDocument(): HtmlDocumentExtended {
    return {
      DocumentID: '',
      userID: '',
      title: '',
      info: '',
      heading: this.HEADING,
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
  }

  get isLive(): boolean {
    return this.CurrentDoc.video.length === 0 && this.CurrentDoc.html !== '';
  }

  /* ===================== LOAD ===================== */

  load(id: string): void {
    this.documentService.getByID(id).subscribe((doc) => {
      this.stopLive();
      this.CurrentDoc = doc;
      this.cdr.detectChanges();

      if (this.isLive) {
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
      this.consumingId = streamId;
      this.attachPlayer();
    } catch (err) {
      console.error('startViewing error', err);
    }
  }

  private attachPlayer(): void {
    const video = this.player?.nativeElement;
    if (!video || !this.liveMediaStream || video.srcObject === this.liveMediaStream) return;

    video.srcObject = this.liveMediaStream;
    video.onloadedmetadata = () => {
      video.play().catch((e) => console.error('play error', e));
    };
    video.onerror = (e) => console.error('video error', e);
  }

  // Tears down the previous live view before another document loads or on leave.
  private stopLive(): void {
    this.chatSub?.unsubscribe();
    this.pollSub?.unsubscribe();
    this.chatSub = undefined;
    this.pollSub = undefined;
    this.chatService.leave();

    if (this.consumingId) {
      this.streamService.stopConsuming(this.consumingId);
      this.consumingId = '';
    }
    this.streamService.disconnectSocket();

    this.liveMediaStream = null;
    this.messages = [];
  }

  /* ===================== UI ===================== */

  onLink(): void {
    const url = `${window.location.origin}/site/${this.CurrentDoc.DocumentID}`;
    navigator.clipboard.writeText(url);
  }

  onEdit(): void {
    this.router.navigate(['/site/broadcast']).then(() => {
      setTimeout(() => {
        this.routerEventService.emit(this.HEADING, 'load', { docID: this.CurrentDoc.DocumentID });
      }, 100);
    });
  }

  onNew(): void {
    this.router.navigate(['/site/broadcast']);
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
    if (!text || !this.CurrentUser?.ID || !this.isLive) return;
    this.chatInput = '';
    this.chatService.send(this.CurrentUser.ID, text).subscribe();
  }

  onFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    this.cdr.detectChanges();
  }
}