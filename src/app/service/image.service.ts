import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ImageService {
  readonly CRYSTAL_MEDIA = environment.endpoints.photography.data + '/image';

  constructor(private http: HttpClient) {}

  upload(file: File, folder: string): Observable<{ filename: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ filename: string }>(`${this.CRYSTAL_MEDIA}/${folder}`, formData);
  }

  delete(folder: string, filename: string): Observable<any> {
    return this.http.delete(`${this.CRYSTAL_MEDIA}/${folder}/${filename}`);
  }
}
