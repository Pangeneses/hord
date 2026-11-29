import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  AfterViewInit,
  ViewChild,
  ElementRef,
  ChangeDetectorRef,
  Output,
  EventEmitter,
  Input,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';

import { VideoService } from 'src/app/service/video.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { environment } from 'src/app/environments/environment';

import { VideoProps } from 'src/app/types/media.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-video',
  imports: [CommonModule, FormsModule, BlinkDirective],
  templateUrl: './video.component.html',
  styleUrl: './video.component.scss',
})
export class VideoComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly VIDEO_REPO: string = environment.endpoints.cerberus.public;

  @Output() video = new EventEmitter<void>();

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  @Input() maxSize = 4294967296; // 4GB

  private destroy$ = new Subject<void>();

  index = 0;
  propertiesArray: VideoProps[] = [
    { type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') },
  ];

  videoURL = '';

  constructor(
    private videoService: VideoService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  resetMedia(): void {
    this.index = 0;
    this.propertiesArray = [
      { type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') },
    ];
    this.videoURL = '';
  }

  async loadProps(doc: HtmlDocumentExtended): Promise<void> {
    this.propertiesArray = doc.video.filter((u) => u).length
      ? await Promise.all(doc.video.filter((u) => u).map((url) => this.videoPropsFromUrl(url)))
      : [{ type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') }];

    this.index = 0;
    this.videoURL = this.propertiesArray[this.index].url
      ? `${this.VIDEO_REPO}/video/${this.propertiesArray[this.index].url}`
      : '';
    this.cdr.detectChanges();
  }

  videoPropsFromUrl(url: string): Promise<VideoProps> {
    const src = `${this.VIDEO_REPO}/video/${url}`;

    const head$ = fetch(src, { method: 'HEAD' })
      .then((res) => ({
        type: res.headers.get('Content-Type') ?? '',
        size: Number(res.headers.get('Content-Length') ?? 0),
      }))
      .catch(() => ({ type: '', size: 0 }));

    const meta$ = new Promise<{ width: number; height: number }>((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.onloadedmetadata = () => {
        resolve({ width: video.videoWidth, height: video.videoHeight });
        video.removeAttribute('src');
        video.load();
      };
      video.onerror = () => reject(new Error(`Failed to load video metadata: ${src}`));
      video.src = src;
    });

    return Promise.all([head$, meta$]).then(([head, meta]) => ({
      type: head.type,
      size: head.size,
      width: meta.width,
      height: meta.height,
      aspect: meta.height ? meta.width / meta.height : 0,
      url,
      file: new File([], url.split('/').pop() ?? '', { type: head.type }),
    }));
  }

  onClick(): void {
    if (this.propertiesArray[this.index].url) return;
    this.fileInput.nativeElement.click();
  }

  isUploading = false;

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];

    if (file.size > this.maxSize) {
      alert(`File too large — max ${this.maxSize / 1024 / 1024}MB`);
      input.value = '';
      return;
    }

    const tempUrl = URL.createObjectURL(file);
    const videoEl = document.createElement('video');

    videoEl.onloadedmetadata = () => {
      this.videoURL = tempUrl;
      this.isUploading = true;
      this.cdr.detectChanges();

      this.videoService.upload(file, 'video').subscribe({
        next: (res) => {
          URL.revokeObjectURL(tempUrl);
          this.isUploading = false;
          this.propertiesArray[this.index] = {
            type: file.type,
            size: file.size,
            width: videoEl.videoWidth,
            height: videoEl.videoHeight,
            aspect: videoEl.videoWidth / videoEl.videoHeight,
            url: res.filename,
            file,
          };
          this.videoURL = `${this.VIDEO_REPO}/video/${res.filename}`;
          this.cdr.detectChanges();
          this.video.emit();
        },
        error: (err) => {
          URL.revokeObjectURL(tempUrl);
          this.isUploading = false;
          this.videoURL = '';
          this.cdr.detectChanges();
          console.error('upload failed', err);
        },
      });
    };

    videoEl.src = tempUrl;
    input.value = '';
  }

  onNew(): void {
    this.propertiesArray.push({
      type: '',
      size: 0,
      width: 0,
      height: 0,
      aspect: 0,
      url: '',
      file: new File([], ''),
    });
    this.videoURL = '';
    this.index = this.propertiesArray.length - 1;
    this.cdr.detectChanges();
  }

  onRemove(): void {
    if (!this.propertiesArray[this.index].url) {
      // empty slot — nothing on the server, just drop it (always keep one slot)
      if (this.propertiesArray.length > 1) {
        this.propertiesArray.splice(this.index, 1);
        this.index = Math.min(this.index, this.propertiesArray.length - 1);
        this.videoURL = this.propertiesArray[this.index].url
          ? `${this.VIDEO_REPO}/video/${this.propertiesArray[this.index].url}`
          : '';
        this.cdr.detectChanges();
      }
      return;
    }

    this.videoService.delete('video', this.propertiesArray[this.index].url).subscribe({
      next: () => {
        if (this.propertiesArray.length > 1) {
          this.propertiesArray.splice(this.index, 1);
        } else {
          this.propertiesArray[0] = {
            type: '',
            size: 0,
            width: 0,
            height: 0,
            aspect: 0,
            url: '',
            file: new File([], ''),
          };
        }
        this.index = 0;
        this.videoURL = this.propertiesArray[this.index].url
          ? `${this.VIDEO_REPO}/video/${this.propertiesArray[this.index].url}`
          : '';
        this.cdr.detectChanges();
        this.video.emit();
      },
      error: (err) => console.error('delete failed', err),
    });
  }

  deleteAll(): void {
    const urls = this.propertiesArray.map((p) => p.url).filter((u) => u);
    this.resetMedia();
    urls.forEach((url) =>
      this.videoService.delete('video', url).subscribe({
        error: (err) => console.error('delete failed', url, err),
      }),
    );
  }

  onCopyURL(): void {
    const url = this.VIDEO_REPO + '/video/' + this.propertiesArray[this.index].url;
    if (url) navigator.clipboard.writeText(url);
  }

  onIndexUp(): void {
    if (this.index === 0) return;
    const tmp = this.propertiesArray[this.index];
    this.propertiesArray[this.index] = this.propertiesArray[this.index - 1];
    this.propertiesArray[this.index - 1] = tmp;
    this.propertiesArray = [...this.propertiesArray];
    this.index -= 1;
  }

  onIndexDown(): void {
    if (this.index === this.propertiesArray.length - 1) return;
    const tmp = this.propertiesArray[this.index];
    this.propertiesArray[this.index] = this.propertiesArray[this.index + 1];
    this.propertiesArray[this.index + 1] = tmp;
    this.propertiesArray = [...this.propertiesArray];
    this.index += 1;
  }

  onPrev(): void {
    if (this.index === 0) return;
    this.index -= 1;
    this.videoURL = this.propertiesArray[this.index].url
      ? `${this.VIDEO_REPO}/video/${this.propertiesArray[this.index].url}`
      : '';
  }

  onNext(): void {
    if (this.index === this.propertiesArray.length - 1) return;
    this.index += 1;
    this.videoURL = this.propertiesArray[this.index].url
      ? `${this.VIDEO_REPO}/video/${this.propertiesArray[this.index].url}`
      : '';
  }
}
