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
import { Subject, firstValueFrom } from 'rxjs';

import { ImageService } from 'src/app/service/image.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { environment } from 'src/app/environments/environment';

import { ImageProps } from 'src/app/types/media.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

@Component({
  selector: 'app-component-image',
  imports: [CommonModule, FormsModule, BlinkDirective],
  templateUrl: './image.component.html',
  styleUrl: './image.component.scss',
})
export class ImageComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;

  @Output() image = new EventEmitter<void>();

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  @Input() maxSize = 33554432; // 32MB

  private destroy$ = new Subject<void>();

  index = 0;
  propertiesArray: ImageProps[] = [
    { type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') },
  ];

  imgURL = this.IMAGE_REPO + '/click.webp';

  constructor(
    private imageService: ImageService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {}

  resetMedia(): void {
    this.index = 0;
    this.propertiesArray = [
      { type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') },
    ];
    this.imgURL = this.IMAGE_REPO + '/click.webp';
  }

  async loadProps(doc: HtmlDocumentExtended): Promise<void> {
    this.propertiesArray = doc.img.filter((u) => u).length
      ? await Promise.all(doc.img.filter((u) => u).map((url) => this.imgPropsFromUrl(url)))
      : [{ type: '', size: 0, width: 0, height: 0, aspect: 0, url: '', file: new File([], '') }];

    this.index = 0;
    this.imgURL = this.propertiesArray[this.index].url
      ? `${this.IMAGE_REPO}/image/${this.propertiesArray[this.index].url}`
      : this.IMAGE_REPO + '/click.webp';
    this.cdr.detectChanges();
  }

  async imgPropsFromUrl(url: string): Promise<ImageProps> {
    const props: ImageProps = {
      type: '',
      size: 0,
      width: 0,
      height: 0,
      aspect: 0,
      url,
      file: new File([], url),
    };

    try {
      const res = await fetch(`${this.IMAGE_REPO}/image/${url}`, { method: 'HEAD' });
      props.type = res.headers.get('Content-Type') ?? '';
      props.size = Number(res.headers.get('Content-Length') ?? 0);
    } catch (err) {
      console.error('image HEAD failed', url, err);
    }

    return props;
  }

  onImageLoad(event: Event): void {
    const props = this.propertiesArray[this.index];
    if (!props?.url || props.width) return;

    const img = event.target as HTMLImageElement;
    props.width = img.naturalWidth;
    props.height = img.naturalHeight;
    props.aspect = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
    this.cdr.detectChanges();
  }

  onClick(): void {
    if (this.propertiesArray[this.index].url) return;
    this.fileInput.nativeElement.click();
  }

  isUploading = false;

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;

    const valid = files.filter(
      (f) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= this.maxSize,
    );
    const skipped = files.length - valid.length;
    if (skipped) {
      alert(`${skipped} file(s) skipped — jpg/png/webp only, max ${this.maxSize / 1024 / 1024}MB`);
    }
    if (!valid.length) return;

    this.isUploading = true;
    let slot = this.index;

    for (const [i, file] of valid.entries()) {
      // this.uploadProgress = `${i + 1} / ${valid.length}`;
      this.cdr.detectChanges();

      try {
        const size = await this.imageSize(file);
        const res = await firstValueFrom(this.imageService.upload(file, 'image'));

        const props: ImageProps = {
          type: file.type,
          size: file.size,
          width: size.width,
          height: size.height,
          aspect: size.width / size.height,
          url: res.filename,
          file,
        };

        if (this.propertiesArray[slot].url) {
          slot += 1;
          this.propertiesArray.splice(slot, 0, props);
        } else {
          this.propertiesArray[slot] = props;
        }

        this.index = slot;
        this.imgURL = `${this.IMAGE_REPO}/image/${res.filename}`;
        this.image.emit();
      } catch (err) {
        console.error('upload failed', file.name, err);
      }
    }

    this.propertiesArray = [...this.propertiesArray];
    this.isUploading = false;
    // this.uploadProgress = '';
    this.cdr.detectChanges();
  }

  private imageSize(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Unreadable image'));
      };
      img.src = url;
    });
  }

  onNew(): void {
    let props: ImageProps = {
      type: '',
      size: 0,
      width: 0,
      height: 0,
      aspect: 0,
      url: '',
      file: new File([], ''),
    };
    this.propertiesArray.push(props);
    this.imgURL = this.IMAGE_REPO + '/click.webp';
    this.index = this.propertiesArray.length - 1;
    this.cdr.detectChanges();
  }

  onRemove(): void {
    if (!this.propertiesArray[this.index].url) {
      // empty slot — nothing on the server, just drop it (always keep one slot)
      if (this.propertiesArray.length > 1) {
        this.propertiesArray.splice(this.index, 1);
        this.index = Math.min(this.index, this.propertiesArray.length - 1);
        this.imgURL = this.propertiesArray[this.index].url
          ? `${this.IMAGE_REPO}/image/${this.propertiesArray[this.index].url}`
          : this.IMAGE_REPO + '/click.webp';
        this.cdr.detectChanges();
      }
      return;
    }

    this.imageService.delete('image', this.propertiesArray[this.index].url).subscribe({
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
        this.imgURL = this.propertiesArray[this.index].url
          ? `${this.IMAGE_REPO}/image/${this.propertiesArray[this.index].url}`
          : this.IMAGE_REPO + '/click.webp';

        this.cdr.detectChanges();
        this.image.emit();
      },
      error: (err) => console.error('delete failed', err),
    });
  }

  deleteAll(): void {
    const urls = this.propertiesArray.map((p) => p.url).filter((u) => u);
    this.resetMedia();
    urls.forEach((url) =>
      this.imageService.delete('image', url).subscribe({
        error: (err) => console.error('delete failed', url, err),
      }),
    );
  }

  onCopyURL(): void {
    let url = '';
    url = this.IMAGE_REPO + '/image/' + this.propertiesArray[this.index].url;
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
    this.imgURL = this.propertiesArray[this.index].url
      ? `${this.IMAGE_REPO}/image/${this.propertiesArray[this.index].url}`
      : this.IMAGE_REPO + '/click.webp';
  }

  onNext(): void {
    if (this.index === this.propertiesArray.length - 1) return;
    this.index += 1;
    this.imgURL = this.propertiesArray[this.index].url
      ? `${this.IMAGE_REPO}/image/${this.propertiesArray[this.index].url}`
      : this.IMAGE_REPO + '/click.webp';
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
