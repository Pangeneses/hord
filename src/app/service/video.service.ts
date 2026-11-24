import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, concatMap, last } from 'rxjs';

import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class VideoService {
  readonly CRYSTAL_MEDIA = environment.endpoints.photography.data + '/video';

  readonly CHUNK_SIZE = 50 * 1024 * 1024;

  constructor(private http: HttpClient) {}

  upload(file: File, folder: string): Observable<{ filename: string }> {
    const uploadId = crypto.randomUUID().replace(/-/g, '');
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const total = Math.max(1, Math.ceil(file.size / this.CHUNK_SIZE));
    const indexes = Array.from({ length: total }, (_, i) => i);

    return from(indexes).pipe(
      concatMap((index) => {
        const start = index * this.CHUNK_SIZE;
        const chunk = file.slice(start, start + this.CHUNK_SIZE);
        return this.http.post<{ filename: string }>(
          `${this.CRYSTAL_MEDIA}/${folder}/chunk`,
          chunk,
          {
            headers: { 'Content-Type': 'application/octet-stream' },
            params: { uploadId, index, total, chunkSize: this.CHUNK_SIZE, ext },
          },
        );
      }),
      last(),
    );
  }

  delete(folder: string, filename: string): Observable<any> {
    return this.http.delete(`${this.CRYSTAL_MEDIA}/${folder}/${filename}`);
  }
}
