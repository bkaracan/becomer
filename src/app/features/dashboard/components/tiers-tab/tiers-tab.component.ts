import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategoryTierItem } from '../../models/dashboard.models';
import {
  getTierBadgeStyle,
  getTierCardStyle,
  getTierGlowStyle,
  getTierLevelIndex,
  getTierProgressGradient,
} from '../../utils/dashboard.utils';

@Component({
  selector: 'app-tiers-tab',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tiers-tab.component.html',
})
export class TiersTabComponent {
  readonly categoryTiers = input.required<CategoryTierItem[]>();
  readonly totalBadgesEarned = input.required<number>();
  readonly activeExplainer = input<string | null>(null);

  readonly backToProgram = output<void>();
  readonly explainerToggled = output<string>();

  readonly tierSteps = [
    { icon: '🥉', name: 'Bronz', idx: 0 },
    { icon: '🥈', name: 'Gümüş', idx: 1 },
    { icon: '🥇', name: 'Altın', idx: 2 },
    { icon: '💠', name: 'Platin', idx: 3 },
    { icon: '💎', name: 'Elmas', idx: 4 },
  ];

  readonly getTierCardStyle = getTierCardStyle;
  readonly getTierGlowStyle = getTierGlowStyle;
  readonly getTierBadgeStyle = getTierBadgeStyle;
  readonly getTierProgressGradient = getTierProgressGradient;
  readonly getTierLevelIndex = getTierLevelIndex;
}
