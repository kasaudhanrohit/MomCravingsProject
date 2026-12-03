import { Observable } from 'rxjs';
import { DailyMenu, IsoDate } from '../models';

export abstract class MenuApi {
  /** Emits null when no menu is configured for that date. */
  abstract getByDate(date: IsoDate): Observable<DailyMenu | null>;
  abstract list(from: IsoDate, to: IsoDate): Observable<DailyMenu[]>;
  abstract save(menu: DailyMenu): Observable<DailyMenu>;
  abstract delete(id: string): Observable<void>;
}
