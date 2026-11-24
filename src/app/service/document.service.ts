import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

import { environment } from '../environments/environment';
import { CategoryEnum } from '../types/enum.types';
import { HtmlDocument, HtmlDocumentExtended, HtmlDocumentsResponse } from '../types/document.types';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  readonly API = environment.endpoints.photography.baseV1 + '/document';

  constructor(private http: HttpClient) {}

  private normalize = (d: any): HtmlDocumentExtended => ({
    DocumentID: d._id ?? '',
    userID: d.userID ?? '',
    info: d.info ?? '',
    title: d.title ?? '',
    heading: d.heading ?? '',
    category: d.category ?? CategoryEnum.All,
    subcategory: d.subcategory ?? 'All',
    html: d.html ?? '',
    css: d.css ?? '',
    img: Array.isArray(d.img) ? d.img : [],
    audio: Array.isArray(d.audio) ? d.audio : [],
    video: Array.isArray(d.video) ? d.video : [],
    draft: d.draft ?? true,
    CreatedDate: d.CreatedDate ?? new Date().toISOString(),
  });

  fetch(
    heading?: string,
    category?: CategoryEnum,
    subcategory?: string,
    from?: string,
    to?: string,
  ): Observable<HtmlDocumentExtended[]> {
    let params = new HttpParams();
    if (heading) params = params.set('heading', heading);
    if (category) params = params.set('category', category);
    if (subcategory) params = params.set('subcategory', subcategory);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);

    return this.http.get<HtmlDocumentsResponse>(`${this.API}/fetch`, { params }).pipe(
      map((res) => res.Documents.map(this.normalize)),
      catchError(() => of([])),
    );
  }

  drafts(
    userID: string,
    heading?: string,
    category?: CategoryEnum,
    subcategory?: string,
    from?: string,
    to?: string,
  ): Observable<HtmlDocumentExtended[]> {
    let params = new HttpParams().set('userID', userID);
    if (heading) params = params.set('heading', heading);
    if (category) params = params.set('category', category);
    if (subcategory) params = params.set('subcategory', subcategory);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);

    return this.http.get<HtmlDocumentsResponse>(`${this.API}/drafts`, { params }).pipe(
      map((res) => res.Documents.map(this.normalize)),
      catchError(() => of([])),
    );
  }

  getByID(id: string): Observable<HtmlDocumentExtended> {
    return this.http.get<any>(`${this.API}/${id}`).pipe(map((res) => this.normalize(res.Document)));
  }

  create(doc: HtmlDocument): Observable<HtmlDocumentExtended> {
    return this.http.post<any>(`${this.API}`, doc).pipe(map((res) => this.normalize(res.Document)));
  }

  update(id: string, doc: HtmlDocument): Observable<HtmlDocumentExtended> {
    return this.http
      .put<any>(`${this.API}/${id}`, doc)
      .pipe(map((res) => this.normalize(res.Document)));
  }

  patch(id: string, updates: Partial<HtmlDocument>): Observable<HtmlDocumentExtended> {
    return this.http
      .patch<any>(`${this.API}/${id}`, updates)
      .pipe(map((res) => this.normalize(res.Document)));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${id}`);
  }

  discard(media: { img?: string[]; audio?: string[]; video?: string[] }): void {
    const body = JSON.stringify({
      img: media.img ?? [],
      audio: media.audio ?? [],
      video: media.video ?? [],
    });
    navigator.sendBeacon(`${this.API}/discard`, new Blob([body], { type: 'application/json' }));
  }
}
