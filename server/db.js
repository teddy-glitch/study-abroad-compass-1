import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.resolve(__dirname, '../database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const dbPath = path.join(dbDir, 'compass.db');
export const db = new DatabaseSync(dbPath);

db.exec(`PRAGMA journal_mode = WAL;`);
db.exec(`PRAGMA foreign_keys = ON;`);

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      passport_number TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      phone_country_code TEXT DEFAULT '+91',
      home_country TEXT DEFAULT 'India',
      academic_level TEXT NOT NULL,
      academic_years TEXT NOT NULL,
      gpa_percentage REAL NOT NULL,
      gpa_scale TEXT NOT NULL DEFAULT '100%',
      field_of_interest TEXT NOT NULL,
      language_test_type TEXT NOT NULL,
      language_score TEXT NOT NULL,
      language_target TEXT DEFAULT '',
      budget_usd INTEGER NOT NULL DEFAULT 20000,
      preferred_country TEXT NOT NULL DEFAULT 'Germany',
      email_verified INTEGER NOT NULL DEFAULT 0,
      phone_verified INTEGER NOT NULL DEFAULT 0,
      auth_provider TEXT NOT NULL DEFAULT 'local',
      provider_subject TEXT DEFAULT '',
      failed_login_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT DEFAULT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS countries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      region TEXT NOT NULL,
      flag_emoji TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      quality_rating REAL NOT NULL,
      avg_visa_success_rate INTEGER NOT NULL,
      work_rights TEXT NOT NULL,
      post_study_work_visa TEXT NOT NULL,
      currency TEXT NOT NULL,
      overview TEXT NOT NULL,
      why_study_here TEXT NOT NULL,
      offer_letter_fee_usd INTEGER NOT NULL,
      tuition_avg_yearly_usd INTEGER NOT NULL,
      visa_fee_usd INTEGER NOT NULL,
      health_insurance_yearly_usd INTEGER NOT NULL,
      medical_test_fee_usd INTEGER NOT NULL,
      proof_of_funds_usd INTEGER NOT NULL,
      living_cost_yearly_usd INTEGER NOT NULL,
      min_gpa_percent REAL NOT NULL,
      min_ielts REAL NOT NULL,
      visa_tips TEXT NOT NULL,
      common_rejection_reasons TEXT NOT NULL,
      required_documents_json TEXT NOT NULL,
      application_steps_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      country_id INTEGER NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      monthly_rent_usd INTEGER NOT NULL,
      monthly_living_usd INTEGER NOT NULL,
      safety_score INTEGER NOT NULL,
      part_time_jobs TEXT NOT NULL,
      student_vibe TEXT NOT NULL,
      highlights TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS universities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      country_id INTEGER NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
      city_id INTEGER NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      ranking_world INTEGER NOT NULL,
      acceptance_rate INTEGER NOT NULL,
      grad_success_rate INTEGER NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 1,
      tuition_min_usd INTEGER NOT NULL,
      tuition_max_usd INTEGER NOT NULL,
      offer_letter_fee_usd INTEGER NOT NULL,
      min_gpa_percent REAL NOT NULL,
      min_ielts REAL NOT NULL,
      min_pte INTEGER NOT NULL,
      min_toefl INTEGER NOT NULL,
      min_german TEXT DEFAULT 'Not Required (English Track)',
      min_japanese TEXT DEFAULT 'Not Required (English Track)',
      intakes TEXT NOT NULL,
      required_documents_json TEXT NOT NULL,
      application_steps_json TEXT NOT NULL,
      description TEXT NOT NULL,
      sop_research_notes TEXT NOT NULL,
      website_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      university_id INTEGER NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      degree_level TEXT NOT NULL,
      duration TEXT NOT NULL,
      tuition_yearly_usd INTEGER NOT NULL,
      language_of_instruction TEXT NOT NULL,
      intake_months TEXT NOT NULL,
      career_outcomes TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scholarships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      country_id INTEGER NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
      university_id INTEGER REFERENCES universities(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      coverage_type TEXT NOT NULL,
      max_amount_usd INTEGER NOT NULL,
      deadline TEXT NOT NULL,
      eligibility_summary TEXT NOT NULL,
      easiest_way_guide TEXT NOT NULL,
      required_papers_json TEXT NOT NULL,
      official_link TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS news_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      country_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      full_content TEXT NOT NULL,
      source_name TEXT NOT NULL,
      published_date TEXT NOT NULL,
      impact_tag TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS document_checklists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      country_slug TEXT NOT NULL,
      doc_name TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      deadline TEXT DEFAULT '',
      notes TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS offer_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      university_id INTEGER NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      country_name TEXT NOT NULL,
      intake TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Submitted',
      sop_text TEXT DEFAULT '',
      submitted_docs_json TEXT NOT NULL,
      reference_code TEXT NOT NULL,
      submitted_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      message TEXT NOT NULL,
      context_country TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS email_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      consumed_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS phone_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      consumed_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS revoked_tokens (
      jti TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS used_captcha_nonces (
      nonce TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      event_type TEXT NOT NULL,
      ip_address TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  // Safe migrations for existing databases
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  const migrations = [
    ['email_verified', 'ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0'],
    ['phone_country_code', "ALTER TABLE users ADD COLUMN phone_country_code TEXT DEFAULT '+91'"],
    ['phone_verified', 'ALTER TABLE users ADD COLUMN phone_verified INTEGER NOT NULL DEFAULT 0'],
    ['auth_provider', "ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'local'"],
    ['provider_subject', "ALTER TABLE users ADD COLUMN provider_subject TEXT DEFAULT ''"],
    ['failed_login_attempts', 'ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0'],
    ['locked_until', 'ALTER TABLE users ADD COLUMN locked_until TEXT DEFAULT NULL']
  ];
  for (const [col, sql] of migrations) {
    if (!cols.includes(col)) {
      db.exec(sql);
    }
  }
  // Ensure pre-seeded demo account remains verified after migration
  db.prepare("UPDATE users SET email_verified = 1, phone_verified = 1 WHERE email = 'aarav.sharma@student.edu'").run();
}
