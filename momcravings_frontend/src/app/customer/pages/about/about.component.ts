import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ABOUT_STATS, ABOUT_VALUES, WHY_CHOOSE } from '../../../core/data/site-content';
import { SettingsService } from '../../../core/services/settings.service';
import { LogoComponent } from '../../../shared/components/logo.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';

@Component({
  selector: 'app-about',
  imports: [RouterLink, PageHeaderComponent, LogoComponent],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent {
  protected readonly settings = inject(SettingsService).settings;
  protected readonly stats = ABOUT_STATS;
  protected readonly values = ABOUT_VALUES;
  protected readonly promises = WHY_CHOOSE.slice(0, 4);
}
