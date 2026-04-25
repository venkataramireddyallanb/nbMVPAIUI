/**
 * API types — shared by services and components.
 * Keep these in sync with the Flask-RESTX Swagger (/api/v1/docs/).
 */

export type UserRole = 'owner' | 'operator' | 'expert' | 'partner' | 'admin';
export type Band = 'Legacy' | 'Siloed' | 'Strategic' | 'Future-Ready';
export type EvidenceTier = 'L0a' | 'L0b' | 'L1' | 'L2' | 'L3' | 'L4';
export type DimensionCode = 'S' | 'O' | 'SM' | 'T' | 'SK';
export type CharterStatus =
  | 'draft' | 'pending_approval' | 'approved'
  | 'in_delivery' | 'completed' | 'cancelled';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  tenant_id: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  user?: User;
}

export interface Firm {
  id: string;
  legal_name: string;
  display_name?: string;
  sector_code: string;
  size_band: string;
  cin?: string;
  gstin?: string;
  state?: string;
  city?: string;
  founded_year?: string;
  sub_persona_tags?: string[];
}

export interface DimensionScore {
  dimension_code: DimensionCode;
  value: number;
  raw_sum: number;
  evidence_tier: EvidenceTier;
}

export interface NraResult {
  assessment_id: string;
  firm_id: string;
  stage: string;
  composite_score: number;
  band: Band;
  scores: DimensionScore[];
  narrative?: string | null;
}

export interface Snapshot {
  sector_code: string;
  sector_name: string;
  macro_context: {
    sector_growth_pct_yoy: number;
    roic_median_pct: number;
    recent_scheme_changes: Array<{ scheme: string; change: string; evidence_tier: EvidenceTier }>;
    refreshed_at: string;
  };
  top_initiatives: Array<{
    title: string;
    transformation_type: string;
    target_dimension: DimensionCode;
    roic_impact_bps: number;
    horizon_months: number;
    evidence_tier: EvidenceTier;
  }>;
  narrative: string;
  is_read_only: boolean;
}

export interface Charter {
  id: string;
  firm_id: string;
  title: string;
  purpose: string;
  scope: string;
  success_metrics: Array<{ name: string; baseline?: unknown; target?: unknown; unit?: string }>;
  milestones_summary: Array<{ name: string; due_in_days?: number }>;
  risks: string[];
  required_skills: string[];
  budget_inr: number;
  status: CharterStatus;
  approved_at?: string;
}

export interface ExpertMatch {
  expert_id: string;
  display_name: string;
  fit_score: number;
  reason_codes: string[];
  rank_position: number;
}

export interface Expert {
  id: string;
  display_name: string;
  headline: string;
  expertise_codes: string[];
  sector_codes: string[];
  languages: string[];
  states_served: string[];
  availability_score: number;
  has_anchor_evidence: boolean;
}

export interface ExpertProfileInput {
  headline: string;
  bio?: string;
  expertise_codes: string[];
  sector_codes: string[];
  languages: string[];
  states_served: string[];
  availability_score?: number;
}

export interface ExpertLead {
  charter_id: string;
  charter_title: string;
  firm_name: string;
  firm_sector: string;
  firm_state: string;
  fit_score: number;
  reason_codes: string[];
  rank_position: number;
  charter_status: CharterStatus;
  created_at: string;
}

export interface ExpertOutcome {
  charter_id: string;
  charter_title: string;
  closed_at: string;
  evidence_grade: 'low_evidence' | 'evidenced' | 'proven';
  delta_pct: number;
  summary: string;
}

export interface PrescreenerResult {
  probable_score: number;
  probable_band: Band;
  confidence: 'low' | 'medium';
}

export interface CohortBenchmark {
  sector_code: string;
  n_firms: number;
  median_composite: number;
  median_by_dimension: Record<DimensionCode, number>;
  scheme_uptake: any;
  is_exposed: boolean;
}

export interface CohortDistribution {
  sector_code: string;
  n_firms: number;
  is_exposed: boolean;
  distribution: Array<{ band: Band; n_firms: number; pct: number }>;
}

export interface Scheme {
  scheme_code: string;
  scheme_name: string;
  ministry: string;
  applicable_sectors: string[];
  applicable_size_bands: string[];
  deadline: string | null;
  summary: string;
  evidence_tier: EvidenceTier;
}

