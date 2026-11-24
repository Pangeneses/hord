import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError, timer } from 'rxjs';
import { map, tap, catchError, exhaustMap } from 'rxjs/operators';

import { ChatMessage } from '../types/chat.types';

import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class ChatService {
  readonly API = environment.endpoints.photography.baseV1 + '/chat';

  private subject = new BehaviorSubject<ChatMessage[]>([]);
  readonly messages$ = this.subject.asObservable();

  private lastPoll = new Date(0).toISOString();
  private streamID = '';

  constructor(private http: HttpClient) {}

  private normalize = (m: any): ChatMessage => ({
    _id: m._id ?? '',
    StreamID: m.StreamID ?? '',
    UserID: m.UserID ?? '',
    Message: m.Message ?? '',
    CreatedDate: m.CreatedDate ?? new Date().toISOString(),
  });

  private merge(incoming: ChatMessage[]): void {
    const byId = new Map<string, ChatMessage>();
    [...this.subject.value, ...incoming].forEach((m) => byId.set(m._id, m));
    const merged = [...byId.values()].sort(
      (a, b) => new Date(a.CreatedDate).getTime() - new Date(b.CreatedDate).getTime(),
    );
    this.subject.next(merged);

    const newest = merged[merged.length - 1];
    if (newest && newest.CreatedDate > this.lastPoll) this.lastPoll = newest.CreatedDate;
  }

  join(streamID: string): void {
    this.streamID = streamID;
    this.lastPoll = new Date(0).toISOString();
    this.subject.next([]);
  }

  leave(): void {
    this.streamID = '';
    this.lastPoll = new Date(0).toISOString();
    this.subject.next([]);
  }

  startPolling(intervalMs = 2500): Observable<ChatMessage[]> {
    return timer(0, intervalMs).pipe(exhaustMap(() => this.poll()));
  }

  poll(): Observable<ChatMessage[]> {
    if (!this.streamID) return of([]);
    const params = new HttpParams().set('StreamID', this.streamID).set('since', this.lastPoll);

    return this.http.get<any>(`${this.API}/since`, { params }).pipe(
      map((res) => (res.messages ?? []).map(this.normalize)),
      tap((msgs) => {
        if (msgs.length) this.merge(msgs);
      }),
      catchError((err) => {
        console.error('Chat poll error:', err);
        return of([]);
      }),
    );
  }

  send(userID: string, message: string): Observable<ChatMessage> {
    if (!this.streamID) return throwError(() => new Error('Not joined to a stream'));

    return this.http
      .post<any>(`${this.API}`, {
        StreamID: this.streamID,
        UserID: userID,
        Message: message,
      })
      .pipe(
        map((res) => this.normalize(res.message ?? res)),
        tap((msg) => this.merge([msg])),
        catchError((err) => {
          console.error('Send message error:', err);
          return throwError(() => err);
        }),
      );
  }

  deleteStream(streamID: string): Observable<void> {
    return this.http.delete<void>(`${this.API}/${streamID}`).pipe(
      tap(() => {
        if (streamID === this.streamID) this.subject.next([]);
      }),
      catchError((err) => {
        console.error('Delete chat error:', err);
        return throwError(() => err);
      }),
    );
  }
}