// Database tables. They are created automatically the first time the app runs.
// Flyer pictures sit in their own table so that lists of tournaments don't load them.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'member',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bowlers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  category TEXT NOT NULL,
  usbc_id TEXT,
  average INTEGER,
  graduation_year INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS bowlers_user ON bowlers(user_id);

CREATE TABLE IF NOT EXISTS tournaments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  center_name TEXT NOT NULL,
  center_address TEXT,
  description TEXT,
  entry_fee_cents INTEGER NOT NULL,
  capacity INTEGER,
  divisions TEXT NOT NULL,
  games INTEGER NOT NULL DEFAULT 6,
  status TEXT NOT NULL DEFAULT 'draft',
  registration_closes TEXT,
  jr_gold_spots TEXT,
  scholarship_info TEXT,
  live_scoring INTEGER NOT NULL DEFAULT 1,
  format TEXT,
  kind TEXT NOT NULL DEFAULT 'youth',
  allow_youth INTEGER NOT NULL DEFAULT 1,
  youth_waiver TEXT,
  flyer_version TEXT,
  video_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS flyers (
  tournament_id INTEGER PRIMARY KEY REFERENCES tournaments(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL,
  data BLOB NOT NULL
);

CREATE TABLE IF NOT EXISTS external_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  city TEXT,
  center_name TEXT,
  start_date TEXT NOT NULL,
  end_date TEXT,
  url TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  bowler_id INTEGER NOT NULL REFERENCES bowlers(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  division TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  amount_cents INTEGER NOT NULL,
  payment_method TEXT,
  stripe_session_id TEXT,
  stripe_payment_intent TEXT,
  payment_ref TEXT,
  paid_at TEXT,
  consent_at TEXT,
  squad TEXT,
  lane TEXT,
  admin_note TEXT,
  waiver_name TEXT,
  waiver_at TEXT,
  waiver_text TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tournament_id, bowler_id)
);
CREATE INDEX IF NOT EXISTS entries_tournament ON entries(tournament_id);
CREATE INDEX IF NOT EXISTS entries_session ON entries(stripe_session_id);

CREATE TABLE IF NOT EXISTS consent_forms (
  entry_id INTEGER PRIMARY KEY REFERENCES entries(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  parent_name TEXT,
  signed_at TEXT NOT NULL,
  pdf BLOB
);

CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  game_number INTEGER NOT NULL,
  rolls TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  complete INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (entry_id, game_number)
);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);
`;

// Changes for databases made by an earlier version. Each runs once; errors mean it already ran.
// In a grouped entry, the later statements run only when the first one does, so they happen exactly once.
export const MIGRATIONS: (string | string[])[] = [
  "ALTER TABLE entries ADD COLUMN payment_ref TEXT",
  "CREATE INDEX IF NOT EXISTS entries_ref ON entries(payment_ref)",
  "ALTER TABLE tournaments ADD COLUMN format TEXT",
  "ALTER TABLE tournaments ADD COLUMN kind TEXT NOT NULL DEFAULT 'youth'",
  "ALTER TABLE tournaments ADD COLUMN allow_youth INTEGER NOT NULL DEFAULT 1",
  "ALTER TABLE tournaments ADD COLUMN youth_waiver TEXT",
  "ALTER TABLE entries ADD COLUMN waiver_name TEXT",
  "ALTER TABLE entries ADD COLUMN waiver_at TEXT",
  "ALTER TABLE entries ADD COLUMN waiver_text TEXT",
  "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'member'",
  "ALTER TABLE tournaments ADD COLUMN flyer_version TEXT",
  // 1 = family member of the account holder; 0 = added by someone outside the family, shown as Not registered.
  "ALTER TABLE bowlers ADD COLUMN is_family INTEGER NOT NULL DEFAULT 1",
  // USBC Rule 400: a youth bowler in an adult event takes any prize as a SMART scholarship instead of cash.
  "ALTER TABLE entries ADD COLUMN rule400_name TEXT",
  "ALTER TABLE entries ADD COLUMN rule400_at TEXT",
  // Public money tracker per event.
  "ALTER TABLE tournaments ADD COLUMN show_money INTEGER NOT NULL DEFAULT 1",
  "ALTER TABLE tournaments ADD COLUMN lineage_per_game_cents INTEGER",
  "ALTER TABLE tournaments ADD COLUMN hosting_per_entry_cents INTEGER",
  "ALTER TABLE tournaments ADD COLUMN added_money_cents INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE tournaments ADD COLUMN added_money_note TEXT",
  "ALTER TABLE tournaments ADD COLUMN video_url TEXT",
  // Adults say whether they are Senior (over 50), since their birthday is not asked for.
  "ALTER TABLE bowlers ADD COLUMN is_senior INTEGER NOT NULL DEFAULT 0",
  // Test events, seen by admins only. The director's mock Winter Classic becomes one, and gets a mock memorial beside it.
  [
    "ALTER TABLE tournaments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0",
    "UPDATE tournaments SET is_test = 1 WHERE slug = 'winter-classic-2027'",
    `INSERT INTO tournaments (slug, name, start_date, center_name, center_address, description, entry_fee_cents, divisions, games, status, kind, allow_youth, live_scoring, is_test)
     SELECT 'test-allan-feid-sr-memorial-2027', 'TEST Annual Allan Feid Sr. Memorial Tournament', '2027-08-21', 'Boonton Lanes', 'Boonton, NJ',
            'Mock event for testing. The fee, games and division are placeholders.', 5000, 'Open', 4, 'open', 'adult', 1, 1, 1
     WHERE EXISTS (SELECT 1 FROM tournaments WHERE slug = 'winter-classic-2027')`,
  ],
  // Adult/junior doubles: partners share a team_ref, and each entry keeps the side pots chosen for it.
  "ALTER TABLE tournaments ADD COLUMN side_pots TEXT",
  "ALTER TABLE entries ADD COLUMN team_ref TEXT",
  "ALTER TABLE entries ADD COLUMN side_pots TEXT",
  "CREATE INDEX IF NOT EXISTS entries_team ON entries(team_ref)",
  // The mock memorial becomes doubles, with placeholders for what isn't decided yet.
  [
    "ALTER TABLE tournaments ADD COLUMN is_doubles INTEGER NOT NULL DEFAULT 0",
    `UPDATE tournaments SET is_doubles = 1, entry_fee_cents = CASE WHEN entry_fee_cents = 5000 THEN 10000 ELSE entry_fee_cents END,
            side_pots = 'High game: $10' || char(10) || 'High series: $10',
            format = COALESCE(format, 'Adult/junior doubles, scratch, both bowlers'' pins added together'),
            description = 'Mock event for testing. The team fee, games, side pots and scoring are placeholders.'
     WHERE slug = 'test-allan-feid-sr-memorial-2027' AND is_test = 1`,
  ],
];