// ---- Platform Overview ----------------------------------------------
export interface PersonaCard {
  key: 'sme' | 'expert' | 'partner';
  label: string;
  tagline: string;
  value_props: string[];
}
export interface WaveStep {
  code: string;
  name: string;
  summary: string;
  personas: string[];
}
export interface InvariantItem {
  code: string;
  summary: string;
  enforced_by: string;
}
export interface CallerContext {
  role: UserRole;
  tenant_id: string;
  persona: 'sme' | 'expert' | 'partner' | 'admin';
  current_wave: string | null;
  headline_metric: { kind: string; label: string; value: any };
}
export interface PlatformOverview {
  platform_name: string;
  platform_version: string;
  tagline: string;
  personas: PersonaCard[];
  waves: WaveStep[];
  invariants: InvariantItem[];
  you: CallerContext;
}

// ---- Value creation (ROIC driver tree) ------------------------------
export interface DriverNode {
  label: string;
  value: number;
  unit: 'INR' | 'percent' | 'ratio';
  delta_bps: number | null;
  note: string;
}

export interface ValueReading {
  operating_margin_pct: number;
  capital_turnover: number;
  effective_tax_rate_pct: number;
  roic_pct: number;
  roa_pct: number | null;
  drivers: DriverNode[];
}

export interface DriverTree {
  firm_id: string;
  sector_code: string | null;
  is_asset_intensive: boolean;
  period_code: string | null;
  period_end_year: number | null;
  evidence_tier: EvidenceTier;
  current: ValueReading | null;
  projected: ValueReading | null;
  initiative_uplifts_bps: number[];
}

// ---- Product & Data Architecture -------------------------------------
export interface ArchitectureLayer {
  name: string;
  responsibility: string;
  examples: string[];
}
export interface ArchitectureEntity {
  name: string;
  table: string;
  tenant_scoped: boolean;
  row_count: number;
  purpose: string;
}
export interface ArchitectureRelationship {
  parent: string;
  child: string;
  kind: '1-to-many' | '1-to-1' | 'many-to-many';
  cascade: 'CASCADE' | 'SET NULL' | 'none';
  note: string;
}
export interface ArchitectureWaveMapping {
  wave: string;
  endpoint: string;
  tables_written: string[];
  tables_read: string[];
}
export interface ProductArchitecture {
  layers: ArchitectureLayer[];
  entities: ArchitectureEntity[];
  relationships: ArchitectureRelationship[];
  wave_mapping: ArchitectureWaveMapping[];
}

// ---- NRA question catalogue (dTAS v2) ---------------------------------
export interface NRAQuestion {
  code: string;
  dimension: DimensionCode;
  order: number;
  text: string;
  rubric: string[];
}

// ---- Admin: module-wise permissions ----------------------------------
export interface ModuleCatalogueItem {
  code: string;
  label: string;
  group: 'SME journey' | 'Expert' | 'Partner' | 'Platform' | 'Admin';
  description: string;
}
export interface UserWithModules {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  module_codes: string[];
  implicit_all: boolean;
}

// ---- Firm financials (ROIC inputs) -----------------------------------
export interface FirmFinancials {
  id: string;
  firm_id: string;
  period_code: string;
  period_end_year: number;
  revenue: number;
  operating_profit: number;
  profit_before_tax: number;
  tax: number;
  invested_capital: number;
  total_assets: number | null;
  evidence_tier: EvidenceTier;
  source: 'owner_input' | 'mca' | 'gst' | 'upload';
}
export interface FirmFinancialsInput {
  period_code: string;
  period_end_year: number;
  revenue: number;
  operating_profit: number;
  profit_before_tax: number;
  tax: number;
  invested_capital: number;
  total_assets?: number;
  evidence_tier?: EvidenceTier;
  source?: 'owner_input' | 'mca' | 'gst' | 'upload';
}

// ---- DDExpert v3.1 — Horizon + Priority + Transformation ---------------
export type AssessmentHorizon = 'immediate' | 'short' | 'medium' | 'long';
export type PriorityMode = 'mode_a_dimension' | 'mode_b_driver';
export type PriorityDriver =
  | 'revenue_growth' | 'margin' | 'working_capital' | 'productivity'
  | 'market_expansion' | 'customer_retention' | 'compliance_risk';
export type TransformationType =
  | 'process' | 'cx' | 'business_model' | 'organisational'
  | 'digital' | 'hybrid';

export interface NraInputV31 {
  firm_id: string;
  raw_sums: Record<string, number>;
  horizon?: AssessmentHorizon;
  priority_mode?: PriorityMode;
  priority_dimension?: DimensionCode;
  priority_driver?: PriorityDriver;
  evidence_tiers?: Record<string, string>;
  include_narrative?: boolean;
}

// Extends NraResult with inferred transformation type.
export interface NraResultV31 extends NraResult {
  transformation_type: TransformationType | null;
  transformation_secondary: TransformationType | null;
}

// ---- DDExpert v3.1 Table 5 — benchmark family ---------------------------
export interface BenchmarkGate {
  output_type: string;
  benchmark_kind: string;
  target_bar: string;
  promotion_gate_for: string;
}
