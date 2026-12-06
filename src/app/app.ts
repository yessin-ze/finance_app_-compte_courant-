import { Component, inject, signal } from '@angular/core';
import { BankStateService } from './core/state/bank-state.service';
import { BankSettingsComponent } from './features/bank-settings/bank-settings.component';
import { SimpleInterestComponent } from './features/simple-interest/simple-interest.component';
import { CurrentAccountComponent } from './features/current-account/current-account.component';

type AppTab = 'current-account' | 'simple-interest' | 'settings';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [BankSettingsComponent, SimpleInterestComponent, CurrentAccountComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly state = inject(BankStateService);
  readonly activeTab = signal<AppTab>('current-account');
}