import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GlassMarbleJarComponent } from '@shared/components/glass-marble-jar/glass-marble-jar.component';
import { UserIdentity } from '../../models/dashboard.models';

@Component({
  selector: 'app-identities-tab',
  standalone: true,
  imports: [CommonModule, GlassMarbleJarComponent],
  templateUrl: './identities-tab.component.html',
})
export class IdentitiesTabComponent {
  readonly identities = input.required<UserIdentity[]>();
  readonly totalIdentityVotes = input.required<number>();
  readonly selectedIdentityFilter = input<string | null>(null);
  readonly activeExplainer = input<string | null>(null);

  readonly backToProgram = output<void>();
  readonly explainerToggled = output<string>();
}
