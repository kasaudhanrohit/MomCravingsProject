import { Observable } from 'rxjs';
import { BusinessSettings } from '../models';

export abstract class SettingsApi {
  abstract get(): Observable<BusinessSettings>;
  abstract update(settings: BusinessSettings): Observable<BusinessSettings>;
}
