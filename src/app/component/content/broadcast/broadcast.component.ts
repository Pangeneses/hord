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
import { Subject, Subscription, takeUntil, firstValueFrom } from 'rxjs';

import { UserService } from 'src/app/service/user.service';
import { RouterEventService } from 'src/app/service/router.event.service';
import { DocumentService } from 'src/app/service/document.service';
import { VideoService } from 'src/app/service/video.service';
import { StreamService } from 'src/app/service/stream.service';
import { ChatService } from 'src/app/service/chat.service';

import { InfoComponent } from '../../source/info/info.component';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { RoleEnum } from 'src/app/types/enum.types';
import { HtmlDocument, HtmlDocumentExtended } from 'src/app/types/document.types';
import { ChatMessage } from 'src/app/types/chat.types';

const RECORDING_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'];

@Component({
  selector: 'app-component-broadcast',
  imports: [CommonModule, FormsModule, InfoComponent],
  templateUrl: './broadcast.component.html',
  styleUrl: './broadcast.component.scss',
})
export class BroadcastComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;
  readonly HEADING = 'stream';

  @ViewChild(InfoComponent) infoComponent!: InfoComponent;
  @ViewChild('localPreview', { static: false }) localPreview!: ElementRef<HTMLVideoElement>;

  @Input() CurrentUser: UserExtended | null = null;

  private destroy$ = new Subject<void>();

  private mediaRecorder?: MediaRecorder;
  private recordedChunks: Blob[] = [];

  CurrentDoc: HtmlDocumentExtended | null = null;

  RoleEnum = RoleEnum;
  userRole = RoleEnum.Guest;

  isLive = false;

  localStream: MediaStream | null = null;
  streamId: string | null = null;

  chatInput = '';
  messages: ChatMessage[] = [];

  names: Record<string, string> = {};

  private chatSub?: Subscription;
  private pollSub?: Subscription;

  constructor(
    private userService: UserService,
    private routerEventService: RouterEventService,
    private documentService: DocumentService,
    private videoService: VideoService,
    private streamService: StreamService,
    private chatService: ChatService,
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
        if (event === 'load' && payload?.docID) {
          this.documentService.getByID(payload.docID).subscribe((document) => {
            this.CurrentDoc = document;
            this.cdr.detectChanges();
          });
        }
      });
  }

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {}

  ngOnDestroy(): void {
    // Leaving mid-stream: release the camera and the producer. The recording
    // can't finish uploading once the page is gone, so it is discarded.
    if (this.isLive) this.stopBroadcast(false);
    this.destroy$.next();
    this.destroy$.complete();
  }

  get archiveURL(): string {
    const file = this.CurrentDoc?.video?.[0];
    return file && !this.isLive ? `${this.IMAGE_REPO}/video/${file}` : '';
  }

  get canStart(): boolean {
    if (this.archiveURL) return false;
    const info = this.infoComponent;
    return !!info && !!info.title() && !!info.info() && info.filter().category !== 'All';
  }

  onExit(): void {
    if (this.isLive) return;
    this.route.navigate(['/site', this.HEADING]);
  }

  onToggleMode(): void {
    if (!this.isLive) {
      if (this.archiveURL) return;
      this.startBroadcast();
    } else {
      this.stopBroadcast();
    }
  }

  onDelete(): void {
    if (this.isLive) this.stopBroadcast(false);

    if (this.CurrentDoc?.DocumentID) {
      this.documentService.delete(this.CurrentDoc.DocumentID).subscribe({
        error: (err) => console.error('Delete failed', err),
      });
      this.CurrentDoc = null;
    }

    this.route.navigate(['/site', this.HEADING]);
  }

  /* ===================== LIVE ===================== */

  async startBroadcast(): Promise<void> {
    if (!this.CurrentUser?.ID) {
      alert('No valid user; cannot start stream.');
      return;
    }

    if (!this.infoComponent.title() || !this.infoComponent.info()) {
      alert('Title and info are required.');
      return;
    }

    if (this.infoComponent.filter().category === 'All') {
      alert('Cannot start stream: required category selection.');
      return;
    }

    this.streamService.connectSocket();

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1920, height: 1080 },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });

      this.isLive = true;
      this.cdr.detectChanges();

      this.localPreview.nativeElement.srcObject = this.localStream;

      this.streamId = await this.streamService.startProducing(this.localStream);

      const payload: HtmlDocument = {
        userID: this.CurrentUser.ID,
        title: this.infoComponent.title(),
        info: this.infoComponent.info(),
        heading: this.HEADING,
        category: this.infoComponent.filter().category,
        subcategory: this.infoComponent.filter().subcategory,
        html: this.streamId,
        css: '',
        img: [],
        audio: [],
        video: [],
        draft: false,
      };

      this.CurrentDoc = this.CurrentDoc?.DocumentID
        ? await firstValueFrom(this.documentService.patch(this.CurrentDoc.DocumentID, payload))
        : await firstValueFrom(this.documentService.create(payload));

      this.startRecording();

      this.chatService.join(this.streamId);
      this.chatSub = this.chatService.messages$.subscribe((msgs) => {
        this.messages = msgs;
        this.resolveNames(msgs);
      });
      this.pollSub = this.chatService.startPolling(1000).subscribe();
    } catch (err) {
      console.error('startBroadcast error', err);
      this.stopBroadcast(false);
      alert('Failed to start broadcast');
    }
  }

  stopBroadcast(save = true): void {
    if (!save && this.mediaRecorder) this.mediaRecorder.onstop = null;
    this.stopRecording();

    this.chatSub?.unsubscribe();
    this.pollSub?.unsubscribe();
    this.chatSub = undefined;
    this.pollSub = undefined;
    if (this.streamId) this.chatService.deleteStream(this.streamId).subscribe();
    this.chatService.leave();

    if (this.streamId) this.streamService.stopProducing(this.streamId);
    this.streamService.disconnectSocket();

    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = null;

    this.isLive = false;
    this.streamId = null;
  }

  startRecording(): void {
    if (!this.localStream) return;

    const mimeType = RECORDING_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
    const type = mimeType.split(';')[0] || 'video/webm';
    const ext = type === 'video/mp4' ? 'mp4' : 'webm';

    this.recordedChunks = [];
    this.mediaRecorder = new MediaRecorder(this.localStream, mimeType ? { mimeType } : undefined);

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.recordedChunks.push(e.data);
    };

    this.mediaRecorder.onstop = () => {
      const blob = new Blob(this.recordedChunks, { type });
      const file = new File([blob], `stream-${Date.now()}.${ext}`, { type });
      this.recordedChunks = [];

      this.videoService.upload(file, 'video').subscribe({
        next: (res) => {
          const doc = this.CurrentDoc;
          if (!doc?.DocumentID) {
            this.route.navigate(['/site', this.HEADING]);
            return;
          }
          this.documentService
            .patch(doc.DocumentID, { html: '', video: [res.filename] })
            .subscribe({
              next: (updated) => {
                this.CurrentDoc = updated;
                this.route.navigate(['/site', this.HEADING]);
              },
              error: (err) => console.error('archive save failed', err),
            });
        },
        error: (err) => {
          console.error('upload failed', err);
          alert('Recording upload failed.');
        },
      });
    };

    this.mediaRecorder.start(1000);
  }

  stopRecording(): void {
    if (this.mediaRecorder?.state !== 'inactive') this.mediaRecorder?.stop();
  }

  /* ===================== CHAT ===================== */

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
    if (!text || !this.streamId || !this.CurrentUser?.ID) return;
    this.chatInput = '';
    this.chatService.send(this.CurrentUser.ID, text).subscribe();
  }
}