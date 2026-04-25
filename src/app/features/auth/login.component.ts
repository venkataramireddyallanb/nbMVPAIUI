import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';

interface Persona {
  role: 'owner' | 'operator' | 'expert' | 'partner' | 'admin';
  label: string;
  tagline: string;
  email: string;
  home: string;           // post-login destination
  gradient: string;       // gradient class for avatar
  initials: string;
}

const PERSONAS: Persona[] = [
  {
    role: 'owner',
    label: 'SME Owner',
    tagline: 'Full SME journey · approves Gate 1',
    email: 'owner@demo.nichebrains.ai',
    home: '/dashboard',
    gradient: 'from-midnight-800 via-midnight-700 to-midnight-500',
    initials: 'OW',
  },
  {
    role: 'operator',
    label: 'SME Operator',
    tagline: 'SME dashboard · cannot sign Gate 1',
    email: 'operator@demo.nichebrains.ai',
    home: '/dashboard',
    gradient: 'from-midnight-700 via-midnight-500 to-midnight-400',
    initials: 'OP',
  },
  {
    role: 'expert',
    label: 'Expert',
    tagline: 'Pipeline · profile · outcomes',
    email: 'expert@demo.nichebrains.ai',
    home: '/expert',
    gradient: 'from-amber_ink-500 via-amber_ink-300 to-amber_ink-100',
    initials: 'EX',
  },
  {
    role: 'partner',
    label: 'Ecosystem Partner',
    tagline: 'Cohort dashboard · scheme registry',
    email: 'partner@demo.nichebrains.ai',
    home: '/partner',
    gradient: 'from-success to-midnight-500',
    initials: 'PT',
  },
  {
    role: 'admin',
    label: 'Platform Admin',
    tagline: 'All modules · user permissions',
    email: 'admin@demo.nichebrains.ai',
    home: '/admin/users',
    gradient: 'from-midnight-900 via-midnight-800 to-amber_ink-500',
    initials: 'AD',
  },
];

/**
 * Login page — persona picker + traditional form.
 *
 * Click any persona card to auto-sign-in with seeded demo credentials
 * and land on that role's home screen. The plain form below stays for
 * real user accounts.
 */
@Component({
  selector: 'nb-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center px-4 py-10">
      <div class="w-full max-w-4xl space-y-8">

        <div class="text-center">
          <div class="font-display text-4xl text-midnight-900">nicheBrains</div>
          <div class="text-xs uppercase tracking-[.3em] text-midnight-500 mt-1">
            v5.0 · Sign in
          </div>
        </div>

        <!-- Persona quick-pick -->
        <section>
          <div class="text-xs uppercase tracking-widest text-midnight-500 mb-3 text-center">
            Try a persona
          </div>
          <div class="grid md:grid-cols-5 gap-3">
            @for (p of personas; track p.role) {
              <button
                  class="nb-card p-4 text-left hover:shadow-nb-lift transition group
                         flex flex-col items-center"
                  [disabled]="busyPersona() === p.role"
                  (click)="signInAs(p)">
                <div [class]="'w-14 h-14 rounded-full text-white font-display ' +
                              'flex items-center justify-center mb-3 bg-gradient-to-br ' + p.gradient">
                  {{ p.initials }}
                </div>
                <div class="font-medium text-midnight-900 text-center">{{ p.label }}</div>
                <div class="text-[11px] text-midnight-500 text-center mt-1 leading-snug">
                  {{ p.tagline }}
                </div>
                @if (busyPersona() === p.role) {
                  <div class="text-[11px] text-midnight-500 mt-2">Signing in…</div>
                }
              </button>
            }
          </div>
          <div class="text-[11px] text-midnight-400 text-center mt-3">
            All demo accounts use password <span class="font-mono">demo1234</span>.
          </div>
        </section>

        <!-- Traditional form for real accounts -->
        <section class="nb-card p-8">
          <div class="font-display text-lg text-midnight-900 mb-4">
            Sign in with your account
          </div>
          <form (ngSubmit)="onSubmit()" class="space-y-4 max-w-md">
            <label class="block">
              <span class="text-xs uppercase tracking-wider text-midnight-600">Email</span>
              <input class="nb-input mt-1" type="email" name="email"
                     [(ngModel)]="email" required />
            </label>
            <label class="block">
              <span class="text-xs uppercase tracking-wider text-midnight-600">Password</span>
              <input class="nb-input mt-1" type="password" name="password"
                     [(ngModel)]="password" required />
            </label>

            @if (error(); as e) {
              <div class="text-danger text-sm">{{ e }}</div>
            }

            <button type="submit" class="nb-btn-primary w-full"
                    [disabled]="loading()">
              {{ loading() ? 'Signing in…' : 'Sign in' }}
            </button>
          </form>
        </section>

      </div>
    </div>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  personas = PERSONAS;

  email = '';
  password = '';

  loading = signal(false);
  error = signal<string | null>(null);
  busyPersona = signal<string | null>(null);

  signInAs(p: Persona): void {
    this.busyPersona.set(p.role);
    this.error.set(null);
    this.auth.login(p.email, 'demo1234').subscribe({
      next: () => this.router.navigate([p.home]),
      error: (e) => {
        this.error.set(
          e?.error?.message ??
          `Cannot sign in as ${p.label}. Have you run \`python manage.py seed\`?`,
        );
        this.busyPersona.set(null);
      },
    });
  }

  onSubmit(): void {
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => {
        this.error.set(e?.error?.message ?? 'Sign-in failed');
        this.loading.set(false);
      },
      complete: () => this.loading.set(false),
    });
  }
}
