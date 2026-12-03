import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ACCOUNT_NAV, CUSTOMER_NAV } from '../../core/constants';
import { SettingsService } from '../../core/services/settings.service';
import { LogoComponent } from '../../shared/components/logo.component';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink, LogoComponent],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.scss',
})
export class SiteFooterComponent {
  protected readonly settingsService = inject(SettingsService);
  protected readonly settings = this.settingsService.settings;
  protected readonly exploreLinks = CUSTOMER_NAV.slice(1);
  protected readonly accountLinks = ACCOUNT_NAV;
  protected readonly year = new Date().getFullYear();
}
