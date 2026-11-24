import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';

import { Payload } from 'src/app/types/payload.types';

@Injectable({ providedIn: 'root' })
export class RouterEventService {
  private event$ = new Subject<{ channel: string; event: string; payload: Payload }>();

  on(channel: string): Observable<{ event: string; payload: Payload }> {
    return this.event$.pipe(
      filter((e) => e.channel === channel),
      map((e) => ({ event: e.event, payload: e.payload })),
    );
  }

  emit(channel: string, event: string, payload: Payload): void {
    this.event$.next({ channel, event, payload });
  }
}
