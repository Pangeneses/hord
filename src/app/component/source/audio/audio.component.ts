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

import { AudioService } from 'src/app/service/audio.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { environment } from 'src/app/environments/environment';

import { AudioProps } from 'src/app/types/media.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-audio',
  imports: [CommonModule, FormsModule, BlinkDirective],
  templateUrl: './audio.component.html',
  styleUrl: './audio.component.scss',
})
export class AudioComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly AUDIO_REPO: string = environment.endpoints.cerberus.public;

  @Output() audio = new EventEmitter<void>();

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  @Input() maxSize = 268435456; // 256MB

  private destroy$ = new Subject<void>();

  index = 0;
  propertiesArray: AudioProps[] = [
    { type: '', size: 0, length: 0, url: '', file: new File([], '') },
  ];

  audioURL = '';

  constructor(
    private audioService: AudioService,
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
    this.propertiesArray = [{ type: '', size: 0, length: 0, url: '', file: new File([], '') }];
    this.audioURL = '';
  }

  async loadProps(doc: HtmlDocumentExtended): Promise<void> {
    this.propertiesArray = doc.audio.filter((u) => u).length
      ? await Promise.all(doc.audio.filter((u) => u).map((url) => this.audioPropsFromUrl(url)))
      : [{ type: '', size: 0, length: 0, url: '', file: new File([], '') }];

    this.index = 0;
    this.audioURL = this.propertiesArray[this.index].url
      ? `${this.AUDIO_REPO}/audio/${this.propertiesArray[this.index].url}`
      : '';
    this.cdr.detectChanges();
  }

  async audioPropsFromUrl(url: string): Promise<AudioProps> {
    const fullUrl = `${this.AUDIO_REPO}/audio/${url}`;
    const res = await fetch(fullUrl);
    const blob = await res.blob();
    const file = new File([blob], url, { type: blob.type });

    return new Promise((resolve) => {
      const audio = new Audio();
      audio.onloadedmetadata = () => {
        resolve({
          type: blob.type,
          size: blob.size,
          length: audio.duration,
          url,
          file,
        });
        URL.revokeObjectURL(audio.src);
      };
      audio.src = URL.createObjectURL(blob);
    });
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
    const audioEl = new Audio();

    audioEl.onloadedmetadata = () => {
      this.audioURL = tempUrl;
      this.isUploading = true;
      this.cdr.detectChanges();

      this.audioService.upload(file, 'audio').subscribe({
        next: (res) => {
          URL.revokeObjectURL(tempUrl);
          this.isUploading = false;
          this.propertiesArray[this.index] = {
            type: file.type,
            size: file.size,
            length: audioEl.duration,
            url: res.filename,
            file,
          };
          this.audioURL = `${this.AUDIO_REPO}/audio/${res.filename}`;
          this.cdr.detectChanges();
          this.audio.emit();
        },
        error: (err) => {
          URL.revokeObjectURL(tempUrl);
          this.isUploading = false;
          this.audioURL = '';
          console.error('upload failed', err);
        },
      });
    };

    audioEl.src = tempUrl;
    input.value = '';
  }

  onNew(): void {
    this.propertiesArray.push({
      type: '',
      size: 0,
      length: 0,
      url: '',
      file: new File([], ''),
    });
    this.audioURL = '';
    this.index = this.propertiesArray.length - 1;
    this.cdr.detectChanges();
  }

  onRemove(): void {
    if (!this.propertiesArray[this.index].url) {
      // empty slot — nothing on the server, just drop it (always keep one slot)
      if (this.propertiesArray.length > 1) {
        this.propertiesArray.splice(this.index, 1);
        this.index = Math.min(this.index, this.propertiesArray.length - 1);
        this.audioURL = this.propertiesArray[this.index].url
          ? `${this.AUDIO_REPO}/audio/${this.propertiesArray[this.index].url}`
          : '';
        this.cdr.detectChanges();
      }
      return;
    }

    this.audioService.delete('audio', this.propertiesArray[this.index].url).subscribe({
      next: () => {
        if (this.propertiesArray.length > 1) {
          this.propertiesArray.splice(this.index, 1);
        } else {
          this.propertiesArray[0] = {
            type: '',
            size: 0,
            length: 0,
            url: '',
            file: new File([], ''),
          };
        }
        this.index = 0;
        this.audioURL = this.propertiesArray[this.index].url
          ? `${this.AUDIO_REPO}/audio/${this.propertiesArray[this.index].url}`
          : '';
        this.cdr.detectChanges();
        this.audio.emit();
      },
      error: (err) => console.error('delete failed', err),
    });
  }

  deleteAll(): void {
    const urls = this.propertiesArray.map((p) => p.url).filter((u) => u);
    this.resetMedia();
    urls.forEach((url) =>
      this.audioService.delete('audio', url).subscribe({
        error: (err) => console.error('delete failed', url, err),
      }),
    );
  }

  onCopyURL(): void {
    const url = this.AUDIO_REPO + '/audio/' + this.propertiesArray[this.index].url;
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
    this.audioURL = this.propertiesArray[this.index].url
      ? `${this.AUDIO_REPO}/audio/${this.propertiesArray[this.index].url}`
      : '';
  }

  onNext(): void {
    if (this.index === this.propertiesArray.length - 1) return;
    this.index += 1;
    this.audioURL = this.propertiesArray[this.index].url
      ? `${this.AUDIO_REPO}/audio/${this.propertiesArray[this.index].url}`
      : '';
  }
}
