import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SingleTaskWarningData, UserHabit } from '../../models/dashboard.models';
import { formatTimerSeconds } from '../../utils/dashboard.utils';

@Component({
  selector: 'app-dashboard-modals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard-modals.component.html',
})
export class DashboardModalsComponent {
  readonly timeExpiredHabit = input<UserHabit | null>(null);
  readonly singleTaskWarning = input<SingleTaskWarningData | null>(null);
  readonly deleteConfirmHabit = input<UserHabit | null>(null);

  readonly closeTimeExpired = output<void>();
  readonly completeHabit = output<string>();
  readonly extraTimeAdded = output<{ habitId: string; minutes: number }>();

  readonly closeSingleTaskWarning = output<void>();
  readonly switchToAttemptedHabit = output<void>();

  readonly closeDeleteConfirm = output<void>();
  readonly confirmDelete = output<void>();

  customExtensionMinutes = 10;
  readonly formatTime = formatTimerSeconds;

  onAddExtraTime(habitId: string, minutes: number): void {
    this.extraTimeAdded.emit({ habitId, minutes });
  }
}
