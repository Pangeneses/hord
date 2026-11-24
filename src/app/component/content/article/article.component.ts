import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  Input,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  AfterViewInit,
} from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { RenderHTMLComponent } from '../../utility/renderHTML/render.html.component';

import { UserService } from 'src/app/service/user.service';
import { RouterEventService } from 'src/app/service/router.event.service';
import { DocumentService } from 'src/app/service/document.service';

import { environment } from 'src/app/environments/environment';

import { UserExtended } from 'src/app/types/user.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';
import { RoleEnum, CategoryEnum, AllEnum } from 'src/app/types/enum.types';

@Component({
  selector: 'app-component-article',
  imports: [CommonModule, RenderHTMLComponent],
  templateUrl: './article.component.html',
  styleUrl: './article.component.scss',
})
export class ArticleComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  readonly IMAGE_REPO: string = environment.endpoints.photography.public;

  RoleEnum = RoleEnum;

  @Input() CurrentUser: UserExtended | null = null;

  private destroy$ = new Subject<void>();

  platform: string = '';
  userRole = RoleEnum.Guest;

  CurrentDoc: HtmlDocumentExtended = {
    DocumentID: '',
    userID: this.CurrentUser ? this.CurrentUser.ID : '',
    title: '',
    info: '',
    heading: 'article',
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
      .on('article')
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
    });
  }

  onLink(): void {
    const url = `${window.location.origin}/site/${this.CurrentDoc.DocumentID}`;
    navigator.clipboard.writeText(url);
  }

  onEdit(): void {
    this.router.navigate(['/site/compose']).then(() => {
      setTimeout(() => {
        this.routerEventService.emit('article', 'load', { docID: this.CurrentDoc.DocumentID });
      }, 100);
    });
  }

  onNew(): void {
    this.router.navigate(['/site/compose']);
    this.routerEventService.emit('site', 'article', {});
  }
}
