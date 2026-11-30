import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { AlertCircle, Check, Circle, LucideAngularModule } from 'lucide-angular';
import {
  evaluatePasswordStrength,
  PasswordUserInputs,
} from '../../utils/password-strength.utils';

@Component({
  selector: 'app-password-strength-meter',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './password-strength-meter.component.html',
})
export class PasswordStrengthMeterComponent {
  password = input<string>('');
  userInputs = input<PasswordUserInputs | null>(null);

  readonly icons = { Check, Circle, AlertCircle };

  evaluation = computed(() =>
    evaluatePasswordStrength(this.password() ?? '', this.userInputs())
  );
}
