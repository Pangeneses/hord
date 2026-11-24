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
import { Subject, Subscription, takeUntil, firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';

import { UserService } from 'src/app/service/user.service';
import { RouterEventService } from 'src/app/service/router.event.service';
import { DocumentService } from 'src/app/service/document.service';
import { VideoService } from 'src/app/service/video.service';
import { StreamService } from 'src/app/service/stream.service';
import { ChatService } from 'src/app/service/chat.service';

import { InfoComponent } from '../../source/info/info.component';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { CategoryEnum, AllEnum, RoleEnum } from 'src/app/types/enum.types';
import { HtmlDocument, HtmlDocumentExtended } from 'src/app/types/document.types';
import { ChatMessage } from 'src/app/types/chat.types';
import { VideoProps } from 'src/app/types/media.types';

@Component({
  selector: 'app-component-broadcast',
  imports: [CommonModule, FormsModule, InfoComponent],
  templateUrl: './broadcast.component.html',
  styleUrl: './broadcast.component.scss',
})
export class BroadcastComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.photography.public;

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

  filmIndex = 0;
  videoIndex = 0;
  videoProps: VideoProps[] = [
    { type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') },
  ];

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
      .on('stream')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
        if (event === 'load' && payload?.['docID']) {
          this.documentService.getByID(payload.docID).subscribe((document) => {
            this.CurrentDoc = document;
            this.loadProps(this.CurrentDoc).then(() => {
              this.cdr.detectChanges();
            });
          });
        } else if (!this.CurrentDoc && this.CurrentUser) {
          const doc: HtmlDocument = {
            userID: this.CurrentUser.ID,
            title: '',
            info: '',
            heading: 'stream',
            category: CategoryEnum.All,
            subcategory: AllEnum.All,
            html: '',
            css: '',
            img: [],
            audio: [],
            video: [],
            draft: true,
          };
          this.documentService.create(doc).subscribe((document) => {
            this.CurrentDoc = document;
          });
        }
      });
  }

  ngAfterViewInit(): void {}
  ngOnChanges(changes: SimpleChanges): void {}

  ngOnDestroy(): void {
    this.chatSub?.unsubscribe();
    this.pollSub?.unsubscribe();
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
    this.route.navigate(['/site/stream']);
  }

  onToggleMode(): void {
    if (!this.isLive) {
      if (this.archiveURL) return;
      this.startBroadcast();
    } else {
      this.stopBroadcast();
    }
  }

  // ── Upload mode ──────────────────────────────────────────────

  onDelete(): void {
    if (this.isLive) this.stopBroadcast(false);

    if (this.CurrentDoc?.DocumentID) {
      this.documentService.delete(this.CurrentDoc.DocumentID).subscribe({
        error: (err) => console.error('Delete failed', err),
      });
      this.CurrentDoc = null;
    }

    this.route.navigate(['/site/stream']);
  }

  // ── Live mode ────────────────────────────────────────────────

  async startBroadcast(): Promise<void> {
    if (!this.infoComponent.title() || !this.infoComponent.info()) {
      alert('Title and info are required.');
      return;
    }

    if (this.infoComponent.filter().category === 'All') {
      alert('Cannot start stream: required category selection.');
      return;
    }

    if (!this.CurrentDoc) {
      if (!this.CurrentUser) {
        alert('No valid user; cannot start stream.');
        return;
      }
      this.CurrentDoc = await firstValueFrom(
        this.documentService.create({
          userID: this.CurrentUser.ID,
          title: '',
          info: '',
          heading: 'stream',
          category: CategoryEnum.All,
          subcategory: AllEnum.All,
          html: '',
          css: '',
          img: [],
          audio: [],
          video: [],
          draft: true,
        }),
      );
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

      this.CurrentDoc!.title = this.infoComponent.title();
      this.CurrentDoc!.info = this.infoComponent.info();
      this.CurrentDoc!.heading = 'stream';
      this.CurrentDoc!.category = this.infoComponent.filter().category;
      this.CurrentDoc!.subcategory = this.infoComponent.filter().subcategory;
      this.CurrentDoc!.html = this.streamId;
      this.CurrentDoc!.draft = false;

      this.documentService.patch(this.CurrentDoc!.DocumentID, this.CurrentDoc!).subscribe();

      this.startRecording();

      this.chatService.join(this.streamId!);
      this.chatSub = this.chatService.messages$.subscribe((msgs) => {
        this.messages = msgs;
        this.resolveNames(msgs);
      });
      this.pollSub = this.chatService.startPolling(1000).subscribe();
    } catch (err) {
      this.isLive = false;
      console.error('startBroadcast error', err);
      alert('Failed to start broadcast');
    }
  }

  stopBroadcast(save = true): void {
    if (!save && this.mediaRecorder) this.mediaRecorder.onstop = null;
    this.stopRecording();
    this.chatSub?.unsubscribe();
    this.pollSub?.unsubscribe();
    if (this.streamId) this.chatService.deleteStream(this.streamId).subscribe();
    this.chatService.leave();
    this.streamService.disconnectSocket();
    if (this.localStream) this.localStream.getTracks().forEach((t) => t.stop());
    if (this.streamId) this.streamService.stopProducing(this.streamId);
    this.isLive = false;
    this.streamId = null;
  }

  startRecording(): void {
    if (!this.localStream) return;
    this.recordedChunks = [];
    this.mediaRecorder = new MediaRecorder(this.localStream, { mimeType: 'video/webm' });

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.recordedChunks.push(e.data);
    };

    this.mediaRecorder.onstop = () => {
      const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
      const file = new File([blob], `stream-${Date.now()}.webm`, { type: 'video/webm' });
      this.videoService.upload(file, 'video').subscribe({
        next: (res: any) => {
          if (this.CurrentDoc) {
            this.CurrentDoc.html = '';
            this.CurrentDoc.video = [res.filename];
            this.documentService.patch(this.CurrentDoc.DocumentID, this.CurrentDoc).subscribe();
          }
          this.route.navigate(['/site/stream']);
        },
        error: (err) => console.error('upload failed', err),
      });
    };

    this.mediaRecorder.start(1000);
  }

  stopRecording(): void {
    this.mediaRecorder?.stop();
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
    if (!text || !this.streamId) return;
    this.chatInput = '';
    this.chatService.send(this.CurrentUser!.ID, text).subscribe();
  }

  openViewerPreview(): void {
    if (this.streamId) window.open(`/stream?id=${this.streamId}`, '_blank');
  }

  async loadProps(doc: HtmlDocumentExtended): Promise<void> {
    this.videoProps = doc.video.filter((u) => u).length
      ? await Promise.all(doc.video.filter((u) => u).map((url) => this.videoPropsFromUrl(url)))
      : [{ type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') }];
    this.videoIndex = 0;
  }

  async videoPropsFromUrl(url: string): Promise<VideoProps> {
    const fullUrl = `${this.IMAGE_REPO}/video/${url}`;
    const res = await fetch(fullUrl);
    const blob = await res.blob();
    const file = new File([blob], url, { type: blob.type });
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.onloadedmetadata = () => {
        resolve({
          type: blob.type,
          size: blob.size,
          width: video.videoWidth,
          height: video.videoHeight,
          aspect: video.videoWidth / video.videoHeight,
          url,
          file,
        });
        URL.revokeObjectURL(video.src);
      };
      video.src = URL.createObjectURL(blob);
    });
  }
}
