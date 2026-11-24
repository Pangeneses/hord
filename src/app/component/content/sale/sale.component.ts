import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { CategoryEnum, RoleEnum, AllEnum } from 'src/app/types/enum.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

type SaleMedia = { kind: 'image' | 'video'; url: string };

@Component({
  selector: 'app-component-sale',
  imports: [CommonModule, BlinkDirective],
  templateUrl: './sale.component.html',
  styleUrl: './sale.component.scss',
})
export class SaleComponent implements OnChanges {
  readonly IMAGE_REPO: string = environment.endpoints.cerberus.public;

  RoleEnum = RoleEnum;

  @Input() CurrentUser: UserExtended | null = null;
  @Input() CurrentDoc: HtmlDocumentExtended = {
    DocumentID: '',
    userID: '',
    title: '',
    info: '',
    heading: 'shop',
    category: CategoryEnum.Shop,
    subcategory: AllEnum.All,
    html: '',
    css: '',
    img: [],
    audio: [],
    video: [],
    draft: true,
    CreatedDate: '',
  };

  @Output() back = new EventEmitter<void>();
  @Output() edit = new EventEmitter<void>();

  mediaIndex = 0;
  isFullscreen = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['CurrentDoc']) {
      this.mediaIndex = 0;
      this.isFullscreen = false;
    }
  }

  get canEdit(): boolean {
    return (
      this.CurrentUser?.Role === RoleEnum.Baphomet && this.CurrentDoc.userID === this.CurrentUser?.ID
    );
  }

  get media(): SaleMedia[] {
    return [
      ...this.CurrentDoc.img.filter((u) => u).map((url) => ({ kind: 'image' as const, url })),
      ...this.CurrentDoc.video.filter((u) => u).map((url) => ({ kind: 'video' as const, url })),
    ];
  }

  get currentMedia(): SaleMedia | null {
    return this.media[this.mediaIndex] ?? null;
  }

  onBack(): void {
    this.back.emit();
  }

  onEdit(): void {
    this.edit.emit();
  }

  onLink(): void {
    navigator.clipboard.writeText(`${window.location.origin}/site/${this.CurrentDoc.DocumentID}`);
  }

  onPrev(): void {
    if (this.mediaIndex > 0) this.mediaIndex -= 1;
  }

  onNext(): void {
    if (this.mediaIndex < this.media.length - 1) this.mediaIndex += 1;
  }

  onFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
  }
}
