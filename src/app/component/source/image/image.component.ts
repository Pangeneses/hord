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
  readonly IMAGE_REPO: string = environment.endpoints.photography.public;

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
    const fullUrl = `${this.IMAGE_REPO}/image/${url}`;
    const res = await fetch(fullUrl);
    const blob = await res.blob();
    const file = new File([blob], url, { type: blob.type });

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          type: blob.type,
          size: blob.size,
          width: img.naturalWidth,
          height: img.naturalHeight,
          aspect: img.naturalWidth / img.naturalHeight,
          url,
          file,
        });
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(blob);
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
    const img = new Image();

    img.onload = () => {
      this.imgURL = tempUrl;
      this.isUploading = true;
      this.cdr.detectChanges();

      this.imageService.upload(file, 'image').subscribe({
        next: (res) => {
          URL.revokeObjectURL(tempUrl);
          this.isUploading = false;
          this.propertiesArray[this.index] = {
            type: file.type,
            size: file.size,
            width: img.naturalWidth,
            height: img.naturalHeight,
            aspect: img.naturalWidth / img.naturalHeight,
            url: res.filename,
            file,
          };
          this.imgURL = `${this.IMAGE_REPO}/image/${res.filename}`;
          this.cdr.detectChanges();

          this.image.emit();
        },
        error: (err) => {
          URL.revokeObjectURL(tempUrl);
          this.isUploading = false;
          this.imgURL = this.IMAGE_REPO + '/click.webp';
          console.error('upload failed', err);
        },
      });
    };

    img.src = tempUrl;
    input.value = '';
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
    if (!this.propertiesArray[this.index].url) return;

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
