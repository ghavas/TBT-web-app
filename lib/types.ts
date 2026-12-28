export type User = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  role: string;
  created_at: string;
};

export type Bowler = {
  id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  date_of_birth: string; // empty for bowlers signed up as adults
  is_senior: number;
  category: string;
  usbc_id: string | null;
  average: number | null;
  graduation_year: number | null;
  is_family: number;
};

export type TournamentStatus = "draft" | "open" | "closed" | "completed";

export type Tournament = {
  id: number;
  slug: string;
  name: string;
  start_date: string;
  end_date: string | null;
  center_name: string;
  center_address: string | null;
  description: string | null;
  entry_fee_cents: number;
  capacity: number | null;
  divisions: string;
  games: number;
  status: TournamentStatus;
  registration_closes: string | null;
  jr_gold_spots: string | null;
  scholarship_info: string | null;
  live_scoring: number;
  format: string | null;
  kind: "youth" | "adult";
  allow_youth: number;
  youth_waiver: string | null;
  flyer_version: string | null;
  video_url: string | null;
  is_test: number;
  is_doubles: number; // one adult and one junior enter as a team; entry_fee_cents is then per team
  side_pots: string | null; // one per line, see lib/doubles.ts
  show_money: number;
  lineage_per_game_cents: number | null;
  hosting_per_entry_cents: number | null;
  added_money_cents: number;
  added_money_note: string | null;
};

export type EntryStatus = "pending" | "paid" | "cancelled" | "refunded";

export type Entry = {
  id: number;
  tournament_id: number;
  bowler_id: number;
  user_id: number;
  division: string;
  status: EntryStatus;
  amount_cents: number;
  payment_method: string | null;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  payment_ref: string | null;
  paid_at: string | null;
  consent_at: string | null;
  squad: string | null;
  lane: string | null;
  admin_note: string | null;
  waiver_name: string | null;
  waiver_at: string | null;
  waiver_text: string | null;
  rule400_name: string | null;
  rule400_at: string | null;
  team_ref: string | null; // shared by the two partners of a doubles team
  side_pots: string | null;
  created_at: string;
};
