import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
} from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import {
  ListViewNode,
  ListViewStem,
  ListViewLeaf,
  isStem,
  appendLeaf,
  CategoryEnum,
  RoleEnum,
} from 'src/app/types/enum.types';
import { DocumentService } from 'src/app/service/document.service';
import { ListRestoreService } from 'src/app/service/list.restore.service';
import { UserExtended } from 'src/app/types/user.types';
import { HtmlDocumentExtended } from 'src/app/types/document.types';

export type ListViewSelection = { id: string; lbl: string };
export type ListViewBrowse = { category: string; subcategory: string };

const HEADINGS = ['article', 'gallery', 'video', 'stream', 'album', 'shop'] as const;

// Headings locked to a single category — the list opens straight into its subcategories.
const FORCED_CATEGORY: Record<string, string> = {
  shop: CategoryEnum.Shop,
  album: CategoryEnum.Music,
};

@Component({
  selector: 'app-component-list-view',
  templateUrl: './list.view.component.html',
  styleUrl: './list.view.component.scss',
})
export class ListViewComponent implements OnChanges {
  @Input() CurrentUser: UserExtended | null = null;
  @Input() FromDate: Date = new Date();
  @Input() ToDate: Date = new Date();

  @Input() nodes: ListViewNode[] = [];
  @Input() collapsedIco: string = '';
  @Input() expandedIco: string = '';

  @Output() nodeClick = new EventEmitter<ListViewSelection>();
  @Output() stemEnter = new EventEmitter<ListViewBrowse>();

  private originalNodes: ListViewNode[] = [];

  private stack: { label: string; nodes: ListViewNode[] }[] = [];
  private categoryId = '';
  private subcategoryId = '';

  selectedId = '';

  current: ListViewNode[] = [];
  currentLabel: string = '';
  canGoUp = false;

  constructor(
    private router: Router,
    private documentService: DocumentService,
    private listRestore: ListRestoreService,
    private cdr: ChangeDetectorRef,
  ) {}

  /* ===================== LIFECYCLE ===================== */

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['nodes']?.currentValue) {
      this.originalNodes = structuredClone(changes['nodes'].currentValue);
    }

    const categoryId = this.categoryId;
    const subcategoryId = this.subcategoryId;
    const selectedId = this.selectedId;

    this.reset();

    if (categoryId) {
      this.restore(categoryId, subcategoryId);
      this.selectedId = selectedId;
    }
  }

  /* ===================== NAVIGATION ===================== */

  reset(): void {
    const forced = FORCED_CATEGORY[this.heading] ?? '';
    this.nodes = structuredClone(this.originalNodes).filter((n) =>
      forced ? n.id === forced : n.id !== CategoryEnum.Shop,
    );
    this.stack = [];
    this.current = this.nodes;
    this.currentLabel = '';
    this.canGoUp = false;
    this.categoryId = '';
    this.subcategoryId = '';
    this.selectedId = '';

    if (this.listRestore.category) this.restorePending();
    else if (forced && this.nodes.length === 1 && isStem(this.nodes[0])) this.enter(this.nodes[0]);
  }

  private restorePending(): void {
    const stem = this.findStem(this.listRestore.category);
    const sub = stem?.children.find(
      (n): n is ListViewStem => isStem(n) && n.label === this.listRestore.subcategory,
    );
    this.listRestore.clear();

    if (stem) this.enter(stem);
    if (sub) this.enter(sub);
  }

  enter(node: ListViewStem): void {
    this.stack.push({ label: this.currentLabel, nodes: this.current });
    this.current = node.children;
    this.currentLabel = node.label;
    this.canGoUp = true;

    if (this.stack.length === 1) {
      this.categoryId = node.id;
      if (node.id === CategoryEnum.All) {
        this.fetchAndAppend(node);
        this.stemEnter.emit({ category: node.id, subcategory: 'All' });
      }
    } else if (this.stack.length === 2) {
      this.subcategoryId = node.id;
      this.fetchAndAppend(node);
      this.stemEnter.emit({ category: this.categoryId, subcategory: node.label });
    }
  }

  up(): void {
    const parent = this.stack.pop();
    if (!parent) return;
    this.current = parent.nodes;
    this.currentLabel = parent.label;
    this.canGoUp = this.stack.length > 0;
    if (this.stack.length < 2) this.subcategoryId = '';
    if (this.stack.length < 1) this.categoryId = '';
  }

  select(id: string, lbl: string): void {
    this.selectedId = id;
    this.nodeClick.emit({ id, lbl });
  }

  private restore(categoryId: string, subcategoryId: string): void {
    const stem = this.findStem(categoryId);
    if (!stem) return;
    if (this.categoryId !== categoryId) this.enter(stem);

    const sub = this.findSub(stem, subcategoryId);
    if (sub) this.enter(sub);
  }

  /* ===================== FETCH ===================== */

  private fetchAndAppend(node: ListViewStem): void {
    const user = this.CurrentUser;
    if (!user?.ID) return;

    const categoryId = this.categoryId;
    const subcategoryId = this.subcategoryId;
    const category = categoryId as CategoryEnum;
    const from = this.FromDate.toISOString();
    const to = this.ToDate.toISOString();
    const heading = this.heading;
    if (!heading) {    const isShop = this.heading === 'shop';
    this.nodes = structuredClone(this.originalNodes).filter((n) =>
      isShop ? n.id === CategoryEnum.Shop : n.id !== CategoryEnum.Shop,
    );
      console.error('List view: no content heading in route', this.router.url);
      return;
    }

    const docs$: Observable<HtmlDocumentExtended[]> =
      user.Role === RoleEnum.Baphomet
        ? this.documentService.drafts(user.ID, heading, category, node.label, from, to)
        : this.documentService.fetch(heading, category, node.label, from, to);

    docs$.subscribe((docs) => {
      const sub = subcategoryId
        ? this.findSub(this.findStem(categoryId), subcategoryId)
        : this.findStem(categoryId);
      if (!sub) return;

      const existing = new Set(sub.children.map((c) => c.id));
      const leaves: ListViewLeaf[] = docs
        .filter((doc) => !existing.has(doc.DocumentID))
        .map((doc) => ({
          id: doc.DocumentID,
          label: doc.title || doc.info || doc.DocumentID,
          draft: doc.draft,
        }));

      this.nodes = leaves.reduce(
        (tree, leaf) => appendLeaf(tree, categoryId, subcategoryId, leaf),
        this.nodes as ListViewStem[],
      );

      if (this.categoryId === categoryId && this.subcategoryId === subcategoryId) {
        this.current =
          (subcategoryId
            ? this.findSub(this.findStem(categoryId), subcategoryId)
            : this.findStem(categoryId)
          )?.children ?? [];
      }
      this.cdr.detectChanges();
    });
  }

  /* ===================== HELPERS ===================== */

  private get heading(): string {
    const segments = this.router.url.split(/[/?#]/);
    return HEADINGS.find((h) => segments.includes(h)) ?? '';
  }

  private findStem(id: string): ListViewStem | undefined {
    return this.nodes.find((n): n is ListViewStem => isStem(n) && n.id === id);
  }

  private findSub(stem: ListViewStem | undefined, id: string): ListViewStem | undefined {
    return stem?.children.find((n): n is ListViewStem => isStem(n) && n.id === id);
  }

  get stems(): ListViewStem[] {
    return this.current.filter(isStem);
  }

  get leaves(): ListViewLeaf[] {
    return this.current.filter((n): n is ListViewLeaf => !isStem(n));
  }
}
