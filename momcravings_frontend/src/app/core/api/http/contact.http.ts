import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { ContactMessage, ContactMessageRecord } from '../../models';
import { ContactApi } from '../contact.api';

@Injectable()
export class HttpContactApi extends ContactApi {
  private readonly http = inject(HttpClient);

  send(message: ContactMessage): Observable<{ reference: string }> {
    return this.http.post<{ reference: string }>(environment.apiBaseUrl + API.contact, message);
  }

  list(): Observable<ContactMessageRecord[]> {
    return this.http.get<ContactMessageRecord[]>(environment.apiBaseUrl + API.contact);
  }
}
