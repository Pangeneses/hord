import {
  Component,
  OnInit,
  Input,
  OnDestroy,
  ViewChild,
  ChangeDetectorRef,
  HostListener,
  AfterViewInit,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, merge, Subject, takeUntil } from 'rxjs';

import { UserService } from 'src/app/service/user.service';
import { DocumentService } from 'src/app/service/document.service';
import { RouterEventService } from 'src/app/service/router.event.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { environment } from 'src/app/environments/environment';

import { TitleComponent } from '../../utility/title/title.component';
import { CalendarComponent } from '../../utility/calendar/calendar.component';
import { FooterComponent } from '../footer/footer.component';
import { PassportComponent } from '../../passport/passport/passport.component';
import {
  ListViewComponent,
  ListViewSelection,
  ListViewBrowse,
} from '../../utility/listView/list.view.component';

import { categoryTree, isStem, ListViewStem, RoleEnum } from 'src/app/types/enum.types';
import { UserExtended } from 'src/app/types/user.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

const SECTIONS = ['article', 'gallery', 'video', 'stream', 'album', 'shop'] as const;
type Section = (typeof SECTIONS)[number] | '';

const HEADERS = ['compose', 'shoot', 'film', 'broadcast', 'record', 'list', 'sale'];

let pageLoaded = false;

const EDITOR_SECTION: Record<string, string> = {
  compose: 'article',
  shoot: 'gallery',
  film: 'video',
  broadcast: 'stream',
  record: 'album',
  list: 'shop',
};

type Panel = 'nav' | 'info' | 'bio' | 'artists';

type NavLink = { key: string; label: string; icon: string; href: string };
type PanelTab = { key: Panel; icon: string; alt: string };

