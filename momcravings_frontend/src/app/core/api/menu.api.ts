import { Observable } from 'rxjs';
import { DailyMenu, IsoDate } from '../models';

/** Past daily menus still stored (admin). `oldest` is missing when there are none. */
export interface PastMenuSummary {
  count: number;
  oldest?: IsoDate;
}

export abstract class MenuApi {
  /** Emits null when no menu is configured for that date. */
  abstract getByDate(date: IsoDate): Observable<DailyMenu | null>;
  abstract list(from: IsoDate, to: IsoDate): Observable<DailyMenu[]>;
  abstract save(menu: DailyMenu): Observable<DailyMenu>;
  abstract delete(id: string): Observable<void>;
  /** Admin: how many menus are stored for days before today. */
  abstract pastSummary(): Observable<PastMenuSummary>;
  /** Admin: deletes menus dated before `before` (today at the latest). Emits how many were deleted. */
  abstract deletePast(before: IsoDate): Observable<number>;
}
