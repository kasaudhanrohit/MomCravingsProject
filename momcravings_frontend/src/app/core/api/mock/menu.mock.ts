import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { seedMenus } from '../../data/menus.data';
import { DailyMenu, IsoDate } from '../../models';
import { StorageService } from '../../services/storage.service';
import { MenuApi } from '../menu.api';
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
}