@Component({
  selector: 'app-component-site',
  imports: [
    DatePipe,
    RouterOutlet,
    CalendarComponent,
    FooterComponent,
    PassportComponent,
    ListViewComponent,
    BlinkDirective,
    FormsModule,
    TitleComponent,
  ],
  templateUrl: './site.component.html',
  styleUrl: './site.component.scss',
})
export class SiteComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly AVATAR_REPO = environment.endpoints.authorize.public;
  readonly IMAGE_REPO = environment.endpoints.cerberus.public;

  readonly DEFAULT_ARTIST_ID = '6affd06db589634839bcd35b';

  readonly LANDING_DOC_ID = '6b05070f8fc7376df8f48591';

  readonly navLinks: NavLink[] = [
    { key: 'shop', label: 'Shop', icon: 'shopping-cart.svg', href: '' },
    { key: 'album', label: 'Album', icon: 'music-4.svg', href: '' },
    { key: 'stream', label: 'Stream', icon: 'tv.svg', href: '' },
    { key: 'video', label: 'Video', icon: 'video.svg', href: '' },
    { key: 'gallery', label: 'Gallery', icon: 'camera.svg', href: '' },
    { key: 'article', label: 'Article', icon: 'book.svg', href: '' },
  ];

  readonly panelTabs: PanelTab[] = [
    { key: 'nav', icon: 'compass.svg', alt: 'Navigate' },
    { key: 'info', icon: 'info.svg', alt: 'Info' },
    { key: 'bio', icon: 'user-circle.svg', alt: 'Profile' },
    { key: 'artists', icon: 'users.svg', alt: 'Artists' },
  ];

  listComponent?: ListViewComponent;

  @ViewChild(ListViewComponent) set listView(component: ListViewComponent | undefined) {
    this.listComponent = component;
    if (component && this.restoreCategory) setTimeout(() => this.applyRestore(), 0);
  }

  @Input() CurrentUser: UserExtended | null = null;

  CurrentDocument: HtmlDocumentExtended | null = null;

  Artist: UserExtended = {
    ID: '',
    Username: '',
    FirstName: '',
    LastName: '',
    UserBio: '',
    Avatar: '',
    Role: RoleEnum.Guest,
    CreatedDate: '',
  } as UserExtended;

  avatarURL = '';
  usersName = '';
  categoryTree = categoryTree;

  section: Section = '';
  panel: Panel = 'nav';
  isNavigate = false;
  isPassport = false;

  private restoreCategory = '';
  private restoreSubcategory = '';

  m_from: Date = new Date();
  m_to: Date = new Date();

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private routerEventService: RouterEventService,
    private documentService: DocumentService,
    private cdr: ChangeDetectorRef,
  ) {}

  /* ===================== LIFECYCLE ===================== */

  ngOnInit(): void {
    this.userService.verifyCurrentUser();

    this.loadArtist('');
    this.syncRoute(this.router.url);

    this.userService.currentUser$.pipe(takeUntil(this.destroy$)).subscribe((user) => {
      const changed = user?.ID !== this.CurrentUser?.ID;
      this.CurrentUser = user;
      this.usersName = user?.Username ?? '';
      if (changed) this.isPassport = false;
    });

    merge(...SECTIONS.map((s) => this.routerEventService.on(s)))
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ payload }) => {
        if (payload?.docID) {
          this.documentService.getByID(payload.docID).subscribe((doc) => this.setDocument(doc));
        }
      });

    this.routerEventService
      .on('site')
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ event, payload }) => {
                console.log('2 site event', event, payload);
        if (event === 'restore' && payload?.category) {
          this.restoreTo(this.section || 'shop', payload.category, payload.subcategory ?? '');
        }
      });

    this.route.params.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      if (!params['docid']) return;
      this.documentService.getByID(params['docid']).subscribe((doc) => {
        setTimeout(() => this.initToDoc(doc), 0);
      });
    });

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntil(this.destroy$),
      )
      .subscribe((e) => {
        this.syncRoute(e.urlAfterRedirects);
        this.listComponent?.reset();
        this.cdr.detectChanges();
        this.applyRestore();
      });

    const editor = pageLoaded
      ? undefined
      : this.router.url.split(/[/?#]/).find((s) => s in EDITOR_SECTION);
    pageLoaded = true;

    if (this.router.url === '/site' || this.router.url === '/site/') {
      this.router.navigate(['/site', this.LANDING_DOC_ID]);
    } else if (editor) {
      this.router.navigate(['/site', EDITOR_SECTION[editor]], { replaceUrl: true });
    }
  }

  ngAfterViewInit(): void {
    if (!this.userService.getCurrentUser()) {
      this.userService.loginUser('GuestUser', '').subscribe();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    event.preventDefault();
    sessionStorage.removeItem('site_intentional');
  }

  /* ===================== ROUTE ===================== */

  private syncRoute(url: string): void {
    const segments = url.split(/[/?#]/);
    this.section = SECTIONS.find((s) => segments.includes(s)) ?? '';
    if (this.section === 'shop' && this.panel === 'info') this.panel = 'nav';
    this.isNavigate = HEADERS.some((r) => segments.includes(r));
  }

  openLink(link: NavLink): void {
    if (link.href) {
      window.location.href = link.href;
    } else {
      this.router.navigate(['/site', link.key]);
    }
  }

  /* ===================== DOCUMENT ===================== */

  initToDoc(doc: HtmlDocumentExtended): void {
    const categoryStem = this.categoryTree.find((s) => s.id === doc.category);
    const subcategoryStem = categoryStem?.children.find(
      (s): s is ListViewStem => isStem(s) && s.label === doc.subcategory,
    );
    if (!categoryStem || !subcategoryStem) return;

    this.router.navigate(['/site', doc.heading]).then(() => {
      this.listComponent?.enter(categoryStem);
      this.listComponent?.enter(subcategoryStem);
      this.listComponent?.select(doc.DocumentID, doc.title || doc.info);
      this.setDocument(doc);
      setTimeout(() => {
        this.routerEventService.emit(doc.heading, 'load', { docID: doc.DocumentID });
      }, 100);
    });
  }

  restoreTo(heading: string, category: string, subcategory: string): void {
    this.restoreCategory = category;
    this.restoreSubcategory = subcategory;
    this.router.navigate(['/site', heading]);
  }

  private applyRestore(): void {
        console.log('3 apply', this.restoreCategory, this.restoreSubcategory, !!this.listComponent);
    if (!this.restoreCategory || !this.listComponent) return;

    const categoryStem = this.categoryTree.find((s) => s.id === this.restoreCategory);
    const subcategoryStem = categoryStem?.children.find(
      (s): s is ListViewStem => isStem(s) && s.label === this.restoreSubcategory,
    );

    this.restoreCategory = '';
    this.restoreSubcategory = '';

    if (categoryStem) this.listComponent.enter(categoryStem);
    if (subcategoryStem) this.listComponent.enter(subcategoryStem);
  }

  setDocument(doc: HtmlDocumentExtended | null): void {
    this.CurrentDocument = doc;
    this.loadArtist(doc?.userID ?? '');
  }

  loadArtist(id: string): void {
    const artistID = id || this.DEFAULT_ARTIST_ID;
    if (artistID === this.Artist.ID) return;

    this.userService.getPublicUserByID(artistID).subscribe((artist) => {
      this.Artist = artist;
      this.avatarURL = artist.Avatar ? `${this.AVATAR_REPO}/${artist.Avatar}` : '';
      this.cdr.detectChanges();
    });
  }

  /* ===================== UI ===================== */

  onStemEnter(stem: ListViewBrowse): void {
    if (!this.section) return;
    this.routerEventService.emit(this.section, 'browse', stem);
  }

  onNodeClick(selection: ListViewSelection): void {
    if (!this.section) return;
    this.routerEventService.emit(this.section, 'load', { docID: selection.id });
  }

  onDateRangeUpdate(filters: { FromDate: Date; ToDate: Date }): void {
    this.m_from = filters.FromDate;
    this.m_to = filters.ToDate;
  }

  onPassport(): void {
    this.isPassport = true;
  }

  onClosePassport(): void {
    this.isPassport = false;
  }
}
