import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '@env/environment';
import {
  Charter,
  CohortBenchmark,
  CohortDistribution,
  Expert,
  ExpertLead,
  ExpertMatch,
  ExpertOutcome,
  ExpertProfileInput,
  Firm,
  FirmFinancials,
  FirmFinancialsInput,
  ModuleCatalogueItem,
  BenchmarkGate,
  NRAQuestion,
  NraInputV31,
  UserWithModules,
  NraResult,
  DriverTree,
  ProductArchitecture,
  PlatformOverview,
  PrescreenerResult,
  Scheme,
  Snapshot,
} from '@core/models/api.models';

/**
 * Thin HTTP facade — one method per backend endpoint.
 * Components subscribe and transform; this service does no shaping.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  // --- Firms ------------------------------------------------------------
  listFirms(): Observable<Firm[]> {
    return this.http.get<Firm[]>(`${this.base}/firms/`);
  }
  createFirm(payload: Partial<Firm>): Observable<Firm> {
    return this.http.post<Firm>(`${this.base}/firms/`, payload);
  }

  // --- Snapshot ---------------------------------------------------------
  getSnapshot(sectorCode: string): Observable<Snapshot> {
    return this.http.get<Snapshot>(`${this.base}/snapshot/${sectorCode}`);
  }

  // --- Pre-screener -----------------------------------------------------
  runPrescreener(answers: number[]): Observable<PrescreenerResult> {
    return this.http.post<PrescreenerResult>(
      `${this.base}/prescreener/`, { answers },
    );
  }

  // --- NRA --------------------------------------------------------------
  createNra(payload: {
    firm_id: string;
    raw_sums: Record<string, number>;
    priority_preferences?: Record<string, unknown>;
    evidence_tiers?: Record<string, string>;
    include_narrative?: boolean;
  }): Observable<NraResult> {
    return this.http.post<NraResult>(`${this.base}/nra/`, payload);
  }
  getNra(id: string): Observable<NraResult> {
    return this.http.get<NraResult>(`${this.base}/nra/${id}`);
  }

  // --- Charters ---------------------------------------------------------
  listCharters(): Observable<Charter[]> {
    return this.http.get<Charter[]>(`${this.base}/charters/`);
  }
  getCharter(id: string): Observable<Charter> {
    return this.http.get<Charter>(`${this.base}/charters/${id}`);
  }
  draftCharter(assessment_id: string, initiative_id: string): Observable<Charter> {
    return this.http.post<Charter>(`${this.base}/charters/draft`, {
      assessment_id, initiative_id,
    });
  }
  approveCharter(id: string): Observable<Charter> {
    return this.http.post<Charter>(`${this.base}/charters/${id}/approve`, {});
  }

  // --- Experts (directory + matching) -----------------------------------
  listExperts(): Observable<Expert[]> {
    return this.http.get<Expert[]>(`${this.base}/experts/`);
  }
  matchExpertsForCharter(charterId: string): Observable<ExpertMatch[]> {
    return this.http.get<ExpertMatch[]>(`${this.base}/experts/match/${charterId}`);
  }

  // --- Experts (self-service for EXPERT role) ---------------------------
  getMyExpertProfile(): Observable<Expert> {
    return this.http.get<Expert>(`${this.base}/experts/me`);
  }
  upsertMyExpertProfile(payload: ExpertProfileInput): Observable<Expert> {
    return this.http.put<Expert>(`${this.base}/experts/me`, payload);
  }
  listMyLeads(): Observable<ExpertLead[]> {
    return this.http.get<ExpertLead[]>(`${this.base}/experts/me/leads`);
  }
  listMyOutcomes(): Observable<ExpertOutcome[]> {
    return this.http.get<ExpertOutcome[]>(`${this.base}/experts/me/outcomes`);
  }

  // --- Partner ----------------------------------------------------------
  getCohortBenchmark(sectorCode: string): Observable<CohortBenchmark> {
    return this.http.get<CohortBenchmark>(
      `${this.base}/partner/cohort/${sectorCode}`,
    );
  }
  getCohortDistribution(sectorCode: string): Observable<CohortDistribution> {
    return this.http.get<CohortDistribution>(
      `${this.base}/partner/cohort/${sectorCode}/distribution`,
    );
  }
  listSchemes(): Observable<Scheme[]> {
    return this.http.get<Scheme[]>(`${this.base}/partner/schemes`);
  }

  // --- Platform overview -------------------------------------------------
  getPlatformOverview(): Observable<PlatformOverview> {
    return this.http.get<PlatformOverview>(`${this.base}/platform/overview`);
  }

  // --- Value creation (ROIC driver tree) ---------------------------------
  getDriverTree(firmId: string): Observable<DriverTree> {
    return this.http.get<DriverTree>(`${this.base}/firms/${firmId}/driver-tree`);
  }

  // --- Product & Data architecture ---------------------------------------
  getProductArchitecture(): Observable<ProductArchitecture> {
    return this.http.get<ProductArchitecture>(`${this.base}/platform/architecture`);
  }

  // --- NRA question catalogue --------------------------------------------
  getNraQuestions(): Observable<NRAQuestion[]> {
    return this.http.get<NRAQuestion[]>(`${this.base}/nra/questions`);
  }

  // --- Admin: module-wise permissions -----------------------------------
  adminListModules(): Observable<ModuleCatalogueItem[]> {
    return this.http.get<ModuleCatalogueItem[]>(`${this.base}/admin/modules`);
  }
  adminListUsers(): Observable<UserWithModules[]> {
    return this.http.get<UserWithModules[]>(`${this.base}/admin/users`);
  }
  adminSetUserModules(userId: string, moduleCodes: string[])
    : Observable<UserWithModules> {
    return this.http.put<UserWithModules>(
      `${this.base}/admin/users/${userId}/modules`,
      { module_codes: moduleCodes },
    );
  }

  // --- Firm financials (P&L + BS inputs for ROIC) -----------------------
  listFirmFinancials(firmId: string): Observable<FirmFinancials[]> {
    return this.http.get<FirmFinancials[]>(
      `${this.base}/firms/${firmId}/financials`);
  }
  createFirmFinancials(firmId: string, payload: FirmFinancialsInput)
    : Observable<FirmFinancials> {
    return this.http.post<FirmFinancials>(
      `${this.base}/firms/${firmId}/financials`, payload);
  }

  // --- DDExpert v3.1 -----------------------------------------------------
  createNraV31(payload: NraInputV31): Observable<NraResult> {
    return this.http.post<NraResult>(`${this.base}/nra/`, payload);
  }
  listBenchmarks(): Observable<BenchmarkGate[]> {
    return this.http.get<BenchmarkGate[]>(`${this.base}/platform/benchmarks`);
  }
}
