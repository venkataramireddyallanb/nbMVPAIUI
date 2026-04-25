import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { UserRole } from '@core/models/api.models';

interface NavLink {
  path: string;
  label: string;
  roles?: UserRole[];   // shown only when user.role is in this list
  icon: string;         // single character glyph for the dot rail
}

/**
 * Role-aware shell.
 * The macro-context strip stays for SME and Expert (they consume it for
 * sector framing); Partners get a different summary row that reflects
 * their cohort focus.
 */
@Component({
  selector: 'nb-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen flex">
      <!-- Left rail -->
      <aside class="hidden md:flex w-64 flex-col bg-nb-gradient text-white">
        <div class="px-6 py-7">
          <div class="font-display text-2xl tracking-tight">nicheBrains</div>
          <div class="text-xs uppercase tracking-[.25em] text-midnight-200 mt-1">
            v5.0 · {{ personaLabel() }}
          </div>
        </div>

        <nav class="flex-1 px-3 space-y-0.5 text-sm">
          @for (link of visibleLinks(); track link.path) {
            <a [routerLink]="link.path"
               routerLinkActive="bg-white/10 text-white"
               class="flex items-center gap-3 px-3 py-2 rounded-xl text-midnight-100 hover:bg-white/5 transition">
              <span class="w-1.5 h-1.5 rounded-full bg-amber_ink-300"></span>
              {{ link.label }}
            </a>
          }
        </nav>

        <div class="px-4 py-4 border-t border-white/10">
          <div class="text-xs text-midnight-200">{{ user()?.full_name }}</div>
          <div class="text-[11px] text-midnight-300 mb-2">
            {{ user()?.email }}
            <span class="ml-1 px-1.5 py-0.5 rounded bg-white/10">
              {{ user()?.role }}
            </span>
          </div>
          <button (click)="logout()" class="text-xs text-amber_ink-300 hover:text-amber_ink-100">
            Sign out
          </button>
        </div>
      </aside>

      <!-- Right column -->
      <main class="flex-1 flex flex-col">
        <div class="border-b border-midnight-100 bg-white/70 backdrop-blur-sm">
          <div class="px-8 py-2.5 flex items-center gap-6 text-xs text-midnight-700">
            @switch (user()?.role) {
              @case ('partner') {
                <span class="nb-chip bg-success/10 text-success">Cohort coverage 87%</span>
                <span class="nb-chip bg-midnight-100 text-midnight-700">42 firms reporting</span>
                <span class="nb-chip bg-amber_ink-100 text-amber_ink-700">3 schemes active</span>
              }
              @case ('expert') {
                <span class="nb-chip bg-success/10 text-success">Availability 90%</span>
                <span class="nb-chip bg-midnight-100 text-midnight-700">Top-3 in 5 charters</span>
                <span class="nb-chip bg-amber_ink-100 text-amber_ink-700">2 outcomes evidenced</span>
              }
              @default {
                <span class="nb-chip bg-success/10 text-success">Sector growth +7.4% YoY</span>
                <span class="nb-chip bg-midnight-100 text-midnight-700">ROIC median 11.2%</span>
                <span class="nb-chip bg-amber_ink-100 text-amber_ink-700">PLI window extended</span>
              }
            }
            <span class="ml-auto text-midnight-400">refreshed nightly · [L0b]</span>
          </div>
        </div>

        <div class="p-8 flex-1"><router-outlet /></div>
      </main>
    </div>
  `,
})
export class ShellComponent {
  private auth = inject(AuthService);
  readonly user = this.auth.user;

  // The full link catalogue. Each link declares which roles see it.
  // Omit `roles` to make a link visible to every role.
  private readonly allLinks: NavLink[] = [
    // Universal — visible to every role
    { path: '/overview', label: 'Platform Overview', icon: 'O' },
    { path: '/architecture', label: 'Architecture', icon: 'A' },
    { path: '/benchmarks', label: 'Benchmark Family', icon: 'B' },

    // SME journey (W0.0 → W1.5)
    { path: '/dashboard',                  label: 'Dashboard',         icon: 'D', roles: ['owner', 'operator', 'admin'] },
    { path: '/snapshot/manufacturing',     label: 'Instant Snapshot',  icon: 'S', roles: ['owner', 'operator', 'admin'] },
    { path: '/prescreener',                label: 'Pre-screener',      icon: 'P', roles: ['owner', 'operator', 'admin'] },
    { path: '/nra',                        label: 'NRA Assessment',    icon: 'N', roles: ['owner', 'operator', 'admin'] },
    { path: '/experts',                    label: 'Find Experts',      icon: 'E', roles: ['owner', 'operator', 'admin'] },

    // Expert journey
    { path: '/expert',                     label: 'My Pipeline',       icon: 'X', roles: ['expert'] },
    { path: '/expert/profile',             label: 'My Profile',        icon: 'U', roles: ['expert'] },
    { path: '/expert/outcomes',            label: 'Outcomes',          icon: 'O', roles: ['expert'] },

    // Partner journey
    { path: '/partner',                    label: 'Cohort Dashboard',  icon: 'C', roles: ['partner', 'admin'] },
    { path: '/partner/schemes',            label: 'Scheme Registry',   icon: 'R', roles: ['partner', 'admin'] },

    // Admin — tenant-local user permissions (Owner + Admin only)
    { path: '/admin/users',                label: 'User permissions',  icon: 'A', roles: ['owner', 'admin'] },
  ];

  visibleLinks = computed<NavLink[]>(() => {
    const role = this.user()?.role;
    return this.allLinks.filter(l => !l.roles || (role && l.roles.includes(role)));
  });

  personaLabel = computed(() => {
    switch (this.user()?.role) {
      case 'expert':  return 'Expert practice';
      case 'partner': return 'Partner cohort';
      case 'admin':   return 'Platform admin';
      default:        return 'MSME intelligence';
    }
  });

  logout(): void { this.auth.logout(); }
}
