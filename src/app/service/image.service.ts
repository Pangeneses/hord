import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ImageService {
  readonly HORD_MEDIA = environment.endpoints.cerberus.data + '/image';

  constructor(private http: HttpClient) {}

  upload(file: File, folder: string): Observable<{ filename: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ filename: string }>(`${this.HORD_MEDIA}/${folder}`, formData);
  }

  delete(folder: string, filename: string): Observable<any> {
    return this.http.delete(`${this.HORD_MEDIA}/${folder}/${filename}`);
  }
}
