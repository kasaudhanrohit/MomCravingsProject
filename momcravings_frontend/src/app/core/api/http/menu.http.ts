import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { ApiError, DailyMenu, IsoDate } from '../../models';
import { MenuApi, PastMenuSummary } from '../menu.api';

@Injectable()
export class HttpMenuApi extends MenuApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.menus;

  getByDate(date: IsoDate): Observable<DailyMenu | null> {
    return this.http
      .get<DailyMenu>(`${this.url}/${date}`)
      .pipe(catchError((e: ApiError) => (e.status === 404 ? of(null) : throwError(() => e))));
  }

  list(from: IsoDate, to: IsoDate): Observable<DailyMenu[]> {
    return this.http.get<DailyMenu[]>(this.url, { params: { from, to } });
  }

  save(menu: DailyMenu): Observable<DailyMenu> {
    return menu.id ? this.http.put<DailyMenu>(`${this.url}/${menu.date}`, menu) : this.http.post<DailyMenu>(this.url, menu);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/id/${id}`);
  }

  pastSummary(): Observable<PastMenuSummary> {
    return this.http.get<PastMenuSummary>(environment.apiBaseUrl + API.adminPastMenus);
  }

  deletePast(before: IsoDate): Observable<number> {
    return this.http
      .delete<{ deleted: number }>(environment.apiBaseUrl + API.adminPastMenus, { params: { before } })
      .pipe(map((r) => r.deleted));
  }
}
