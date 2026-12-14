import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { seedMenus } from '../../data/menus.data';
import { DailyMenu, IsoDate } from '../../models';
import { todayIso } from '../../utils';
import { StorageService } from '../../services/storage.service';
import { MenuApi, PastMenuSummary } from '../menu.api';
import { MockCollection, apiError, mockCall } from './mock-backend';

@Injectable()
export class MockMenuApi extends MenuApi {
  private readonly menus = new MockCollection<DailyMenu>(inject(StorageService), STORAGE_KEYS.menus, () => seedMenus());

  getByDate(date: IsoDate): Observable<DailyMenu | null> {
    return mockCall(() => this.menus.all().find((m) => m.date === date) ?? null);
  }

  list(from: IsoDate, to: IsoDate): Observable<DailyMenu[]> {
    return mockCall(() => this.menus.all().filter((m) => m.date >= from && m.date <= to).sort((a, b) => a.date.localeCompare(b.date)));
  }

  save(menu: DailyMenu): Observable<DailyMenu> {
    return mockCall(() => {
      const clash = this.menus.all().find((m) => m.date === menu.date && m.id !== menu.id);
      if (clash) {
        throw apiError(409, `A menu for ${menu.date} already exists.`, 'Duplicate menu');
      }
      const id = menu.id || `m-${menu.date}`;
      return this.menus.find(id) ? this.menus.update(id, menu, 'Menu') : this.menus.insert({ ...menu, id });
    });
  }

  delete(id: string): Observable<void> {
    return mockCall(() => this.menus.remove(id, 'Menu'));
  }

  pastSummary(): Observable<PastMenuSummary> {
    return mockCall(() => {
      const past = this.menus.all().filter((m) => m.date < todayIso()).map((m) => m.date).sort();
      return past.length ? { count: past.length, oldest: past[0] } : { count: 0 };
    });
  }

  deletePast(before: IsoDate): Observable<number> {
    return mockCall(() => {
      if (before > todayIso()) {
        throw apiError(400, "Only past menus can be deleted: 'before' must be today or earlier.", 'Invalid date');
      }
      const old = this.menus.all().filter((m) => m.date < before);
      old.forEach((m) => this.menus.remove(m.id, 'Menu'));
      return old.length;
    });
  }
}
