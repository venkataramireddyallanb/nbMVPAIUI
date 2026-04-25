import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '@core/services/api.service';
import {
  ModuleCatalogueItem,
  UserWithModules,
} from '@core/models/api.models';

/**
 * Admin · User module permissions.
 *
 * Two panes:
 *   Left — table of tenant users with a pill per assigned module.
 *   Right (modal on click) — checkbox grid grouped by module.group,
 *   with "Save" replacing the user's entire module set atomically.
 *
 * OWNER + ADMIN users show an "implicitly all" chip and their modules
 * are not editable (the backend rejects attempts with 403).
 */
@Component({
  selector: 'nb-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-6xl mx-auto">
      <header>
        <div class="text-xs uppercase tracking-[.3em] text-midnight-500">
          Admin · User permissions
        </div>
        <h1 class="font-display text-4xl mt-2">Module assignments</h1>
        <p class="text-midnight-500 mt-2 max-w-3xl">
          Grant or revoke access to individual platform modules. OWNER and
          ADMIN roles implicitly hold every module; every other role
          starts with a role-default set that you can refine per-user.
        </p>
      </header>

      <!-- Users table -->
      <div class="nb-card p-6">
        @if (loading()) {
          <div class="text-midnight-500">Loading tenant users…</div>
        } @else if (users().length === 0) {
          <div class="text-midnight-500 text-center py-10">
            No users in this tenant yet.
          </div>
        } @else {
          <table class="w-full text-sm">
            <thead class="text-left text-midnight-500 text-xs uppercase">
              <tr>
                <th class="pb-2">Name</th>
                <th class="pb-2">Email</th>
                <th class="pb-2">Role</th>
                <th class="pb-2">Modules</th>
                <th class="pb-2"></th>
              </tr>
            </thead>
            <tbody>
              @for (u of users(); track u.id) {
                <tr class="border-t border-midnight-100 align-top">
                  <td class="py-3 font-medium">{{ u.full_name }}</td>
                  <td class="py-3 text-midnight-600 font-mono text-xs">
                    {{ u.email }}
                  </td>
                  <td class="py-3">
                    <span class="nb-chip"
                          [class.bg-midnight-800]="u.implicit_all"
                          [class.text-white]="u.implicit_all"
                          [class.bg-midnight-100]="!u.implicit_all"
                          [class.text-midnight-700]="!u.implicit_all">
                      {{ u.role }}
                    </span>
                  </td>
                  <td class="py-3 max-w-xl">
                    @if (u.implicit_all) {
                      <span class="nb-chip bg-amber_ink-100 text-amber_ink-700">
                        all modules (implicit)
                      </span>
                    } @else if (u.module_codes.length === 0) {
                      <span class="text-midnight-400 italic">no modules</span>
                    } @else {
                      <div class="flex flex-wrap gap-1">
                        @for (c of u.module_codes; track c) {
                          <span class="nb-chip bg-midnight-100 text-midnight-700 font-mono text-[10px]">
                            {{ c }}
                          </span>
                        }
                      </div>
                    }
                  </td>
                  <td class="py-3 text-right">
                    <button class="nb-btn-secondary text-xs py-1.5"
                            [disabled]="u.implicit_all"
                            (click)="openEditor(u)">
                      {{ u.implicit_all ? 'n/a' : 'edit modules' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>

    <!-- Edit modal -->
    @if (editing(); as target) {
      <div class="fixed inset-0 bg-midnight-900/60 flex items-center justify-center p-4 z-50">
        <div class="nb-card p-8 max-w-3xl w-full max-h-[85vh] flex flex-col">
          <div class="flex items-start justify-between mb-4">
            <div>
              <div class="text-xs uppercase tracking-widest text-midnight-500">
                Module assignments
              </div>
              <h2 class="font-display text-2xl mt-1">{{ target.full_name }}</h2>
              <div class="text-sm text-midnight-500">
                {{ target.email }} · role {{ target.role }}
              </div>
            </div>
            <button class="text-midnight-400 hover:text-midnight-900"
                    (click)="closeEditor()">✕</button>
          </div>

          <div class="overflow-y-auto flex-1 -mx-2 px-2 space-y-4">
            @for (group of groupedModules(); track group.name) {
              <section>
                <div class="text-xs uppercase tracking-widest text-midnight-500 mb-2">
                  {{ group.name }}
                </div>
                <div class="grid md:grid-cols-2 gap-2">
                  @for (m of group.items; track m.code) {
                    <label class="flex items-start gap-3 p-3 rounded-xl
                                  border border-midnight-100 hover:bg-midnight-50
                                  cursor-pointer">
                      <input type="checkbox"
                             class="mt-0.5 accent-midnight-700"
                             [checked]="selectedCodes().has(m.code)"
                             (change)="toggleCode(m.code)" />
                      <div class="flex-1">
                        <div class="text-sm font-medium">{{ m.label }}</div>
                        <div class="text-[11px] text-midnight-500">
                          {{ m.description }}
                        </div>
                        <div class="text-[10px] font-mono text-midnight-400 mt-0.5">
                          {{ m.code }}
                        </div>
                      </div>
                    </label>
                  }
                </div>
              </section>
            }
          </div>

          <div class="flex items-center justify-between pt-4 mt-4 border-t border-midnight-100">
            <div class="text-xs text-midnight-500">
              {{ selectedCodes().size }} of {{ catalogue().length }} selected
            </div>
            <div class="flex gap-2">
              <button class="nb-btn-secondary" (click)="closeEditor()">Cancel</button>
              <button class="nb-btn-primary"
                      [disabled]="saving()"
                      (click)="save()">
                {{ saving() ? 'Saving…' : 'Save modules' }}
              </button>
            </div>
          </div>

          @if (saveError(); as e) {
            <div class="text-danger text-sm mt-2">{{ e }}</div>
          }
        </div>
      </div>
    }
  `,
})
export class AdminUsersComponent {
  private api = inject(ApiService);

  loading = signal(true);
  users = signal<UserWithModules[]>([]);
  catalogue = signal<ModuleCatalogueItem[]>([]);

  editing = signal<UserWithModules | null>(null);
  selectedCodes = signal<Set<string>>(new Set());
  saving = signal(false);
  saveError = signal<string | null>(null);

  groupedModules = computed(() => {
    const byGroup: Record<string, ModuleCatalogueItem[]> = {};
    for (const m of this.catalogue()) {
      (byGroup[m.group] ??= []).push(m);
    }
    return Object.entries(byGroup).map(([name, items]) => ({ name, items }));
  });

  constructor() {
    this.api.adminListModules().subscribe({
      next: (c) => this.catalogue.set(c),
    });
    this.reload();
  }

  private reload(): void {
    this.loading.set(true);
    this.api.adminListUsers().subscribe({
      next: (us) => this.users.set(us),
      complete: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  openEditor(u: UserWithModules): void {
    this.editing.set(u);
    this.selectedCodes.set(new Set(u.module_codes));
    this.saveError.set(null);
  }

  closeEditor(): void {
    this.editing.set(null);
    this.saveError.set(null);
  }

  toggleCode(code: string): void {
    const next = new Set(this.selectedCodes());
    if (next.has(code)) next.delete(code);
    else next.add(code);
    this.selectedCodes.set(next);
  }

  save(): void {
    const target = this.editing();
    if (!target) return;
    this.saving.set(true);
    this.saveError.set(null);
    const codes = Array.from(this.selectedCodes());
    this.api.adminSetUserModules(target.id, codes).subscribe({
      next: () => {
        this.reload();
        this.saving.set(false);
        this.closeEditor();
      },
      error: (e) => {
        this.saveError.set(e?.error?.message ?? 'Save failed');
        this.saving.set(false);
      },
    });
  }
}
