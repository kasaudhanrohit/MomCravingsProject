import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SettingsService } from './settings.service';

/** Route `title` -> "<title> | MomCravings". */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly settings = inject(SettingsService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const brand = this.settings.settings().businessName;
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} | ${brand}` : `${brand} – ${this.settings.settings().tagline}`);
  }
}
