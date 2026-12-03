import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from './empty-state.component';

/**
 * Temporary destination for routes whose screens arrive in a later build phase,
 * so every navigation link resolves to a real page during phased delivery.
 * Inputs are bound from route `data` via withComponentInputBinding().
 */
@Component({
  selector: 'app-coming-soon',
  imports: [EmptyStateComponent, RouterLink],
  template: `
    <div class="container">
      <app-empty-state icon="bi-cone-striped" [title]="heading()" [message]="'This screen is scheduled for ' + phase() + ' of the build.'">
        <a class="btn btn-primary" [routerLink]="back()"><i class="bi bi-arrow-left"></i> Go back</a>
      </app-empty-state>
    </div>
  `,
})
export class ComingSoonComponent {
  readonly heading = input('Coming soon');
  readonly phase = input('a later phase');
  readonly back = input('/');
}
