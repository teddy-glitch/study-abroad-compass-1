import { db } from './db.js';
import crypto from 'node:crypto';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function seedDatabase() {
  const cCount = db.prepare('SELECT COUNT(*) as c FROM countries').get().c;
  const uCount = db.prepare('SELECT COUNT(*) as c FROM universities').get().c;
  const nCount = db.prepare('SELECT COUNT(*) as c FROM news_articles').get().c;
  if (cCount > 0 && uCount > 0 && nCount > 0) {
    return;
  }

  console.log('Seeding Study Abroad Compass database...');
  db.exec('BEGIN');
  try {
    if (cCount > 0 && (uCount === 0 || nCount === 0)) {
      db.exec('DELETE FROM news_articles; DELETE FROM scholarships; DELETE FROM courses; DELETE FROM universities; DELETE FROM cities; DELETE FROM countries;');
    }

  const insertCountry = db.prepare(`
    INSERT INTO countries (
      slug, name, region, flag_emoji, accent_color, quality_rating, avg_visa_success_rate,
      work_rights, post_study_work_visa, currency, overview, why_study_here,
      offer_letter_fee_usd, tuition_avg_yearly_usd, visa_fee_usd, health_insurance_yearly_usd,
      medical_test_fee_usd, proof_of_funds_usd, living_cost_yearly_usd,
      min_gpa_percent, min_ielts, visa_tips, common_rejection_reasons,
      required_documents_json, application_steps_json
    ) VALUES (
      @slug, @name, @region, @flag_emoji, @accent_color, @quality_rating, @avg_visa_success_rate,
      @work_rights, @post_study_work_visa, @currency, @overview, @why_study_here,
      @offer_letter_fee_usd, @tuition_avg_yearly_usd, @visa_fee_usd, @health_insurance_yearly_usd,
      @medical_test_fee_usd, @proof_of_funds_usd, @living_cost_yearly_usd,
      @min_gpa_percent, @min_ielts, @visa_tips, @common_rejection_reasons,
      @required_documents_json, @application_steps_json
    )
  `);

  const countriesData = [
    {
      slug: 'usa',
      name: 'United States',
      region: 'North America',
      flag_emoji: '🇺🇸',
      accent_color: '#3B82F6',
      quality_rating: 4.9,
      avg_visa_success_rate: 81,
      work_rights: '20 hrs/week on-campus during semesters; full-time on breaks (CPT/OPT)',
      post_study_work_visa: '12 months OPT + 24 months STEM OPT extension (36 months total)',
      currency: 'USD ($)',
      overview: 'Home to the world\'s highest concentration of top-ranked research universities, flexible interdisciplinary curricula, and unmatched Silicon Valley & Fortune 500 career pathways.',
      why_study_here: 'Unrivaled research funding, Teaching/Research Assistantships (TA/RA) that waive tuition, and 3-year STEM OPT work authorization.',
      offer_letter_fee_usd: 90,
      tuition_avg_yearly_usd: 38000,
      visa_fee_usd: 535, // $185 DS-160 + $350 SEVIS I-901
      health_insurance_yearly_usd: 2400,
      medical_test_fee_usd: 220, // MMR, TB, meningococcal immunization records
      proof_of_funds_usd: 45000,
      living_cost_yearly_usd: 18000,
      min_gpa_percent: 75,
      min_ielts: 6.5,
      visa_tips: 'Clearly explain why your specific US degree fits your career plan back home or globally. Show liquid bank funds/education loan covering at least 1 full year of I-20 cost without suspicious sudden deposits.',
      common_rejection_reasons: 'Section 214(b) unclear intent to return, unverified or borrowed lump-sum bank deposits, weak academic rationale for choosing a specific university, memorized robotic interview answers.',
      required_documents_json: JSON.stringify([
        'Valid Passport (6+ months validity)',
        'Official Academic Transcripts & Degree/High School Certificates',
        'IELTS / TOEFL / PTE Scorecard',
        'SAT / ACT or GRE / GMAT (if required by department)',
        'Statement of Purpose (SOP) & 2–3 Letters of Recommendation',
        'Bank Solvency / Loan Sanction Letter for Form I-20',
        'Immunization & TB Screening Form',
        'DS-160 Confirmation & SEVIS I-901 Fee Receipt'
      ]),
      application_steps_json: JSON.stringify([
        'Shortlist 4–6 universities (Safe, Target, Reach) matching GPA & test scores',
        'Take IELTS/TOEFL & GRE/SAT at least 6 months before intake',
        'Draft tailored SOP referencing specific labs, faculty, and electives',
        'Submit online application + application fee ($70–$120) or request fee waiver',
        'Receive Admission Offer & upload financial proof to obtain Form I-20',
        'Pay $350 SEVIS I-901 fee, file DS-160 ($185), and attend F-1 Visa Interview'
      ])
    },
    {
      slug: 'uk',
      name: 'United Kingdom',
      region: 'Europe',
      flag_emoji: '🇬🇧',
      accent_color: '#6366F1',
      quality_rating: 4.8,
      avg_visa_success_rate: 89,
      work_rights: '20 hrs/week during term time; full-time during official vacations',
      post_study_work_visa: '2-year Graduate Route Visa (3 years for PhD)',
      currency: 'GBP (£)',
      overview: 'Offers globally respected 3-year Bachelor\'s and 1-year Master\'s degrees, saving students an entire year of tuition and living costs compared to other destinations.',
      why_study_here: '1-year Master\'s cuts total living costs significantly, transparent CAS-based visa process, and historic global research prestige.',
      offer_letter_fee_usd: 35,
      tuition_avg_yearly_usd: 26000,
      visa_fee_usd: 625, // £490 Student Visa
      health_insurance_yearly_usd: 990, // £776 Immigration Health Surcharge (IHS) per year
      medical_test_fee_usd: 110, // Approved TB test clinic
      proof_of_funds_usd: 19500, // 9 months living (£1,483 London / £1,136 outside) + remaining tuition
      living_cost_yearly_usd: 16500,
      min_gpa_percent: 65,
      min_ielts: 6.5,
      visa_tips: 'Keep your tuition + 9 months living funds untouched in an approved bank account for at least 28 consecutive days before applying. Complete your TB test early at a UKVI-approved clinic.',
      common_rejection_reasons: '28-day bank statement rule violated by even 1 day, missing TB certificate, using a non-approved financial institution, failing the UKVI credibility interview.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Academic Transcripts & Certificates (10th, 12th, Bachelor\'s)',
        'IELTS / PTE / TOEFL UKVI-accepted Score',
        'Personal Statement / SOP & Reference Letters',
        'CAS (Confirmation of Acceptance for Studies) Letter from University',
        '28-Day Maturing Bank Statement or Official Education Loan Letter',
        'UKVI Approved TB Test Certificate',
        'ATAS Certificate (for sensitive STEM/Aerospace/AI research tracks)'
      ]),
      application_steps_json: JSON.stringify([
        'Apply via UCAS (Undergrad) or direct university portal (Postgrad)',
        'Receive Conditional Offer -> fulfill final grades/IELTS -> get Unconditional Offer',
        'Pay tuition deposit (£2,000–£5,000) to trigger CAS issuance',
        'Hold remaining tuition + 9-month living funds for 28 consecutive days',
        'Take UKVI TB test and pay Immigration Health Surcharge (IHS) + Visa Fee',
        'Submit biometrics at VFS Global / TLScontact and receive eVisa'
      ])
    },
    {
      slug: 'germany',
      name: 'Germany',
      region: 'Europe',
      flag_emoji: '🇩🇪',
      accent_color: '#10B981',
      quality_rating: 4.9,
      avg_visa_success_rate: 88,
      work_rights: '140 full days or 280 half days per year (20 hrs/week)',
      post_study_work_visa: '18-month Job Seeker Residence Permit + EU Blue Card path',
      currency: 'EUR (€)',
      overview: 'Europe\'s engineering and research powerhouse where public universities charge €0 tuition fees for most Bachelor\'s and Master\'s programs—even for international students.',
      why_study_here: 'Zero or minimal public university tuition (€150–€350 semester fee), strong industry R&D internships, and high post-graduation salaries.',
      offer_letter_fee_usd: 80, // Uni-Assist €75
      tuition_avg_yearly_usd: 650, // Semester contribution (~€300 x 2), Baden-Württemberg €3,000 exception
      visa_fee_usd: 85, // €75 National Visa
      health_insurance_yearly_usd: 1550, // Public student insurance (TK/AOK ~€125/mo)
      medical_test_fee_usd: 75,
      proof_of_funds_usd: 12900, // Sperrkonto Blocked Account (~€11,904/year)
      living_cost_yearly_usd: 12500,
      min_gpa_percent: 72,
      min_ielts: 6.5,
      visa_tips: 'Open your German Blocked Account (Sperrkonto — Expatrio/Coracle/Fintiba) with €11,904 well ahead of your embassy slot. If from India/China/Vietnam, obtain your APS Certificate 3–4 months early!',
      common_rejection_reasons: 'Missing APS certificate (mandatory for India/China/Vietnam), insufficient Sperrkonto balance, weak motivation letter explaining German curriculum alignment, missing ECTS credit mapping.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'APS Certificate (if applicable for home country)',
        'Certified Academic Transcripts & Module Descriptions (ECTS)',
        'IELTS / TOEFL (for English programs) or TestDaF / Goethe B2-C1 (for German)',
        'Letter of Motivation (LOM) & Europass CV',
        'Sperrkonto (Blocked Account) Confirmation with €11,904',
        'Public German Health Insurance (TK / AOK / Barmer) Incoming Coverage',
        'Uni-Assist VPD or Direct University Admission Letter'
      ]),
      application_steps_json: JSON.stringify([
        'Verify university degree eligibility on Anabin / DAAD database',
        'Apply for APS Certificate (if required) and prepare ECTS course syllabus',
        'Apply via Uni-Assist or university portal (Winter intake deadline: May–July)',
        'Receive Admission Letter and open €11,904 Blocked Account (Sperrkonto)',
        'Arrange incoming travel & statutory German student health insurance',
        'Attend German Embassy/Consulate D-Visa appointment'
      ])
    },
    {
      slug: 'canada',
      name: 'Canada',
      region: 'North America',
      flag_emoji: '🇨🇦',
      accent_color: '#EF4444',
      quality_rating: 4.7,
      avg_visa_success_rate: 72,
      work_rights: '24 hrs/week off-campus during academic terms; full-time during scheduled breaks',
      post_study_work_visa: 'Up to 3-year Post-Graduation Work Permit (PGWP) for eligible programs',
      currency: 'CAD ($)',
      overview: 'Known for welcoming multicultural campuses, co-op paid work terms integrated into degrees, and clear Permanent Residency pathways.',
      why_study_here: 'Paid Co-op internships, safe cities, and direct Express Entry PR advantages for Canadian graduates.',
      offer_letter_fee_usd: 95,
      tuition_avg_yearly_usd: 25000,
      visa_fee_usd: 175, // CAD 150 study permit + CAD 85 biometrics
      health_insurance_yearly_usd: 750,
      medical_test_fee_usd: 160, // IRCC Panel Physician upfront medical
      proof_of_funds_usd: 15500, // CAD 20,635 living funds + 1st year tuition
      living_cost_yearly_usd: 15500,
      min_gpa_percent: 72,
      min_ielts: 6.5,
      visa_tips: 'Under updated IRCC rules, ensure your DLI institution issues a Provincial Attestation Letter (PAL) if required, pay 1st-year tuition, and prove CAD 20,635+ in liquid living funds (GIC or verified bank balance).',
      common_rejection_reasons: 'Missing Provincial Attestation Letter (PAL), vague Statement of Purpose failing to justify course progression, insufficient liquid proof of funds, weak home ties.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Letter of Acceptance (LOA) from Designated Learning Institution (DLI)',
        'Provincial Attestation Letter (PAL) where applicable',
        'IELTS (6.5 overall, no band <6.0) / PTE / TOEFL',
        'Academic Transcripts & Graduation Certificates',
        'GIC Certificate (CAD 20,635) + First Year Tuition Payment Receipt',
        'IRCC Panel Physician Upfront Medical Exam Sheet',
        'Client Information / Study Plan (SOP) & Police Clearance (if requested)'
      ]),
      application_steps_json: JSON.stringify([
        'Check PGWP eligibility of your university and program on IRCC portal',
        'Apply with transcripts and IELTS/PTE/TOEFL to receive LOA',
        'Pay tuition deposit to receive Provincial Attestation Letter (PAL)',
        'Purchase GIC (CAD 20,635+) and complete Upfront Medical Exam',
        'Write a factual, logical Study Plan (SOP) addressing career ROI',
        'Submit Study Permit application online & complete Biometrics'
      ])
    },
    {
      slug: 'australia',
      name: 'Australia',
      region: 'Oceania',
      flag_emoji: '🇦🇺',
      accent_color: '#F59E0B',
      quality_rating: 4.8,
      avg_visa_success_rate: 83,
      work_rights: '48 hrs/fortnight during study; unlimited hours during scheduled breaks',
      post_study_work_visa: '2–4 years Temporary Graduate Visa (Subclass 485) — extra year for regional cities',
      currency: 'AUD ($)',
      overview: 'Combines Group of Eight research excellence, sunny coastal student cities, generous minimum wages for part-time jobs, and strong STEM & healthcare demand.',
      why_study_here: 'High part-time minimum wage (~AUD $24+/hr), 20–30% merit scholarships automatically assessed, and regional post-study visa extensions.',
      offer_letter_fee_usd: 75,
      tuition_avg_yearly_usd: 28000,
      visa_fee_usd: 1050, // AUD 1,600 Subclass 500
      health_insurance_yearly_usd: 520, // OSHC ~AUD 750/yr
      medical_test_fee_usd: 150, // HAP ID panel medical
      proof_of_funds_usd: 20500, // AUD 29,710 living + tuition + travel
      living_cost_yearly_usd: 19500,
      min_gpa_percent: 68,
      min_ielts: 6.5,
      visa_tips: 'Prepare a genuine, evidence-backed Genuine Student (GS) statement instead of generic templates. Clear your OSHC policy and verify your family\'s genuine annual income/savings early.',
      common_rejection_reasons: 'Failing the Genuine Student (GS) assessment, unverified family income documents, sudden unexplained bank deposits, huge unexplained study gaps.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Confirmation of Enrolment (CoE) from Australian University',
        'Genuine Student (GS) Responses & Academic Transcripts',
        'IELTS / PTE Academic / TOEFL iBT Scorecard',
        'Overseas Student Health Cover (OSHC) Policy for full visa duration',
        'Financial Capacity Proof (AUD 29,710/yr living + 1st yr tuition + travel)',
        'HAP ID Medical Examination & Biometrics'
      ]),
      application_steps_json: JSON.stringify([
        'Apply to university with transcripts & IELTS/PTE (many waive application fees)',
        'Receive Offer Letter (often bundled with 15–30% Merit Scholarship)',
        'Clear Genuine Student financial screening if requested by university',
        'Pay tuition deposit + OSHC to receive Confirmation of Enrolment (CoE)',
        'Complete Panel Physician Medical Exam via HAP ID',
        'Lodge Subclass 500 Student Visa online via ImmiAccount'
      ])
    },
    {
      slug: 'japan',
      name: 'Japan',
      region: 'Asia',
      flag_emoji: '🇯🇵',
      accent_color: '#EC4899',
      quality_rating: 4.8,
      avg_visa_success_rate: 94,
      work_rights: '28 hrs/week with Permission to Engage in Activity Other Than That Permitted',
      post_study_work_visa: 'Easy transition to Engineer/Specialist in Humanities/International Services Work Visa',
      currency: 'JPY (¥)',
      overview: 'Global leader in robotics, semiconductor engineering, AI, and design—offering surprisingly affordable national university tuition and the world-famous MEXT full scholarship.',
      why_study_here: 'Ultra-low public tuition (~¥535,800 / ~$3,600/yr), 94%+ visa success rate, ultra-safe cities, and acute demand for international STEM talent.',
      offer_letter_fee_usd: 65,
      tuition_avg_yearly_usd: 4200, // National universities ~¥535,800/yr
      visa_fee_usd: 25,
      health_insurance_yearly_usd: 220, // National Health Insurance (~¥2,000/month with student discount)
      medical_test_fee_usd: 60,
      proof_of_funds_usd: 11500, // ~¥1.8M–¥2M for COE
      living_cost_yearly_usd: 10500,
      min_gpa_percent: 70,
      min_ielts: 6.0,
      visa_tips: 'Contact professors 6–9 months early with a crisp 2-page Research Proposal for Master\'s/PhD or apply to G30 English-taught degrees. MEXT Embassy track opens every April–May!',
      common_rejection_reasons: 'Incomplete Certificate of Eligibility (COE) financial sponsor docs, inconsistencies in educational history (missing 12-year schooling proof), weak research plan.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Certificate of Eligibility (COE) sponsored by Japanese University',
        'Academic Transcripts & Graduation Certificates (covering 12+ yrs)',
        'IELTS/TOEFL (English Track) or JLPT N2/N1 (Japanese Track)',
        'Research Proposal / Study Plan & Faculty Acceptance Email (for Grad)',
        'Sponsor Bank Balance (~$11,500+) & Income Certificate',
        'Health Certificate (MEXT/University Standard Medical Form)'
      ]),
      application_steps_json: JSON.stringify([
        'Choose English-taught (G30/PEAK/IGP) or Japanese-taught (JLPT) track',
        'Prepare Research Plan & email prospective supervisors (for Master\'s/PhD)',
        'Apply for MEXT Embassy/University Scholarship or direct university admission',
        'Receive Admission & university applies to Immigration Bureau for your COE',
        'Take physical COE + Passport + Visa Form to Japanese Embassy ($25 or free)',
        'Land in Japan, register at Ward Office, and enroll in National Health Insurance'
      ])
    },
    {
      slug: 'russia',
      name: 'Russia',
      region: 'Eurasia / Europe',
      flag_emoji: '🇷🇺',
      accent_color: '#8B5CF6',
      quality_rating: 4.5,
      avg_visa_success_rate: 95,
      work_rights: 'Part-time work permitted for full-time accredited university students without separate work permit',
      post_study_work_visa: 'Simplified Residence Permit (VNZh) for Honors Graduates + 1-year job search options',
      currency: 'RUB (₽)',
      overview: 'Renowned for mathematics, computer science (ICPC champions), aerospace, and affordable NMC/WHO-recognized medical & engineering degrees, backed by 30,000 annual Russian Government full-tuition scholarships.',
      why_study_here: 'Very affordable tuition ($2,500–$6,000/yr), cheap dormitories ($30–$90/mo), and huge Government Quota / Open Doors Olympiad scholarships.',
      offer_letter_fee_usd: 20,
      tuition_avg_yearly_usd: 4200,
      visa_fee_usd: 90,
      health_insurance_yearly_usd: 180,
      medical_test_fee_usd: 95, // HIV-negative certificate + general medical
      proof_of_funds_usd: 4500,
      living_cost_yearly_usd: 4800,
      min_gpa_percent: 60,
      min_ielts: 5.5,
      visa_tips: 'Apply via Education-in-Russia.com or Open Doors Olympiad for 100% free tuition + monthly stipend. Make sure your HIV-negative blood test is dated within 90 days of visa filing.',
      common_rejection_reasons: 'Expired HIV test certificate (>3 months old), passport validity less than 18 months from entry date, missing official Ministry invitation letter.',
      required_documents_json: JSON.stringify([
        'Valid Passport (minimum 18 months validity required)',
        'Official Visa Invitation Letter from Russian Ministry / University',
        'Academic Transcripts & School/Bachelor Certificates (Legalized/Apostilled)',
        'HIV-Negative Medical Certificate (issued within 90 days)',
        'General Medical Fitness Certificate',
        'Valid Russian Voluntary Medical Insurance Policy',
        'Language Certificate (for English track or 1-year Russian Prep Faculty)'
      ]),
      application_steps_json: JSON.stringify([
        'Apply via Education-in-Russia quota / Open Doors Olympiad or directly to university',
        'Pass online entrance test / interview (Math, CS, Physics, or Biology)',
        'Receive Admission & Official Visa Invitation (Telex/Electronic Invitation)',
        'Complete HIV-negative & general medical fitness certificates',
        'Submit documents + Invitation to Russian Consulate for Student Visa',
        'Arrive & extend visa locally through University International Office'
      ])
    },
    {
      slug: 'france',
      name: 'France',
      region: 'Europe',
      flag_emoji: '🇫🇷',
      accent_color: '#06B6D4',
      quality_rating: 4.7,
      avg_visa_success_rate: 87,
      work_rights: '964 hours per year (~20 hrs/week) + paid internships (Stage) guaranteed in many degrees',
      post_study_work_visa: '1–2 year APS / Job Search & Business Creation Residence Permit',
      currency: 'EUR (€)',
      overview: 'Combines Grand Écoles & public research prestige in AI, luxury management, and engineering with subsidized student housing (CAF) and public healthcare.',
      why_study_here: 'Public university fees capped low (~€2,770–€3,770/yr or often exempted), CAF housing subsidy covers 30–40% of rent, and Eiffel Scholarship.',
      offer_letter_fee_usd: 85, // Campus France fee
      tuition_avg_yearly_usd: 4100,
      visa_fee_usd: 110, // €99 VLS-TS + Campus France
      health_insurance_yearly_usd: 0, // Free French Social Security (Ameli) for students!
      medical_test_fee_usd: 65, // OFII validation after arrival
      proof_of_funds_usd: 8100, // €615/month x 12
      living_cost_yearly_usd: 11500,
      min_gpa_percent: 68,
      min_ielts: 6.5,
      visa_tips: 'Complete the Campus France "Études en France" interview carefully before VFS visa submission. Highlight why France\'s specific industry (AI, Aerospace, Luxury, Finance) matches your background.',
      common_rejection_reasons: 'Skipping Campus France procedure, unclear academic coherence in Campus France interview, insufficient €615/month proof of funds.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Campus France "Accord Préalable" / Admission Letter',
        'Academic Transcripts & Diplomas',
        'IELTS/TOEFL (English Track) or DELF B2/DALF C1 (French Track)',
        'Proof of Financial Means (€615/month = ~€7,380/yr)',
        'Accommodation Proof for first 3 months (CROUS / Lease / Hotel)',
        'Long-Stay Student Visa (VLS-TS) Application'
      ]),
      application_steps_json: JSON.stringify([
        'Register on Campus France Études en France portal (if applicable)',
        'Apply to universities/Grandes Écoles (Nov–March for Sept intake)',
        'Attend Campus France academic interview',
        'Receive Acceptance Letter & book VFS France VLS-TS visa slot',
        'Validate VLS-TS online within 3 months of arrival & apply for CAF rent aid'
      ])
    },
    {
      slug: 'netherlands',
      name: 'Netherlands',
      region: 'Europe',
      flag_emoji: '🇳🇱',
      accent_color: '#F97316',
      quality_rating: 4.8,
      avg_visa_success_rate: 93,
      work_rights: '16 hrs/week year-round or full-time June–August (employer requests free work permit)',
      post_study_work_visa: '1-year Orientation Year (Zoekjaar) Permit for graduates',
      currency: 'EUR (€)',
      overview: 'Offers the largest number of English-taught degrees in continental Europe, world-leading sustainability & engineering hubs, and university-sponsored MVV visas.',
      why_study_here: 'Universities handle your IND visa directly (93%+ approval), 95% of locals speak English, and thriving tech hubs in Amsterdam & Eindhoven.',
      offer_letter_fee_usd: 105, // €100 Studielink application
      tuition_avg_yearly_usd: 15500,
      visa_fee_usd: 245, // €228 IND MVV fee
      health_insurance_yearly_usd: 700,
      medical_test_fee_usd: 60, // TB test upon arrival if required
      proof_of_funds_usd: 13800, // IND €1,225/mo x 12
      living_cost_yearly_usd: 14500,
      min_gpa_percent: 73,
      min_ielts: 6.5,
      visa_tips: 'Apply by January–March because housing in Amsterdam/Delft fills up fast! Your university sponsors your IND visa directly once you transfer living deposit or show funds.',
      common_rejection_reasons: 'Missing Studielink deadlines (Jan 15 for Numerus Fixus), failing to transfer IND living proof deposit on time, uncertified math/physics prerequisites.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Studielink Registration & University Admission Letter',
        'Certified Transcripts + Nuffic/Diploma Verification',
        'IELTS (6.5+) / TOEFL (90+) / PTE',
        'CV, Motivation Letter & 2 References',
        'IND Living Cost Deposit (~€14,700 transferred or held as required by uni)',
        'Antecedents Certificate & TB Test Form'
      ]),
      application_steps_json: JSON.stringify([
        'Check Numerus Fixus deadline (Jan 15) or standard deadline (Apr/May) on Studielink',
        'Submit documents directly on university portal (Osiris/MyTUDelft)',
        'Accept offer and start housing search immediately (April–May)',
        'Transfer tuition + IND living deposit to university to trigger MVV visa',
        'Collect MVV sticker from Dutch Embassy and register at municipality'
      ])
    },
    {
      slug: 'switzerland',
      name: 'Switzerland',
      region: 'Europe',
      flag_emoji: '🇨🇭',
      accent_color: '#E11D48',
      quality_rating: 4.9,
      avg_visa_success_rate: 90,
      work_rights: '15 hrs/week after first 6 months of study (full-time during breaks)',
      post_study_work_visa: '6-month L Permit to search for high-skilled employment in Switzerland',
      currency: 'CHF',
      overview: 'Home to ETH Zurich and EPFL—offering world Top-10 STEM education at shockingly low public tuition (~CHF 1,460/year!) alongside top European research salaries.',
      why_study_here: 'World-top-10 public universities cost ~$1,700/year in tuition! Unmatched CERN, robotics, biotech, and AI research ecosystem.',
      offer_letter_fee_usd: 165, // CHF 150
      tuition_avg_yearly_usd: 1700, // ETH/EPFL ~CHF 1,460/year!
      visa_fee_usd: 100,
      health_insurance_yearly_usd: 1100, // Student Swiss insurance exemption or Swisscare
      medical_test_fee_usd: 50,
      proof_of_funds_usd: 23800, // CHF 21,000/year
      living_cost_yearly_usd: 22500,
      min_gpa_percent: 82,
      min_ielts: 7.0,
      visa_tips: 'Cantonal visa approval takes 8–12 weeks, so submit right after admission! Make sure your CHF 21,000 bank statement is in your own name at a recognized bank.',
      common_rejection_reasons: 'Late cantonal visa submission (takes 3 months), bank balance below CHF 21,000, insufficient GRE/quantitative background for ETH/EPFL.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'University Admission Letter (ETH Zurich / EPFL / UZH)',
        'Transcripts, Syllabus & GRE (recommended for ETH Master\'s)',
        'IELTS 7.0+ / TOEFL 100+ (or Goethe C1 for German tracks)',
        'Bank Statement showing CHF 21,000+ in applicant\'s own account',
        'Motivation Letter & Future Career Commitment after Graduation'
      ]),
      application_steps_json: JSON.stringify([
        'Prepare high GPA + GRE + strong research CV before Nov–Dec deadline',
        'Submit online application (CHF 150) for Fall intake',
        'Receive admission in March–April and immediately file Cantonal D-Visa',
        'Wait 8–12 weeks for Cantonal Migration Office approval',
        'Apply for Swisscare student health insurance exemption upon arrival'
      ])
    },
    {
      slug: 'ireland',
      name: 'Ireland',
      region: 'Europe',
      flag_emoji: '🇮🇪',
      accent_color: '#22C55E',
      quality_rating: 4.7,
      avg_visa_success_rate: 91,
      work_rights: '20 hrs/week during term; 40 hrs/week during summer & winter holidays',
      post_study_work_visa: '2-year Stay Back Visa (Stamp 1G) for Master\'s/PhD graduates',
      currency: 'EUR (€)',
      overview: 'Europe\'s English-speaking tech & pharma capital—housing European HQs for Google, Meta, Apple, Microsoft, and Pfizer.',
      why_study_here: 'Only English-speaking EU country, 1-year Master\'s, 2-year Stamp 1G post-study visa, and massive tech/pharma hiring.',
      offer_letter_fee_usd: 60,
      tuition_avg_yearly_usd: 19500,
      visa_fee_usd: 70, // €60 single entry
      health_insurance_yearly_usd: 650,
      medical_test_fee_usd: 50,
      proof_of_funds_usd: 11000, // €10,000 living + full tuition paid/evidenced
      living_cost_yearly_usd: 13500,
      min_gpa_percent: 68,
      min_ielts: 6.5,
      visa_tips: 'Pay at least €6,000+ (or full tuition if under €6k) before visa filing, plus €10,000 in accessible savings/education loan with a 6-month bank history.',
      common_rejection_reasons: 'Unexplained lump sums in 6-month bank statement, missing sponsor relationship proof, insufficient private medical insurance.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Official University Offer Letter & Tuition Payment Receipt',
        'Academic Transcripts & Degree Certificates',
        'IELTS (6.5+) / PTE (63+) / TOEFL (90+) / Duolingo',
        'Private Medical Insurance Certificate',
        '6-Month Bank Statement showing €10,000+ accessible funds',
        'Statement of Purpose explaining Irish career alignment'
      ]),
      application_steps_json: JSON.stringify([
        'Apply early (Oct–Feb) as Irish Master\'s seats fill on rolling basis',
        'Apply for Government of Ireland (GOI-IES) Scholarship if GPA is high',
        'Accept offer, pay deposit, and arrange €10,000 financial proof',
        'Submit AVATS online visa form & VFS documents 8–10 weeks before travel'
      ])
    },
    {
      slug: 'italy',
      name: 'Italy',
      region: 'Europe',
      flag_emoji: '🇮🇹',
      accent_color: '#14B8A6',
      quality_rating: 4.6,
      avg_visa_success_rate: 84,
      work_rights: '20 hrs/week (up to 1,040 hours/year)',
      post_study_work_visa: '1-year Permesso di Soggiorno per Attesa Occupazione (Job Seeker)',
      currency: 'EUR (€)',
      overview: 'Features the world\'s oldest universities alongside top engineering, fashion, and architecture schools—with regional DSU need-based scholarships offering free tuition, meals, dorms, and stipends!',
      why_study_here: 'Need-based DSU Regional Scholarships cover 100% tuition + free dorm + €6,000–€7,500 cash stipend based on family income!',
      offer_letter_fee_usd: 45,
      tuition_avg_yearly_usd: 2800, // Income-based ISEE €156 to €3,900
      visa_fee_usd: 55, // €50 National D Visa
      health_insurance_yearly_usd: 220, // INA Assitalia / SSN ~€150-700
      medical_test_fee_usd: 50,
      proof_of_funds_usd: 7200, // ~€6,500/year
      living_cost_yearly_usd: 10500,
      min_gpa_percent: 65,
      min_ielts: 6.0,
      visa_tips: 'Apply for Universitaly pre-enrollment right after admission AND apply for regional DSU Scholarship (ERSU/EDISU/DSU Toscana) using legalized family income certificates!',
      common_rejection_reasons: 'Missing Universitaly summary, un-apostilled academic/income docs (DOV/CIMEA), insufficient €6,500 bank proof.',
      required_documents_json: JSON.stringify([
        'Valid Passport',
        'Universitaly Pre-Enrollment Summary & University Offer Letter',
        'Declaration of Value (DOV) or CIMEA Statement of Comparability',
        'Apostilled Transcripts & Degree Certificates',
        'IELTS 6.0+ or Medium of Instruction (where accepted)',
        'Proof of Financial Means (~€6,500/year) or DSU/MAECI Scholarship Letter',
        'Accommodation Proof & Return/One-Way Flight + Health Insurance'
      ]),
      application_steps_json: JSON.stringify([
        'Apply directly to Politecnico di Milano / Bologna / Sapienza (Nov–Apr)',
        'Submit pre-enrollment on Universitaly portal and choose Embassy',
        'Apply for DSU Regional Scholarship + ISEE Parificato with family income docs',
        'Obtain CIMEA or DOV legalization and file Italy D-Visa at VFS'
      ])
    }
  ];

  for (const c of countriesData) {
    insertCountry.run(c);
  }

  const countryMap = {};
  for (const row of db.prepare('SELECT id, slug, name FROM countries').all()) {
    countryMap[row.slug] = row.id;
  }

  // Cities
  const insertCity = db.prepare(`
    INSERT INTO cities (country_id, name, monthly_rent_usd, monthly_living_usd, safety_score, part_time_jobs, student_vibe, highlights)
    VALUES (@country_id, @name, @monthly_rent_usd, @monthly_living_usd, @safety_score, @part_time_jobs, @student_vibe, @highlights)
  `);

  const citiesData = [
    { slug: 'usa', name: 'Boston / Cambridge', monthly_rent_usd: 1450, monthly_living_usd: 750, safety_score: 88, part_time_jobs: 'High (Campus research, biotech labs, tutoring)', student_vibe: 'Academic powerhouse with 250,000+ students', highlights: 'MIT & Harvard ecosystem, Kendall Square biotech startups, walkable transit' },
    { slug: 'usa', name: 'Austin, TX', monthly_rent_usd: 980, monthly_living_usd: 620, safety_score: 85, part_time_jobs: 'High (Tech internships, campus IT, retail)', student_vibe: 'Fast-growing tech hub ("Silicon Hills") & music culture', highlights: 'Lower living costs than CA/NY, no state income tax, Tesla/Apple/Dell hubs' },
    { slug: 'usa', name: 'San Francisco Bay / Berkeley', monthly_rent_usd: 1550, monthly_living_usd: 800, safety_score: 80, part_time_jobs: 'Very High (AI startups, research labs)', student_vibe: 'Global innovation & AI venture capital epicenter', highlights: 'Direct access to Stanford & Berkeley research and Silicon Valley internships' },
    { slug: 'uk', name: 'London', monthly_rent_usd: 1280, monthly_living_usd: 680, safety_score: 84, part_time_jobs: 'Very High (Finance, retail, campus ambassadors)', student_vibe: 'Cosmopolitan global capital with 40+ universities', highlights: 'World-class museums, Canary Wharf & tech jobs, global transit' },
    { slug: 'uk', name: 'Manchester', monthly_rent_usd: 760, monthly_living_usd: 510, safety_score: 83, part_time_jobs: 'High (MediaCity, tech, hospitality)', student_vibe: 'Affordable, lively student city with huge international community', highlights: '35–40% cheaper rent than London, booming AI & graphene research' },
    { slug: 'uk', name: 'Oxford', monthly_rent_usd: 980, monthly_living_usd: 560, safety_score: 91, part_time_jobs: 'Moderate–High (College tutoring, labs, libraries)', student_vibe: 'Historic collegiate town 1 hour from London', highlights: 'World-leading libraries, cycling culture, tight-knit college network' },
    { slug: 'germany', name: 'Munich', monthly_rent_usd: 820, monthly_living_usd: 460, safety_score: 94, part_time_jobs: 'Very High (Werkstudent at BMW, Siemens, Allianz, Apple)', student_vibe: 'Clean, ultra-safe Bavarian tech & alpine capital', highlights: 'Highest Werkstudent pay in Germany (€15–€20/hr), top engineering startups' },
    { slug: 'germany', name: 'Aachen', monthly_rent_usd: 450, monthly_living_usd: 390, safety_score: 92, part_time_jobs: 'High (RWTH HiWi research jobs, automotive R&D)', student_vibe: 'Pure student engineering town bordering Belgium & Netherlands', highlights: 'Very low rent (€380–€480), top mechanical & CS research labs' },
    { slug: 'canada', name: 'Toronto', monthly_rent_usd: 1120, monthly_living_usd: 560, safety_score: 86, part_time_jobs: 'Very High (AI Vector Institute, banking, retail)', student_vibe: 'Ultra-diverse financial & tech metropolis', highlights: 'Largest job market in Canada, huge diaspora & co-op placements' },
    { slug: 'canada', name: 'Waterloo', monthly_rent_usd: 680, monthly_living_usd: 440, safety_score: 92, part_time_jobs: 'High (Co-op tech startups, campus jobs)', student_vibe: 'North America\'s #1 Co-op engineering & CS town', highlights: '40% cheaper than Toronto with direct Silicon Valley & Shopify pipelines' },
    { slug: 'canada', name: 'Vancouver', monthly_rent_usd: 1180, monthly_living_usd: 580, safety_score: 87, part_time_jobs: 'High (Film, cleantech, Amazon/Microsoft hub)', student_vibe: 'Oceanfront mountain city with mild winters', highlights: 'Stunning UBC campus, mildest climate in Canada, Pacific tech gateway' },
    { slug: 'australia', name: 'Melbourne', monthly_rent_usd: 940, monthly_living_usd: 590, safety_score: 89, part_time_jobs: 'Very High (AUD $24–$30/hr hospitality, tutoring, IT)', student_vibe: 'Australia\'s cultural, coffee & research capital', highlights: 'Consistently ranked top 5 best student cities globally' },
    { slug: 'australia', name: 'Sydney', monthly_rent_usd: 1120, monthly_living_usd: 620, safety_score: 88, part_time_jobs: 'Very High (FinTech, Atlassian/Canva, retail)', student_vibe: 'Iconic harbour city with booming corporate headquarters', highlights: 'Highest graduate starting salaries in Australia' },
    { slug: 'japan', name: 'Tokyo', monthly_rent_usd: 560, monthly_living_usd: 480, safety_score: 97, part_time_jobs: 'High (English tutoring, tech internships, konbini)', student_vibe: 'Futuristic, ultra-safe, surprisingly affordable dorms', highlights: 'World\'s safest megacity, efficient rail, subsidized student cafeterias' },
    { slug: 'japan', name: 'Kyoto / Osaka', monthly_rent_usd: 410, monthly_living_usd: 400, safety_score: 97, part_time_jobs: 'Moderate–High (Tourism, robotics labs, tutoring)', student_vibe: 'Cultural heart of Japan with Nobel-winning research hubs', highlights: '30% cheaper than Tokyo, Kyoto University & Osaka University campuses' },
    { slug: 'russia', name: 'Moscow', monthly_rent_usd: 220, monthly_living_usd: 260, safety_score: 84, part_time_jobs: 'Moderate (Tutoring, IT freelance, university labs)', student_vibe: 'Grand historic capital with $40/mo student dormitories', highlights: 'World-class metro, cheap student dining, top math & AI faculties' },
    { slug: 'russia', name: 'Saint Petersburg', monthly_rent_usd: 180, monthly_living_usd: 230, safety_score: 86, part_time_jobs: 'Moderate (Software dev, ITMO incubators)', student_vibe: 'European-style cultural & competitive programming hub', highlights: 'Home to ITMO University (7x ICPC World Champions), ultra-low living cost' },
    { slug: 'france', name: 'Paris', monthly_rent_usd: 860, monthly_living_usd: 520, safety_score: 82, part_time_jobs: 'High (AI labs, luxury, hospitality)', student_vibe: 'Iconic intellectual capital with CAF rent subsidy', highlights: 'CAF covers €200–€300/mo of rent; €27/mo Navigo student transit options' },
    { slug: 'netherlands', name: 'Delft', monthly_rent_usd: 690, monthly_living_usd: 470, safety_score: 95, part_time_jobs: 'High (Engineering TAships, Rotterdam/Hague tech)', student_vibe: 'Picturesque cycling canal town full of engineers', highlights: 'TU Delft campus hub, 15 mins to Rotterdam & The Hague' },
    { slug: 'switzerland', name: 'Zurich', monthly_rent_usd: 1050, monthly_living_usd: 780, safety_score: 98, part_time_jobs: 'High after 6 months (Google Zurich, ETH RAships CHF 28/hr)', student_vibe: 'Alpine innovation & global banking capital', highlights: 'High part-time pay offsets living cost; Google/Disney Research nearby' },
    { slug: 'ireland', name: 'Dublin', monthly_rent_usd: 1040, monthly_living_usd: 540, safety_score: 86, part_time_jobs: 'Very High (Tech support, retail, Google/Meta EMEA)', student_vibe: 'Friendly English-speaking EU Silicon Docks city', highlights: 'Walking distance to European tech headquarters' },
    { slug: 'italy', name: 'Milan', monthly_rent_usd: 710, monthly_living_usd: 450, safety_score: 83, part_time_jobs: 'Moderate–High (Design studios, campus jobs)', student_vibe: 'Italy\'s vibrant design, engineering & business capital', highlights: 'DSU subsidized dorms/canteens drop living costs drastically' }
  ];

  for (const city of citiesData) {
    const { slug: _s, ...cityFields } = city;
    insertCity.run({ ...cityFields, country_id: countryMap[city.slug] });
  }

  const cityMap = {};
  for (const row of db.prepare('SELECT id, name FROM cities').all()) {
    cityMap[row.name] = row.id;
  }

  // Universities
  const insertUni = db.prepare(`
    INSERT INTO universities (
      country_id, city_id, name, ranking_world, acceptance_rate, grad_success_rate, is_public,
      tuition_min_usd, tuition_max_usd, offer_letter_fee_usd, min_gpa_percent, min_ielts,
      min_pte, min_toefl, min_german, min_japanese, intakes,
      required_documents_json, application_steps_json, description, sop_research_notes, website_url
    ) VALUES (
      @country_id, @city_id, @name, @ranking_world, @acceptance_rate, @grad_success_rate, @is_public,
      @tuition_min_usd, @tuition_max_usd, @offer_letter_fee_usd, @min_gpa_percent, @min_ielts,
      @min_pte, @min_toefl, @min_german, @min_japanese, @intakes,
      @required_documents_json, @application_steps_json, @description, @sop_research_notes, @website_url
    )
  `);

  const unisData = [
    {
      countrySlug: 'usa', cityName: 'Boston / Cambridge',
      name: 'Massachusetts Institute of Technology (MIT)', ranking_world: 1, acceptance_rate: 4, grad_success_rate: 97, is_public: 0,
      tuition_min_usd: 59750, tuition_max_usd: 64000, offer_letter_fee_usd: 75, min_gpa_percent: 90, min_ielts: 7.0, min_pte: 70, min_toefl: 100,
      intakes: 'Fall (September)',
      required_documents_json: JSON.stringify(['Passport', 'Official Transcripts', 'IELTS/TOEFL', 'GRE (department specific)', '3 Recommendation Letters', 'Statement of Objectives', 'Portfolio/Research Papers']),
      application_steps_json: JSON.stringify(['Identify target MIT CSAIL or Engineering lab', 'Submit GradApply/MIT portal before Dec 15', 'Interview with faculty (for PhD/SM)', 'Receive RA/TA Fellowship Offer']),
      description: 'World #1 university for engineering, AI, and physical sciences. Over 85% of PhD and many SM students receive full Research Assistantship funding.',
      sop_research_notes: 'Mention specific MIT labs (e.g., CSAIL, Media Lab, Lincoln Lab) and align your past research projects with a named Principal Investigator\'s recent 2024–2026 publications.',
      website_url: 'https://www.mit.edu'
    },
    {
      countrySlug: 'usa', cityName: 'San Francisco Bay / Berkeley',
      name: 'University of California, Berkeley', ranking_world: 12, acceptance_rate: 11, grad_success_rate: 94, is_public: 1,
      tuition_min_usd: 34000, tuition_max_usd: 48000, offer_letter_fee_usd: 155, min_gpa_percent: 84, min_ielts: 7.0, min_pte: 68, min_toefl: 90,
      intakes: 'Fall (August)',
      required_documents_json: JSON.stringify(['Passport', 'Academic Transcripts', 'IELTS/TOEFL', 'SOP & Personal History Statement', '3 Letters of Recommendation', 'CV']),
      application_steps_json: JSON.stringify(['Apply via UC Berkeley Graduate Division (Dec deadline)', 'Submit both Statement of Purpose and Personal History Statement', 'Upload unofficial transcripts for review', 'Complete I-20 financial verification upon offer']),
      description: 'Top public university globally, adjacent to Silicon Valley, famous for EECS, Data Science, and Haas Business School.',
      sop_research_notes: 'UC Berkeley requires TWO essays: an academic SOP (BAIR Lab, SkyComputing, RISELab) and a Personal History Statement showing resilience and community impact.',
      website_url: 'https://www.berkeley.edu'
    },
    {
      countrySlug: 'usa', cityName: 'Austin, TX',
      name: 'University of Texas at Austin', ranking_world: 66, acceptance_rate: 29, grad_success_rate: 92, is_public: 1,
      tuition_min_usd: 21000, tuition_max_usd: 39000, offer_letter_fee_usd: 90, min_gpa_percent: 76, min_ielts: 6.5, min_pte: 62, min_toefl: 79,
      intakes: 'Fall (August), Spring (January)',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'IELTS/TOEFL', 'SOP', 'Resume/CV', '3 LORs']),
      application_steps_json: JSON.stringify(['Submit ApplyTexas / MyStatus application', 'Pay $90 fee & upload transcripts', 'Apply for Cockrell / CNS TAships for in-state tuition waiver', 'Request I-20']),
      description: 'High-ROI public Ivy in Austin\'s booming tech corridor; securing a 20hr TA/RA often qualifies students for in-state tuition (~$10k/yr!).',
      sop_research_notes: 'Highlight Austin\'s semiconductor & AI industry synergy, UT\'s TACC supercomputing center, and applied engineering projects.',
      website_url: 'https://www.utexas.edu'
    },
    {
      countrySlug: 'uk', cityName: 'Oxford',
      name: 'University of Oxford', ranking_world: 3, acceptance_rate: 14, grad_success_rate: 96, is_public: 1,
      tuition_min_usd: 38000, tuition_max_usd: 54000, offer_letter_fee_usd: 95, min_gpa_percent: 85, min_ielts: 7.5, min_pte: 76, min_toefl: 110,
      intakes: 'October (Michaelmas Term)',
      required_documents_json: JSON.stringify(['Passport', 'Academic Transcripts', 'IELTS 7.5 / TOEFL 110', 'Statement of Purpose (500–1000 words)', 'Written Work / Research Sample', '3 Academic References']),
      application_steps_json: JSON.stringify(['Apply by Nov/Jan deadline to auto-enter Clarendon Scholarship pool', 'Submit academic writing sample & CV', 'Attend 20-min online faculty interview', 'Fulfill college placement & CAS requirements']),
      description: 'World-renowned collegiate university with tutorial-based learning and 1,000+ annual full Clarendon & Rhodes scholarships.',
      sop_research_notes: 'Oxford reads your SOP strictly for academic depth—avoid emotional clichés; focus 80% on research methodology, thesis questions, and relevant Oxford faculty.',
      website_url: 'https://www.ox.ac.uk'
    },
    {
      countrySlug: 'uk', cityName: 'London',
      name: 'Imperial College London', ranking_world: 2, acceptance_rate: 15, grad_success_rate: 95, is_public: 1,
      tuition_min_usd: 41000, tuition_max_usd: 52000, offer_letter_fee_usd: 100, min_gpa_percent: 82, min_ielts: 7.0, min_pte: 69, min_toefl: 100,
      intakes: 'October',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'IELTS/PTE/TOEFL', 'Personal Statement', '2 References', 'CV']),
      application_steps_json: JSON.stringify(['Apply early in Round 1 (Oct–Dec) via Imperial Gateway', 'Complete Kira Talent video assessment if invited', 'Pay deposit to secure seat & apply for Great/Imperial scholarships', 'Receive CAS']),
      description: 'UK\'s #1 STEM, AI, Quantitative Finance, and Bioengineering powerhouse right in South Kensington, London.',
      sop_research_notes: 'Emphasize quantitative rigor, math/coding coursework, and career ambitions in London\'s DeepTech or Quant Finance sector.',
      website_url: 'https://www.imperial.ac.uk'
    },
    {
      countrySlug: 'uk', cityName: 'Manchester',
      name: 'University of Manchester', ranking_world: 34, acceptance_rate: 38, grad_success_rate: 90, is_public: 1,
      tuition_min_usd: 29000, tuition_max_usd: 38000, offer_letter_fee_usd: 0, min_gpa_percent: 68, min_ielts: 6.5, min_pte: 63, min_toefl: 90,
      intakes: 'September',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'IELTS/PTE/TOEFL', 'SOP', '2 Reference Letters', 'CV']),
      application_steps_json: JSON.stringify(['Zero application fee for most MSc courses!', 'Submit online application with transcripts & SOP', 'Receive Global Futures / Bicentenary Merit Scholarship review', 'Pay £1,000–£2,000 deposit & get CAS']),
      description: 'Russell Group research giant (25 Nobel laureates) offering affordable Manchester living costs and zero offer-letter application fee on most MSc tracks.',
      sop_research_notes: 'Reference Manchester\'s Alan Turing Institute partnership, National Graphene Institute, and your readiness for intensive 1-year UK coursework.',
      website_url: 'https://www.manchester.ac.uk'
    },
    {
      countrySlug: 'germany', cityName: 'Munich',
      name: 'Technical University of Munich (TUM)', ranking_world: 28, acceptance_rate: 18, grad_success_rate: 94, is_public: 1,
      tuition_min_usd: 190, tuition_max_usd: 6500, offer_letter_fee_usd: 80, min_gpa_percent: 78, min_ielts: 6.5, min_pte: 65, min_toefl: 88, min_german: 'A1–B2 (depends on track; English tracks require 0 German at entry)',
      intakes: 'Winter (October), Summer (April)',
      required_documents_json: JSON.stringify(['Passport', 'Uni-Assist VPD', 'APS Certificate (if applicable)', 'Module Handbook / Curricular Analysis', 'IELTS/TOEFL or TestDaF', 'Essay / Motivation Letter', 'CV']),
      application_steps_json: JSON.stringify(['Request Uni-Assist VPD 6–8 weeks before TUM deadline', 'Complete TUMonline Curricular Analysis matching ECTS credits', 'Pass Aptitude Assessment Stage 1 or Interview', 'Pay €85 semester fee (tuition waiver available for international need/merit)']),
      description: 'Germany\'s #1 ranked university for CS, AI, Robotics, and Aerospace, partnered with BMW, Siemens, and Google Munich.',
      sop_research_notes: 'TUM evaluates technical fit strictly! Cite specific TUM Chairs (e.g., Computer Vision & AI Chair), module overlaps, and practical Werkstudent goals.',
      website_url: 'https://www.tum.de'
    },
    {
      countrySlug: 'germany', cityName: 'Aachen',
      name: 'RWTH Aachen University', ranking_world: 99, acceptance_rate: 25, grad_success_rate: 92, is_public: 1,
      tuition_min_usd: 640, tuition_max_usd: 640, offer_letter_fee_usd: 0, min_gpa_percent: 74, min_ielts: 6.0, min_pte: 60, min_toefl: 90, min_german: 'Not Required for English MSc (B1–C1 for German BSc)',
      intakes: 'Winter (October), Summer (April)',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts + Module Descriptions', 'APS Certificate (if applicable)', 'GRE (required for non-EU MSc Engineering/CS)', 'IELTS/TOEFL', 'CV']),
      application_steps_json: JSON.stringify(['Check mandatory GRE percentiles for your MSc track', 'Apply directly via RWTHonline (no Uni-Assist fee!)', 'Receive Admission Letter & pay €300/semester student contribution (€0 tuition!)', 'Open Sperrkonto & apply for D-Visa']),
      description: 'World-famous public engineering university charging €0 tuition fees (only ~€300 semester fee including regional public transit ticket!).',
      sop_research_notes: 'Focus on RWTH\'s Fraunhofer Institutes, Campus Melaten industrial clusters, and hands-on lab/simulation methodology.',
      website_url: 'https://www.rwth-aachen.de'
    },
    {
      countrySlug: 'germany', cityName: 'Munich',
      name: 'Ludwig Maximilian University of Munich (LMU)', ranking_world: 59, acceptance_rate: 22, grad_success_rate: 91, is_public: 1,
      tuition_min_usd: 180, tuition_max_usd: 180, offer_letter_fee_usd: 0, min_gpa_percent: 75, min_ielts: 6.5, min_pte: 62, min_toefl: 90, min_german: 'Not Required for English MSc (TestDaF 4x4 for German tracks)',
      intakes: 'Winter (October)',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts & Syllabus', 'APS Certificate', 'IELTS/TOEFL', 'Motivation Letter', 'CV']),
      application_steps_json: JSON.stringify(['Apply simultaneously to LMU International Office + Department', 'Complete department aptitude exam/interview', 'Receive Admission (€0 tuition, ~€85/semester fee!)', 'Complete enrollment & German D-Visa']),
      description: 'Elite German Excellence University with €0 tuition fees, top programs in Data Science, Economics, Neuroscience, and Physics.',
      sop_research_notes: 'Highlight theoretical foundations, statistical modeling experience, and LMU\'s Munich Center for Machine Learning.',
      website_url: 'https://www.lmu.de'
    },
    {
      countrySlug: 'canada', cityName: 'Toronto',
      name: 'University of Toronto', ranking_world: 25, acceptance_rate: 24, grad_success_rate: 93, is_public: 1,
      tuition_min_usd: 36000, tuition_max_usd: 49000, offer_letter_fee_usd: 95, min_gpa_percent: 80, min_ielts: 6.5, min_pte: 65, min_toefl: 93,
      intakes: 'Fall (September)',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'IELTS/TOEFL/PTE', 'Statement of Purpose', '3 References', 'CV']),
      application_steps_json: JSON.stringify(['Apply via OUAC (Undergrad) or SGS Portal (Grad) by Dec–Jan', 'Automatically considered for Lester B. Pearson / Vector AI Scholarship', 'Receive LOA + PAL', 'Apply for Canadian Study Permit']),
      description: 'Canada\'s #1 research university and birthplace of modern deep learning (Vector Institute), offering top co-op and research tracks.',
      sop_research_notes: 'Cite Vector Institute AI faculty, UofT\'s Applied Computing (MScAC) 8-month paid industry internship, and quantitative projects.',
      website_url: 'https://www.utoronto.ca'
    },
    {
      countrySlug: 'canada', cityName: 'Waterloo',
      name: 'University of Waterloo', ranking_world: 115, acceptance_rate: 31, grad_success_rate: 95, is_public: 1,
      tuition_min_usd: 26000, tuition_max_usd: 42000, offer_letter_fee_usd: 95, min_gpa_percent: 76, min_ielts: 6.5, min_pte: 63, min_toefl: 90,
      intakes: 'Fall (September), Winter (January)',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'AIF (Admission Information Form)', 'IELTS/PTE/TOEFL', 'SOP & 2–3 LORs']),
      application_steps_json: JSON.stringify(['Submit application + Admission Information Form (AIF) showcasing hackathons/projects', 'Choose Co-op stream where available', 'Receive Offer + PAL', 'Complete GIC & Study Permit']),
      description: 'Home to the world\'s largest paid Co-op education program—students earn CAD $45,000–$85,000 across work terms while studying.',
      sop_research_notes: 'Waterloo values builders! Emphasize open-source code, hackathons, engineering prototypes, and co-op readiness.',
      website_url: 'https://uwaterloo.ca'
    },
    {
      countrySlug: 'canada', cityName: 'Vancouver',
      name: 'University of British Columbia (UBC)', ranking_world: 38, acceptance_rate: 28, grad_success_rate: 92, is_public: 1,
      tuition_min_usd: 29000, tuition_max_usd: 40000, offer_letter_fee_usd: 115, min_gpa_percent: 78, min_ielts: 6.5, min_pte: 65, min_toefl: 90,
      intakes: 'Fall (September)',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'Personal Profile / SOP', 'IELTS/PTE/TOEFL', 'References']),
      application_steps_json: JSON.stringify(['Submit application before Dec 1 for International Major Entrance Scholarship', 'Upload transcripts & language scores', 'Receive Offer + PAL & file Study Permit']),
      description: 'Pacific coastal research giant offering Master of Data Science (10 months) and world-class forestry, clean energy, and CS programs.',
      sop_research_notes: 'Connect your goals to UBC\'s sustainability research, Master of Data Science capstone projects, and Vancouver\'s clean-tech hub.',
      website_url: 'https://www.ubc.ca'
    },
    {
      countrySlug: 'australia', cityName: 'Melbourne',
      name: 'University of Melbourne', ranking_world: 13, acceptance_rate: 32, grad_success_rate: 93, is_public: 1,
      tuition_min_usd: 29000, tuition_max_usd: 39000, offer_letter_fee_usd: 85, min_gpa_percent: 74, min_ielts: 6.5, min_pte: 64, min_toefl: 79,
      intakes: 'February (Sem 1), July (Sem 2)',
      required_documents_json: JSON.stringify(['Passport', 'Academic Transcripts & Syllabus', 'IELTS / PTE / TOEFL', 'Personal Statement (for select tracks)', 'CV']),
      application_steps_json: JSON.stringify(['Submit online application (auto-considered for Melbourne Graduate Scholarship 25–100%)', 'Clear Genuine Student (GS) check', 'Pay deposit + OSHC to receive CoE', 'Apply for Subclass 500 Visa']),
      description: 'Australia\'s #1 ranked university with automatic merit scholarship screening up to 50–100% tuition fee remission.',
      sop_research_notes: 'Highlight interdisciplinary breadth (Melbourne Model) and applied impact in APAC sustainability, health, or data.',
      website_url: 'https://www.unimelb.edu.au'
    },
    {
      countrySlug: 'australia', cityName: 'Sydney',
      name: 'UNSW Sydney', ranking_world: 19, acceptance_rate: 35, grad_success_rate: 94, is_public: 1,
      tuition_min_usd: 28000, tuition_max_usd: 37000, offer_letter_fee_usd: 80, min_gpa_percent: 72, min_ielts: 6.5, min_pte: 64, min_toefl: 90,
      intakes: 'February, June, September (Trimesters)',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'IELTS/PTE/TOEFL', 'CV', 'GS Statement']),
      application_steps_json: JSON.stringify(['Apply across 3 flexible intakes (Feb/Jun/Sep)', 'Apply for UNSW International Scientia Award', 'Obtain CoE & lodge Subclass 500 Visa']),
      description: 'Ranked #1 in Australia for graduate employability and startup founders, featuring a flexible 3-term academic calendar.',
      sop_research_notes: 'Cite UNSW\'s Founders Program, solar/renewable or cybersecurity labs, and fast-track trimester flexibility.',
      website_url: 'https://www.unsw.edu.au'
    },
    {
      countrySlug: 'japan', cityName: 'Tokyo',
      name: 'The University of Tokyo (UTokyo)', ranking_world: 32, acceptance_rate: 16, grad_success_rate: 96, is_public: 1,
      tuition_min_usd: 3600, tuition_max_usd: 4500, offer_letter_fee_usd: 65, min_gpa_percent: 78, min_ielts: 6.5, min_pte: 62, min_toefl: 90, min_japanese: 'Not Required for PEAK / IME / G30 English Tracks; JLPT N1 for Japanese Tracks',
      intakes: 'September / October (English), April',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'IELTS/TOEFL or JLPT', 'Research Proposal (for Grad)', '2 Recommendation Letters', 'Professor Consent Letter']),
      application_steps_json: JSON.stringify(['Email UTokyo professor with Research Plan & CV', 'Apply via T-cens / PEAK portal or MEXT University Track', 'Complete online interview', 'Receive Admission + COE for Visa']),
      description: 'Japan\'s #1 national university charging ~$3,600/year tuition for top English-taught STEM & public policy programs.',
      sop_research_notes: 'For UTokyo, your Research Plan is king: clearly state Research Question, Prior Literature, Methodology, and Expected Impact.',
      website_url: 'https://www.u-tokyo.ac.jp'
    },
    {
      countrySlug: 'japan', cityName: 'Kyoto / Osaka',
      name: 'Kyoto University', ranking_world: 50, acceptance_rate: 20, grad_success_rate: 94, is_public: 1,
      tuition_min_usd: 3600, tuition_max_usd: 3900, offer_letter_fee_usd: 65, min_gpa_percent: 75, min_ielts: 6.0, min_pte: 60, min_toefl: 80, min_japanese: 'Not Required for iUP / English Grad Tracks; JLPT N2/N1 for Japanese Tracks',
      intakes: 'October, April',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'AAO Pre-Screening Form', 'IELTS/TOEFL or JLPT', 'Research Plan', 'LORs']),
      application_steps_json: JSON.stringify(['Submit Admissions Assistance Office (AAO) pre-check first', 'Secure supervisor consent', 'Apply for MEXT or Kyoto iUP scholarship', 'Receive COE & Japan Visa']),
      description: 'Producer of more Asian Nobel Laureates in science than any other university; offers Kyoto iUP (no Japanese required at entry!).',
      sop_research_notes: 'Highlight independent curiosity ("freedom of academic culture") and cite Kyoto\'s AAO pre-matching lab interests.',
      website_url: 'https://www.kyoto-u.ac.jp'
    },
    {
      countrySlug: 'russia', cityName: 'Moscow',
      name: 'Lomonosov Moscow State University (MSU)', ranking_world: 94, acceptance_rate: 30, grad_success_rate: 91, is_public: 1,
      tuition_min_usd: 4200, tuition_max_usd: 5800, offer_letter_fee_usd: 0, min_gpa_percent: 65, min_ielts: 5.5, min_pte: 52, min_toefl: 70, min_japanese: 'N/A', min_german: 'N/A',
      intakes: 'September',
      required_documents_json: JSON.stringify(['Passport (18+ months validity)', 'Transcripts + Apostille', 'HIV-Negative Certificate', 'Medical Fitness Form', 'Entrance Exam / Interview']),
      application_steps_json: JSON.stringify(['Apply via Russian Government Quota / Open Doors or MSU Foreign Citizens Portal', 'Pass online Math/Subject interview', 'Receive Official Invitation & Dorm allocation ($35/mo)', 'Obtain Student Visa']),
      description: 'Russia\'s flagship university on Sparrow Hills with world-renowned faculties of Computational Math, Physics, and Medicine.',
      sop_research_notes: 'Focus on strong mathematical rigor, olympiad or coding achievements, and willingness to learn Russian culture.',
      website_url: 'https://www.msu.ru/en'
    },
    {
      countrySlug: 'russia', cityName: 'Saint Petersburg',
      name: 'ITMO University', ranking_world: 380, acceptance_rate: 38, grad_success_rate: 94, is_public: 1,
      tuition_min_usd: 3400, tuition_max_usd: 4600, offer_letter_fee_usd: 0, min_gpa_percent: 62, min_ielts: 5.5, min_pte: 50, min_toefl: 70, min_japanese: 'N/A', min_german: 'N/A',
      intakes: 'September',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'Portfolio / Coding Projects', 'HIV-Negative Test', 'Motivation Letter']),
      application_steps_json: JSON.stringify(['Enter Open Doors Olympiad or ITMO Mega-Olympiad for 100% Tuition Waiver', 'Or submit direct portfolio/interview via study.itmo.ru', 'Receive Invitation & apply for Visa']),
      description: '7-time ICPC World Programming Champion university in Saint Petersburg—a magnet for competitive programmers, AI, and Photonics.',
      sop_research_notes: 'Highlight competitive programming, GitHub projects, robotics/AI prototypes, and ITMO\'s startup accelerator.',
      website_url: 'https://en.itmo.ru'
    },
    {
      countrySlug: 'france', cityName: 'Paris',
      name: 'Sorbonne University', ranking_world: 63, acceptance_rate: 27, grad_success_rate: 91, is_public: 1,
      tuition_min_usd: 3000, tuition_max_usd: 4100, offer_letter_fee_usd: 85, min_gpa_percent: 72, min_ielts: 6.5, min_pte: 60, min_toefl: 85,
      intakes: 'September',
      required_documents_json: JSON.stringify(['Passport', 'Campus France File', 'Transcripts', 'Motivation Letter', 'IELTS or DELF B2', '2 LORs']),
      application_steps_json: JSON.stringify(['Apply via Campus France & MonMaster / eCandidat', 'Submit Eiffel Excellence Scholarship nomination if eligible', 'Attend Campus France interview & get VLS-TS Visa']),
      description: 'Historic Parisian public research university renowned for Applied Mathematics, AI, Quantum Computing, and Humanities.',
      sop_research_notes: 'Emphasize French mathematical rigor, interdisciplinary research, and readiness for Paris\'s academic community.',
      website_url: 'https://www.sorbonne-universite.fr/en'
    },
    {
      countrySlug: 'netherlands', cityName: 'Delft',
      name: 'Delft University of Technology (TU Delft)', ranking_world: 49, acceptance_rate: 29, grad_success_rate: 95, is_public: 1,
      tuition_min_usd: 19500, tuition_max_usd: 22500, offer_letter_fee_usd: 105, min_gpa_percent: 76, min_ielts: 6.5, min_pte: 62, min_toefl: 90,
      intakes: 'September',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'GRE (for Aerospace)', 'IELTS 6.5+ / TOEFL 90+', 'Motivation Essay (1000 words)', '2 Reference Letters']),
      application_steps_json: JSON.stringify(['Apply by Dec 1 to qualify for Justus & Louise van Effen 100% Scholarship!', 'Upload CV, 1000-word motivation & transcripts', 'Pay tuition + IND living deposit so TU Delft obtains your MVV Visa']),
      description: 'Continental Europe\'s top engineering & architecture university—100% English-taught Master\'s programs with huge industry links.',
      sop_research_notes: 'TU Delft asks specific prompt questions in its Motivation Letter—address sustainability, systems engineering, and teamwork directly.',
      website_url: 'https://www.tudelft.nl/en'
    },
    {
      countrySlug: 'switzerland', cityName: 'Zurich',
      name: 'ETH Zurich', ranking_world: 7, acceptance_rate: 17, grad_success_rate: 97, is_public: 1,
      tuition_min_usd: 1680, tuition_max_usd: 1680, offer_letter_fee_usd: 165, min_gpa_percent: 85, min_ielts: 7.0, min_pte: 70, min_toefl: 100,
      intakes: 'September',
      required_documents_json: JSON.stringify(['Passport', 'Official Transcripts & Course Syllabus', 'GRE General', 'IELTS 7.0 / TOEFL 100', 'Motivation Letter', '2 Academic LORs']),
      application_steps_json: JSON.stringify(['Apply in Window 1 (Nov 1 – Dec 15) for ESOP Excellence Scholarship!', 'Ensure strict prerequisite credits match ETH BSc', 'Receive offer in March & immediately apply for Zurich Cantonal Visa']),
      description: 'Albert Einstein\'s alma mater and Europe\'s #1 university—charging only CHF 730/semester (~$1,680/yr!) for world-top-10 education.',
      sop_research_notes: 'Focus on mathematical foundations, published/independent research, and specific ETH labs (Autonomous Systems, Vision, Quantum).',
      website_url: 'https://ethz.ch/en.html'
    },
    {
      countrySlug: 'ireland', cityName: 'Dublin',
      name: 'Trinity College Dublin', ranking_world: 87, acceptance_rate: 34, grad_success_rate: 94, is_public: 1,
      tuition_min_usd: 21000, tuition_max_usd: 29000, offer_letter_fee_usd: 60, min_gpa_percent: 70, min_ielts: 6.5, min_pte: 63, min_toefl: 88,
      intakes: 'September',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts', 'IELTS/PTE/TOEFL', '2 Academic References', 'SOP', 'CV']),
      application_steps_json: JSON.stringify(['Apply early via TCD MyPortal (rolling decisions)', 'Apply for Global Excellence & GOI-IES Scholarships', 'Pay tuition deposit & apply for Irish Study Visa']),
      description: 'Ireland\'s #1 university located in the heart of Dublin, minutes away from Google, Meta, and LinkedIn EMEA headquarters.',
      sop_research_notes: 'Link TCD\'s ADAPT AI Centre or Trinity Business School with Dublin\'s EMEA tech & pharma recruitment ecosystem.',
      website_url: 'https://www.tcd.ie'
    },
    {
      countrySlug: 'italy', cityName: 'Milan',
      name: 'Politecnico di Milano', ranking_world: 111, acceptance_rate: 33, grad_success_rate: 92, is_public: 1,
      tuition_min_usd: 1100, tuition_max_usd: 4200, offer_letter_fee_usd: 55, min_gpa_percent: 70, min_ielts: 6.0, min_pte: 59, min_toefl: 78,
      intakes: 'September, February',
      required_documents_json: JSON.stringify(['Passport', 'Transcripts & Course Descriptions', 'IELTS 6.0 / TOEFL 78', 'Portfolio (for Architecture/Design)', 'SOP & 1–2 LORs']),
      application_steps_json: JSON.stringify(['Apply in Early Bird Call (Sep–Nov) for Platinum/Gold Merit Scholarships!', 'Complete Universitaly pre-enrollment', 'Apply for DSU Scholarship (free dorm + €6,000+ stipend) & Italy Visa']),
      description: 'Italy\'s top Engineering, Architecture & Design university with English Master\'s programs and generous DSU & Merit Scholarships.',
      sop_research_notes: 'Connect your portfolio or engineering projects to Italian industrial design, sustainable architecture, or aerospace innovation.',
      website_url: 'https://www.polimi.it/en'
    }
  ];

  for (const u of unisData) {
    insertUni.run({
      country_id: countryMap[u.countrySlug],
      city_id: cityMap[u.cityName],
      name: u.name,
      ranking_world: u.ranking_world,
      acceptance_rate: u.acceptance_rate,
      grad_success_rate: u.grad_success_rate,
      is_public: u.is_public,
      tuition_min_usd: u.tuition_min_usd,
      tuition_max_usd: u.tuition_max_usd,
      offer_letter_fee_usd: u.offer_letter_fee_usd,
      min_gpa_percent: u.min_gpa_percent,
      min_ielts: u.min_ielts,
      min_pte: u.min_pte,
      min_toefl: u.min_toefl,
      min_german: u.min_german || 'Not Required (English Track)',
      min_japanese: u.min_japanese || 'Not Required (English Track)',
      intakes: u.intakes,
      required_documents_json: u.required_documents_json,
      application_steps_json: u.application_steps_json,
      description: u.description,
      sop_research_notes: u.sop_research_notes,
      website_url: u.website_url
    });
  }

  const uniMap = {};
  for (const row of db.prepare('SELECT id, name FROM universities').all()) {
    uniMap[row.name] = row.id;
  }

  // Courses
  const insertCourse = db.prepare(`
    INSERT INTO courses (university_id, name, category, degree_level, duration, tuition_yearly_usd, language_of_instruction, intake_months, career_outcomes)
    VALUES (@university_id, @name, @category, @degree_level, @duration, @tuition_yearly_usd, @language_of_instruction, @intake_months, @career_outcomes)
  `);

  const coursesData = [
    { uni: 'Massachusetts Institute of Technology (MIT)', name: 'MS in Electrical Engineering & Computer Science', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 61990, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'AI Research Scientist, Staff Software Engineer ($175k+ avg)' },
    { uni: 'Massachusetts Institute of Technology (MIT)', name: 'BSc in Computer Science & Engineering', category: 'Computer Science & AI', degree_level: 'Bachelor', duration: '4 Years', tuition_yearly_usd: 61990, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Software Systems Architect, Quant Developer' },
    { uni: 'University of California, Berkeley', name: 'Master of Engineering (MEng) in Data Science & Systems', category: 'Data Science', degree_level: 'Master', duration: '1 Year', tuition_yearly_usd: 47000, language_of_instruction: 'English', intake_months: 'August', career_outcomes: 'ML Engineer, Product Data Lead in Bay Area' },
    { uni: 'University of California, Berkeley', name: 'BSc in Electrical Engineering & Computer Sciences', category: 'Computer Science & AI', degree_level: 'Bachelor', duration: '4 Years', tuition_yearly_usd: 45600, language_of_instruction: 'English', intake_months: 'August', career_outcomes: 'Big Tech SWE, Startup Founder' },
    { uni: 'University of Texas at Austin', name: 'MS in Computer Science', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 22500, language_of_instruction: 'English', intake_months: 'August, January', career_outcomes: 'Cloud Engineer, AI Developer ($135k avg)' },
    { uni: 'University of Texas at Austin', name: 'MS in Business Analytics (McCombs)', category: 'Business & Finance', degree_level: 'Master', duration: '10 Months', tuition_yearly_usd: 38000, language_of_instruction: 'English', intake_months: 'July', career_outcomes: 'Analytics Consultant, Product Analyst' },
    { uni: 'University of Oxford', name: 'MSc in Advanced Computer Science', category: 'Computer Science & AI', degree_level: 'Master', duration: '1 Year', tuition_yearly_usd: 48500, language_of_instruction: 'English', intake_months: 'October', career_outcomes: 'DeepMind / AI Lab Researcher, PhD Track' },
    { uni: 'University of Oxford', name: 'BA / MEng in Engineering Science', category: 'Engineering', degree_level: 'Bachelor', duration: '4 Years', tuition_yearly_usd: 46000, language_of_instruction: 'English', intake_months: 'October', career_outcomes: 'Aerospace, Robotics & Sustainable Energy Lead' },
    { uni: 'Imperial College London', name: 'MSc in Artificial Intelligence', category: 'Computer Science & AI', degree_level: 'Master', duration: '1 Year', tuition_yearly_usd: 51000, language_of_instruction: 'English', intake_months: 'October', career_outcomes: 'ML Research Engineer, FinTech Quant' },
    { uni: 'Imperial College London', name: 'MSc in Finance & Accounting', category: 'Business & Finance', degree_level: 'Master', duration: '1 Year', tuition_yearly_usd: 48000, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Investment Banking Associate, Risk Analyst' },
    { uni: 'University of Manchester', name: 'MSc in Data Science (Computer Science)', category: 'Data Science', degree_level: 'Master', duration: '1 Year', tuition_yearly_usd: 34500, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Data Scientist, BI Architect in UK/EU' },
    { uni: 'University of Manchester', name: 'BEng in Mechanical Engineering', category: 'Engineering', degree_level: 'Bachelor', duration: '3 Years', tuition_yearly_usd: 32000, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Automotive, Energy & Manufacturing Engineer' },
    { uni: 'Technical University of Munich (TUM)', name: 'MSc in Informatics (Computer Science)', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 200, language_of_instruction: 'English', intake_months: 'October, April', career_outcomes: 'Software Architect, AI Engineer in Germany (€72k+ avg)' },
    { uni: 'Technical University of Munich (TUM)', name: 'MSc in Robotics, Cognition, Intelligence', category: 'Engineering', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 200, language_of_instruction: 'English', intake_months: 'October', career_outcomes: 'Autonomous Systems & Robotics Engineer' },
    { uni: 'RWTH Aachen University', name: 'MSc in Data Science', category: 'Data Science', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 640, language_of_instruction: 'English', intake_months: 'October, April', career_outcomes: 'Data Engineer, Industrial AI Lead' },
    { uni: 'RWTH Aachen University', name: 'MSc in Automotive Engineering', category: 'Engineering', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 640, language_of_instruction: 'English', intake_months: 'October', career_outcomes: 'EV Powertrain & Vehicle Dynamics Engineer (BMW/Bosch)' },
    { uni: 'Ludwig Maximilian University of Munich (LMU)', name: 'MSc in Data Science', category: 'Data Science', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 180, language_of_instruction: 'English', intake_months: 'October', career_outcomes: 'Statistical ML Scientist, Quant Analyst' },
    { uni: 'University of Toronto', name: 'MSc in Applied Computing (MScAC)', category: 'Computer Science & AI', degree_level: 'Master', duration: '16 Months', tuition_yearly_usd: 41000, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Applied AI Engineer (includes 8-mo paid R&D internship)' },
    { uni: 'University of Toronto', name: 'HBSc in Computer Science', category: 'Computer Science & AI', degree_level: 'Bachelor', duration: '4 Years', tuition_yearly_usd: 45000, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Full-Stack Engineer, Cloud Developer' },
    { uni: 'University of Waterloo', name: 'Bachelor of Computer Science (Co-op)', category: 'Computer Science & AI', degree_level: 'Bachelor', duration: '5 Years (with 2yr Co-op)', tuition_yearly_usd: 41000, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'SWE at FAANG / Shopify / Stripe (6 paid co-op terms)' },
    { uni: 'University of Waterloo', name: 'MEng in Electrical & Computer Engineering', category: 'Engineering', degree_level: 'Master', duration: '1.5 Years', tuition_yearly_usd: 29000, language_of_instruction: 'English', intake_months: 'September, January', career_outcomes: 'Embedded Systems & Hardware Verification Engineer' },
    { uni: 'University of British Columbia (UBC)', name: 'Master of Data Science (MDS)', category: 'Data Science', degree_level: 'Master', duration: '10 Months', tuition_yearly_usd: 38000, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Data Scientist, Analytics Engineer' },
    { uni: 'University of Melbourne', name: 'Master of Information Technology (AI / Cyber)', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 34500, language_of_instruction: 'English', intake_months: 'February, July', career_outcomes: 'Cybersecurity Lead, AI Solutions Architect' },
    { uni: 'University of Melbourne', name: 'Master of Management (Finance)', category: 'Business & Finance', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 35500, language_of_instruction: 'English', intake_months: 'February, July', career_outcomes: 'Corporate Finance & Strategy Consultant' },
    { uni: 'UNSW Sydney', name: 'Master of Engineering Science (Renewable Energy)', category: 'Engineering', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 33500, language_of_instruction: 'English', intake_months: 'February, June, September', career_outcomes: 'Solar & Grid Transition Engineer' },
    { uni: 'UNSW Sydney', name: 'BSc in Computer Science', category: 'Computer Science & AI', degree_level: 'Bachelor', duration: '3 Years', tuition_yearly_usd: 32500, language_of_instruction: 'English', intake_months: 'February, September', career_outcomes: 'Software Engineer in Sydney Tech Hub' },
    { uni: 'The University of Tokyo (UTokyo)', name: 'MEng / MSc in Information Science & Technology', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 3650, language_of_instruction: 'English', intake_months: 'October, April', career_outcomes: 'Robotics & AI Researcher at Sony, Rakuten, Preferred Networks' },
    { uni: 'The University of Tokyo (UTokyo)', name: 'PEAK BSc in Environmental Sciences', category: 'Engineering', degree_level: 'Bachelor', duration: '4 Years', tuition_yearly_usd: 3650, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Climate Policy & Sustainability Specialist' },
    { uni: 'Kyoto University', name: 'MEng in Civil & Earth Resources / Robotics (English Track)', category: 'Engineering', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 3650, language_of_instruction: 'English', intake_months: 'October', career_outcomes: 'Infrastructure, Robotics & Materials R&D' },
    { uni: 'Kyoto University', name: 'Kyoto iUP Undergraduate Engineering (Bilingual)', category: 'Engineering', degree_level: 'Bachelor', duration: '4.5 Years', tuition_yearly_usd: 3650, language_of_instruction: 'English -> Japanese', intake_months: 'October', career_outcomes: 'Global R&D Engineer in Japanese Industry' },
    { uni: 'Lomonosov Moscow State University (MSU)', name: 'BSc / Specialist in Applied Mathematics & Computer Science', category: 'Computer Science & AI', degree_level: 'Bachelor', duration: '4 Years', tuition_yearly_usd: 4600, language_of_instruction: 'English / Russian', intake_months: 'September', career_outcomes: 'Algorithms Engineer, Quantitative Researcher' },
    { uni: 'Lomonosov Moscow State University (MSU)', name: 'General Medicine (MD - English Medium)', category: 'Medicine & Biotech', degree_level: 'Bachelor', duration: '6 Years', tuition_yearly_usd: 5600, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Licensed Physician (WHO/WDOMS/NMC compliant)' },
    { uni: 'ITMO University', name: 'MSc in Machine Learning & Data Analysis', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 3900, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'ML Engineer, Computer Vision Specialist' },
    { uni: 'Sorbonne University', name: 'MSc in Artificial Intelligence & Data Analysis', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 3900, language_of_instruction: 'English / French', intake_months: 'September', career_outcomes: 'AI Researcher in Paris (Mistral/Meta FAIR/INRIA ecosystem)' },
    { uni: 'Delft University of Technology (TU Delft)', name: 'MSc in Aerospace Engineering', category: 'Engineering', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 21500, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Airbus, ESA & Satellite Propulsion Engineer' },
    { uni: 'Delft University of Technology (TU Delft)', name: 'MSc in Computer Science', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 21500, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Distributed Systems & Cybersecurity Lead' },
    { uni: 'ETH Zurich', name: 'MSc in Computer Science', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 1680, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Research Scientist at Google Zurich, Apple, DeepTech' },
    { uni: 'ETH Zurich', name: 'MSc in Robotics, Systems & Control', category: 'Engineering', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 1680, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Autonomous Drones & Surgical Robotics Lead' },
    { uni: 'Trinity College Dublin', name: 'MSc in Computer Science (Intelligent Systems)', category: 'Computer Science & AI', degree_level: 'Master', duration: '1 Year', tuition_yearly_usd: 27500, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'Software & NLP Engineer at Dublin Tech HQs' },
    { uni: 'Politecnico di Milano', name: 'MSc in Computer Science & Engineering', category: 'Computer Science & AI', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 4100, language_of_instruction: 'English', intake_months: 'September, February', career_outcomes: 'Cloud & Systems Engineer across EU' },
    { uni: 'Politecnico di Milano', name: 'MSc in Architectural Design & History', category: 'Design & Architecture', degree_level: 'Master', duration: '2 Years', tuition_yearly_usd: 4100, language_of_instruction: 'English', intake_months: 'September', career_outcomes: 'International Urban Architect & Studio Lead' }
  ];

  for (const c of coursesData) {
    insertCourse.run({
      university_id: uniMap[c.uni],
      name: c.name,
      category: c.category,
      degree_level: c.degree_level,
      duration: c.duration,
      tuition_yearly_usd: c.tuition_yearly_usd,
      language_of_instruction: c.language_of_instruction,
      intake_months: c.intake_months,
      career_outcomes: c.career_outcomes
    });
  }

  // Scholarships
  const insertScholarship = db.prepare(`
    INSERT INTO scholarships (
      country_id, university_id, name, provider, coverage_type, max_amount_usd, deadline,
      eligibility_summary, easiest_way_guide, required_papers_json, official_link
    ) VALUES (
      @country_id, @university_id, @name, @provider, @coverage_type, @max_amount_usd, @deadline,
      @eligibility_summary, @easiest_way_guide, @required_papers_json, @official_link
    )
  `);

  const scholarshipsData = [
    {
      countrySlug: 'germany', uniName: null,
      name: 'DAAD EPOS & Study Scholarships',
      provider: 'German Academic Exchange Service (DAAD)',
      coverage_type: 'Full Stipend (€992/mo) + Health Insurance + Travel + Tuition Waiver',
      max_amount_usd: 18500,
      deadline: 'August – November (yearly by track)',
      eligibility_summary: 'Bachelor\'s degree with above-average grades (75%+); 2 years relevant work experience for EPOS development tracks; IELTS 6.5 or German B2.',
      easiest_way_guide: '1) Apply directly to EPOS partner universities (not generic DAAD first)—the course coordinator forwards your file! 2) Show measurable social/sustainability impact in your Motivation Letter. 3) Keep work experience letters detailed with duties & hours.',
      required_papers_json: JSON.stringify(['DAAD Application Form', 'Europass CV (hand-signed)', 'Letter of Motivation (max 2 pages)', '2 Employer/Academic Reference Letters', 'Transcripts & Degree', 'IELTS/TOEFL/TestDaF']),
      official_link: 'https://www.daad.de/en/'
    },
    {
      countrySlug: 'japan', uniName: null,
      name: 'MEXT Scholarship (Embassy & University Track)',
      provider: 'Japanese Ministry of Education (MEXT)',
      coverage_type: '100% Tuition + ¥144,000/month Stipend + Round-Trip Airfare + Zero Visa Fee',
      max_amount_usd: 22000,
      deadline: 'April–May (Embassy Track) / Nov–Jan (University Track)',
      eligibility_summary: 'Strong GPA (typically 75%+ / 2.30+ on MEXT 3.0 scale), clear Japan-aligned Research Proposal, under age 35 for Research Students.',
      easiest_way_guide: 'The University Recommendation Track is often less crowded than the Embassy Track! Email 3–5 Japanese lab professors in August–October with a crisp 2-page Research Proposal; if one agrees to nominate you via their university\'s MEXT quota, your odds jump dramatically.',
      required_papers_json: JSON.stringify(['MEXT Application Form', 'Field of Study & Research Plan', 'Certified Transcripts', 'Recommendation Letter from Dean/Head', 'Medical Certificate on MEXT form', 'Language Certificate (English or Japanese)']),
      official_link: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext/'
    },
    {
      countrySlug: 'japan', uniName: 'Kyoto University',
      name: 'GKS / Global Korea & Kyoto iUP Asian Bridges Comparison Note -> Kyoto iUP Full Award',
      provider: 'Kyoto University International Undergraduate Program',
      coverage_type: 'Admission + 4.5 Years Full Tuition Exemption + ¥120,000/month Stipend',
      max_amount_usd: 19000,
      deadline: 'November – December',
      eligibility_summary: 'High school graduates (12 years schooling) with strong math/science grades and IELTS/TOEFL; zero Japanese required at entry.',
      easiest_way_guide: 'Prepare thoroughly for Kyoto\'s short essay & online math/science interview. Emphasize genuine curiosity to learn Japanese during the 6-month preparatory intensive.',
      required_papers_json: JSON.stringify(['High School Transcripts', 'Predicted/Final Grades', 'IELTS/TOEFL', '2 Essays', 'School Recommendation']),
      official_link: 'https://www.iup.kyoto-u.ac.jp'
    },
    {
      countrySlug: 'russia', uniName: null,
      name: 'Russian Government Quota & Open Doors Olympiad',
      provider: 'Ministry of Science and Higher Education of Russia',
      coverage_type: '100% Tuition Waiver (including 1-yr Russian Prep) + Dormitory Discount + Monthly Stipend',
      max_amount_usd: 8000,
      deadline: 'September – December (Open Doors) / Nov–Feb (Quota)',
      eligibility_summary: 'Open to international students for Bachelor\'s, Master\'s, and PhD with 65%+ grades. No IELTS required for Olympiad!',
      easiest_way_guide: 'Register for the "Open Doors: Russian Scholarship Project" online Olympiad (free!). Stage 1 is just a portfolio + basic online subject test; winning or becoming a prize-winner gives direct 100% free admission to ITMO, MSU, or HSE without embassy queues.',
      required_papers_json: JSON.stringify(['Passport', 'Transcripts', 'Olympiad Portfolio (certificates, articles, projects)', 'Medical & HIV Certificates (post-selection)']),
      official_link: 'https://od.globaluni.ru/en/'
    },
    {
      countrySlug: 'uk', uniName: null,
      name: 'Chevening & GREAT Scholarships',
      provider: 'UK Foreign, Commonwealth & Development Office / British Council',
      coverage_type: '100% Tuition + Monthly Living Stipend (£1,300–£1,600) + Flights + Visa Fee',
      max_amount_usd: 55000,
      deadline: 'August – November',
      eligibility_summary: 'Bachelor\'s degree + 2 years (2,800 hours) of work/internship/volunteering experience for Chevening; GREAT requires NO 2-year work rule!',
      easiest_way_guide: 'If you are a fresh graduate without 2 years of work experience, target GREAT Scholarships (£10,000 off tuition) + University Bicentenary Merit Awards (e.g., Manchester/Edinburgh)—they have way fewer essays and 5x higher selection rates than Chevening.',
      required_papers_json: JSON.stringify(['Unconditional Offer from UK University', '4 Leadership/Networking Essays (Chevening)', '2 References', 'Transcripts & Passport']),
      official_link: 'https://www.chevening.org'
    },
    {
      countrySlug: 'usa', uniName: null,
      name: 'Fulbright Foreign Student Program',
      provider: 'U.S. Department of State / Binational Commissions',
      coverage_type: 'Full Tuition + Living Stipend + Health Insurance + J-1 Visa + Flights',
      max_amount_usd: 65000,
      deadline: 'February – May (varies by home country)',
      eligibility_summary: 'Strong Bachelor\'s degree, leadership & community involvement, clear commitment to return/contribute after study.',
      easiest_way_guide: 'Apply via your country\'s USIEF / USEFP / Amideast commission 15 months ahead. You don\'t need to apply to US universities first—Fulbright places you at 4 universities for free after you pass the interview!',
      required_papers_json: JSON.stringify(['Fulbright Online Application', 'Study Objective & Personal Statement', '3 Letters of Recommendation', 'Transcripts', 'TOEFL/GRE (post-shortlist)']),
      official_link: 'https://foreign.fulbrightonline.org'
    },
    {
      countrySlug: 'australia', uniName: null,
      name: 'Australia Awards & Destination Australia',
      provider: 'Australian Government (DFAT) & Universities',
      coverage_type: 'Full Tuition + Return Airfare + Living Allowance + OSHC',
      max_amount_usd: 48000,
      deadline: 'February – April',
      eligibility_summary: 'Focus on priority development sectors (AI, Healthcare, Agriculture, Climate) + merit awards at Melbourne/UNSW.',
      easiest_way_guide: 'For quick merit discounts without long essays, apply to Group of Eight universities (Melbourne, UNSW, Monash, UQ)—most automatically award 20–50% tuition scholarships directly on your Offer Letter based on GPA alone!',
      required_papers_json: JSON.stringify(['Academic Transcripts', 'IELTS/PTE Scorecard', 'Development Impact Statement', 'CV & Employer Reference']),
      official_link: 'https://www.dfat.gov.au/people-to-people/australia-awards'
    },
    {
      countrySlug: 'canada', uniName: 'University of Toronto',
      name: 'Lester B. Pearson & Vanier / Graduate Fellowships',
      provider: 'University of Toronto / Government of Canada',
      coverage_type: 'Full 4-Year Tuition + Books + Incidental Fees + Full Residence',
      max_amount_usd: 52000,
      deadline: 'October – November (School Nomination)',
      eligibility_summary: 'Exceptional academic achievement, creativity, and school/community leadership.',
      easiest_way_guide: 'Ask your high school principal/counselor to register as a nominator in September—many schools don\'t know they can nominate one top student. For Master\'s, target department-funded Research Assistantships at Waterloo & UofT.',
      required_papers_json: JSON.stringify(['High School Counselor Nomination', 'OUAC Application to UofT', 'Scholarship Essay Portfolio', 'Transcripts']),
      official_link: 'https://future.utoronto.ca/pearson/'
    },
    {
      countrySlug: 'france', uniName: null,
      name: 'France Excellence Eiffel Scholarship',
      provider: 'French Ministry for Europe and Foreign Affairs',
      coverage_type: '€1,181/month Living Allowance + Return Flight + Health Coverage + Cultural Activities',
      max_amount_usd: 19000,
      deadline: 'November – January (via French University)',
      eligibility_summary: 'Under age 27 (Master\'s) or 32 (PhD), top 10% academic standing in Science/Engineering, Economics, or Law.',
      easiest_way_guide: 'You CANNOT apply directly to Campus France for Eiffel—email the Master\'s coordinator at Sorbonne, Saclay, or Polytechnique in October and ask them to submit your Eiffel nomination!',
      required_papers_json: JSON.stringify(['University Pre-Selection', 'CV & Academic Ranking Certificate', 'Professional Project Statement', 'Passport']),
      official_link: 'https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence'
    },
    {
      countrySlug: 'netherlands', uniName: 'Delft University of Technology (TU Delft)',
      name: 'Justus & Louise van Effen + NL Scholarship',
      provider: 'TU Delft / Dutch Ministry of Education',
      coverage_type: 'Full Tuition (€21,500) + Living Allowance (€14,000+)',
      max_amount_usd: 36000,
      deadline: 'December 1 (strictly early)',
      eligibility_summary: 'Cumulative GPA >= 80% from top institution + admission to any TU Delft MSc.',
      easiest_way_guide: 'Submit your TU Delft MSc application before December 1 (instead of the April regular deadline) and check the scholarship box—only early-bird applicants are even considered!',
      required_papers_json: JSON.stringify(['TU Delft Admission File', 'Scholarship Motivation Essay', '2 Reference Letters', 'IELTS/TOEFL']),
      official_link: 'https://www.tudelft.nl/en/education/practical-matters/scholarships'
    },
    {
      countrySlug: 'switzerland', uniName: 'ETH Zurich',
      name: 'ETH Excellence Scholarship & Opportunity Programme (ESOP)',
      provider: 'ETH Zurich Foundation',
      coverage_type: 'Full Living & Study Grant (CHF 12,000/semester) + 100% Tuition Waiver',
      max_amount_usd: 28000,
      deadline: 'December 15',
      eligibility_summary: 'Top 10% of Bachelor\'s class + Pre-proposal for Master\'s Thesis.',
      easiest_way_guide: 'Submit a clear 1-to-2 page Master\'s Thesis pre-proposal tied to a real ETH lab alongside your Nov–Dec Window 1 application.',
      required_papers_json: JSON.stringify(['ESOP Pre-proposal (Master Thesis Idea)', '2 Professor References', 'Transcripts & GRE', 'IELTS/TOEFL']),
      official_link: 'https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html'
    },
    {
      countrySlug: 'ireland', uniName: null,
      name: 'Government of Ireland International Education Scholarship (GOI-IES)',
      provider: 'Higher Education Authority (HEA) Ireland',
      coverage_type: '100% Tuition Fee Waiver + €10,000 Stipend for 1 Year',
      max_amount_usd: 32000,
      deadline: 'March',
      eligibility_summary: 'Must hold a conditional or final offer from an eligible Irish university (TCD, UCD, UCC, Galway) first.',
      easiest_way_guide: 'Apply for your Irish university offer in October–November so you already hold an Offer Letter by January—then spend February perfecting your 3 GOI-IES community & Ireland-connection essays.',
      required_papers_json: JSON.stringify(['Irish University Offer Letter', '2 References', '3 Personal Impact Essays', 'Transcripts']),
      official_link: 'https://hea.ie/policy/internationalisation/goi-ies/'
    },
    {
      countrySlug: 'italy', uniName: null,
      name: 'DSU Regional Right-to-Study & MAECI Scholarships',
      provider: 'Italian Regional Agencies (DSU / EDISU / ER.GO)',
      coverage_type: '100% Tuition Waiver + Free Dormitory + Daily Canteen Meals + €6,500–€7,500 Cash Stipend',
      max_amount_usd: 12000,
      deadline: 'July – September',
      eligibility_summary: 'Based primarily on family income (ISEE Parificato under €23,000) rather than only top 1% grades!',
      easiest_way_guide: 'This is the most accessible scholarship in Europe for middle-income families! Once admitted to Politecnico di Milano, Bologna, or Sapienza, legalize/apostille your family\'s annual income & property certificate and apply to the regional DSU portal.',
      required_papers_json: JSON.stringify(['University Admission', 'Family Composition Certificate', 'Annual Family Income Certificate (Apostilled)', 'Property/Bank Balance Statement (ISEE Parificato)']),
      official_link: 'https://studyinitaly.esteri.it'
    },
    {
      countrySlug: 'germany', uniName: null,
      name: 'GKS (Global Korea Scholarship) Partner Advisory -> Erasmus Mundus Joint Master (EMJM)',
      provider: 'European Commission (Study across 2–3 EU Countries)',
      coverage_type: '100% Tuition + €1,400/month Tax-Free Stipend + Travel + Full Insurance',
      max_amount_usd: 38000,
      deadline: 'November – February',
      eligibility_summary: 'Bachelor\'s degree + IELTS 6.5+; allows studying across Germany, France, Italy, or Netherlands in one degree!',
      easiest_way_guide: 'Filter the Erasmus Mundus Catalogue for newly funded programs (less competition than older tracks) and apply to 3 consortium programs per cycle—you can submit up to 3 EMJM applications each year.',
      required_papers_json: JSON.stringify(['Transcripts & Degree', 'IELTS/TOEFL', 'Europass CV', 'Motivation Letter', '2 References', 'Proof of Residence']),
      official_link: 'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en'
    }
  ];

  for (const s of scholarshipsData) {
    insertScholarship.run({
      country_id: countryMap[s.countrySlug],
      university_id: s.uniName ? uniMap[s.uniName] : null,
      name: s.name,
      provider: s.provider,
      coverage_type: s.coverage_type,
      max_amount_usd: s.max_amount_usd,
      deadline: s.deadline,
      eligibility_summary: s.eligibility_summary,
      easiest_way_guide: s.easiest_way_guide,
      required_papers_json: s.required_papers_json,
      official_link: s.official_link
    });
  }

  // News Articles
  const insertNews = db.prepare(`
    INSERT INTO news_articles (title, category, country_name, summary, full_content, source_name, published_date, impact_tag)
    VALUES (@title, @category, @country_name, @summary, @full_content, @source_name, @published_date, @impact_tag)
  `);

  const newsData = [
    {
      title: 'US F-1 Visa Shift Away from Duration of Status (D/S) & Tighter OPT Scrutiny for 2027',
      category: 'Visa Success & Rejections',
      country_name: 'United States',
      summary: 'US student visa policy moves toward fixed admission periods (up to 4 years) with active Extension of Stay filings, plus stricter CPT/OPT compliance and border vetting.',
      full_content: 'Prospective F-1 students preparing for Fall 2027 should plan ahead for fixed admission windows instead of open-ended Duration of Status stays, requiring USCIS Extension of Stay (EOS) applications if a degree runs longer than four years. First-year undergraduates face tighter rules on transfers and major changes, and CPT/OPT records plus financial solvency are closely audited. STEM graduates with clean academic progression remain eligible for strong R&D and tech hiring.',
      source_name: 'SEVP & Global Student Policy Watch',
      published_date: '2026-12-26',
      impact_tag: 'High Policy Alert'
    },
    {
      title: 'UK Raises Student Visa Maintenance Funds to £1,529/Month (London) & £1,171/Month (Outside)',
      category: 'Visa Success & Rejections',
      country_name: 'United Kingdom',
      summary: 'UKVI updated living-cost proof requirements for Student Visa applicants alongside ongoing adjustments to visa fees, health surcharges, and Graduate Route timelines.',
      full_content: 'Students applying to UK universities for 2027 intakes must budget higher liquid funds held for 28 consecutive days: £1,529/month for London and £1,171/month outside London, plus tuition and the Immigration Health Surcharge. Early applicants to Russell Group universities continue to access automatic merit bursaries, while Chevening 2027/28 shortlisted candidates move toward February–April 2027 interviews.',
      source_name: 'UKVI & Universities UK Update',
      published_date: '2026-12-23',
      impact_tag: 'Maintenance Funds Up'
    },
    {
      title: 'Canada Extends Strict Study Permit Caps & Ends SDS Fast-Track Ahead of 2027 Intake',
      category: 'Visa Success & Rejections',
      country_name: 'Canada',
      summary: 'With the Student Direct Stream (SDS) phased out and lower permit targets slated into 2027, IRCC applies stricter financial audits and PGWP field-alignment rules.',
      full_content: 'All Canadian study permit applications now go through standard review with heightened scrutiny on bank histories and genuine Study Plans. Off-campus work remains capped around 24 hours per week during term time, and Post-Graduation Work Permit (PGWP) eligibility is tightly linked to labor-shortage fields. Public research universities (UofT, UBC, Waterloo, McGill) offer the safest path compared to unregulated private colleges.',
      source_name: 'IRCC & CBIE 2026–2027 Advisory',
      published_date: '2026-12-20',
      impact_tag: 'Strict Audit Alert'
    },
    {
      title: 'Open Doors Russian Scholarship Project Enters Final Stage Through February 2027',
      category: 'Scholarships',
      country_name: 'Russia',
      summary: 'Following the November 2026 registration close, top candidates advance into Stage 3 testing and quotas for tuition-free Bachelor\'s, Master\'s, and PhD seats.',
      full_content: 'The Open Doors Olympiad continues its 2027 cohort progression with final testing rounds and third-stage registration/results running through February 2027. Winners earn full government tuition waivers across top Russian universities (ITMO, HSE, MSU) plus subsidized campus housing, bypassing costly middleman agents.',
      source_name: 'Global Universities Association',
      published_date: '2026-12-18',
      impact_tag: 'Free Tuition Stage 3'
    },
    {
      title: 'Australia Enforces Genuine Student (GS) Test & Higher Subclass 500 Financial Thresholds',
      category: 'Visa Success & Rejections',
      country_name: 'Australia',
      summary: 'Department of Home Affairs raises Subclass 500 visa fees and proof-of-funds checks while rejecting copied SOP essays under the Genuine Student framework.',
      full_content: 'Australia\'s Genuine Student (GS) assessment requires clear, authentic, question-by-question proof of why your course, university, and career plan make sense—generic AI-copied statements frequently draw refusals. Visa fees have climbed past AUD $2,500 alongside stricter Subclass 485 post-study work age and English criteria.',
      source_name: 'Australian Dept. of Home Affairs',
      published_date: '2026-12-14',
      impact_tag: 'GS Integrity Check'
    },
    {
      title: 'Chevening 2027/28 Moves to Interview Phase; Next Cycle Opens August 2027',
      category: 'Scholarships',
      country_name: 'United Kingdom',
      summary: 'After closing October 6, 2026, Chevening notifies shortlisted scholars for Feb–Apr 2027 interviews, with unconditional offer deadline set for July 8, 2027.',
      full_content: 'Applicants in the 2027/28 Chevening cohort must secure at least one unconditional UK university offer by July 8, 2027, with final selection results announced in June 2027. Prospective students targeting 2028/29 should start preparing leadership essays and referees now ahead of the August 2027 opening.',
      source_name: 'Chevening FCDO Official Timeline',
      published_date: '2026-12-11',
      impact_tag: '100% Funded Timeline'
    },
    {
      title: 'Germany Remains Most Stable Study Hub with €11,904 Sperrkonto & 18-Month Job-Seeker Visa',
      category: 'University Success Rates',
      country_name: 'Germany',
      summary: 'While Anglo-American destinations tighten caps, German public universities keep low/zero tuition, 140 full-day student work rights, and predictable STEM pathways.',
      full_content: 'Germany continues to lead value-for-money international education heading into 2027. Students must prepare a €11,904/year Blocked Account (Sperrkonto), APS verification where applicable, and strong language/course alignment. Once graduated, international students qualify for the 18-month post-study job-search residence permit.',
      source_name: 'DAAD & Federal Foreign Office',
      published_date: '2026-12-08',
      impact_tag: 'Top Value 2027'
    },
    {
      title: 'MEXT Japan 2028 Embassy Cycle Prepares to Open April 2027 with Expanded English STEM Tracks',
      category: 'Scholarships',
      country_name: 'Japan',
      summary: 'With 2027 Embassy rounds concluded, students targeting Japan in 2028 can begin researching labs and professors ahead of the April 2027 MEXT call.',
      full_content: 'MEXT University Recommendation tracks and English-taught graduate programs in AI, robotics, and semiconductors continue expanding at UTokyo, Kyoto University, Osaka University, and Institute of Science Tokyo. Full awards cover 100% tuition, ¥144,000+ monthly stipend, and airfare.',
      source_name: 'MEXT / Study in Japan Portal',
      published_date: '2026-12-04',
      impact_tag: 'Prep for Apr 2027'
    },
    {
      title: 'DAAD PRIME & Specialized Research Calls Open Ahead of April 2027 Deadlines',
      category: 'Scholarships',
      country_name: 'Germany',
      summary: 'While main Master\'s cycles closed Sept–Nov 2026, select DAAD research grants, EPOS tracks, and biannual fellowships accept applications into early 2027.',
      full_content: 'German Academic Exchange Service (DAAD) offers dozens of rolling university-specific EPOS postgraduate deadlines and postdoctoral/research fellowships such as PRIME closing around April 2027. Always verify your exact program track on the official DAAD scholarship database.',
      source_name: 'DAAD Scholarship Database',
      published_date: '2026-11-29',
      impact_tag: 'Active Research Calls'
    },
    {
      title: 'Erasmus Mundus Joint Master (EMJM) 2027 Cohorts & European Dual-Degree Offers Open',
      category: 'University Collaborations',
      country_name: 'Netherlands',
      summary: 'Cross-border European Master\'s programs spanning TU Delft, ETH Zurich, RWTH Aachen, and Politecnico di Milano invite 2027 scholarship applicants.',
      full_content: 'Erasmus Mundus Joint Masters allow students to study across 2–3 European countries on one fully funded scholarship covering tuition, travel, and monthly living allowance. Most consortium application deadlines fall between December and February for the upcoming autumn intake.',
      source_name: 'European Commission Erasmus+ Watch',
      published_date: '2026-11-24',
      impact_tag: 'EU Fully Funded'
    },
    {
      title: 'Global Tech Hiring Focuses on AI Systems, Cybersecurity & Semiconductors for 2027 Graduates',
      category: 'New Recruitments',
      country_name: 'United States',
      summary: 'University career reports highlight strong demand for hands-on AI engineering, hardware/chip design, and cloud security graduates across US, EU, and Japan hubs.',
      full_content: 'Employers increasingly prioritize verified portfolios, open-source engineering, and applied research internships over generic degree titles. Students choosing programs in Munich, Delft, Tokyo, Austin, and London benefit from direct R&D lab pipelines.',
      source_name: 'Compass Global Careers Brief',
      published_date: '2026-11-19',
      impact_tag: 'High STEM Demand'
    },
    {
      title: 'Early-Cycle Merit Waivers ($5k–$10k) Active for Fall 2027 UK, Ireland & Australia Offers',
      category: 'New Offers',
      country_name: 'United Kingdom',
      summary: 'Several top-ranked universities attach automatic tuition discounts to early conditional offers submitted 5–7 months before intake.',
      full_content: 'To offset higher living-cost requirements heading into 2027, institutions including University of Manchester, UNSW Sydney, and Irish research universities offer automatic merit bursaries for strong GPA applicants who apply early with authentic SOPs and complete transcripts.',
      source_name: 'Compass Global Admissions Watch',
      published_date: '2026-11-15',
      impact_tag: 'Save $5k–$10k'
    }
  ];

  for (const n of newsData) {
    insertNews.run(n);
  }

  // Seed one sample student account for presentation convenience (presenter can also register fresh!)
  const demoEmail = 'aarav.sharma@student.edu';
  const existingDemo = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail);
  if (!existingDemo) {
    const res = db.prepare(`
      INSERT INTO users (
        email, password_hash, passport_number, full_name, phone, home_country,
        academic_level, academic_years, gpa_percentage, gpa_scale, field_of_interest,
        language_test_type, language_score, language_target, budget_usd, preferred_country, email_verified, auth_provider, created_at
      ) VALUES (
        @email, @password_hash, @passport_number, @full_name, @phone, @home_country,
        @academic_level, @academic_years, @gpa_percentage, @gpa_scale, @field_of_interest,
        @language_test_type, @language_score, @language_target, @budget_usd, @preferred_country, @email_verified, @auth_provider, @created_at
      )
    `).run({
      email: demoEmail,
      password_hash: hashPassword('Compass@2026'),
      passport_number: 'Z8492014',
      full_name: 'Aarav Sharma',
      phone: '+91 98765 43210',
      home_country: 'India',
      academic_level: 'Undergraduate (Bachelor Completed)',
      academic_years: '2022 - 2026 (4 Years B.Tech)',
      gpa_percentage: 82.5,
      gpa_scale: '100%',
      field_of_interest: 'Computer Science & AI',
      language_test_type: 'IELTS',
      language_score: '7.0',
      language_target: '7.5',
      budget_usd: 18000,
      preferred_country: 'Germany',
      email_verified: 1,
      auth_provider: 'local',
      created_at: new Date().toISOString()
    });

    const userId = Number(res.lastInsertRowid);
    const seedChecklist = db.prepare(`
      INSERT INTO document_checklists (user_id, country_slug, doc_name, category, status, deadline, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const demoDocs = [
      ['germany', 'Valid Passport (6+ Months Validity)', 'Identity', 'completed', 'Ready', 'Passport #Z8492014 verified'],
      ['germany', 'Official Academic Transcripts & B.Tech Degree', 'Academic', 'completed', '2026-12-15', 'All 8 semesters attested'],
      ['germany', 'APS Certificate Verification', 'Verification', 'in_progress', '2027-01-20', 'Submitted online; awaiting digital certificate'],
      ['germany', 'IELTS Academic Scorecard (6.5+ / 7.0)', 'Language', 'completed', 'Ready', 'Overall 7.0 (No band below 6.5)'],
      ['germany', 'Statement of Purpose / Letter of Motivation', 'Application', 'in_progress', '2027-02-15', 'Drafting TUM & RWTH module alignment'],
      ['germany', 'Sperrkonto Blocked Account (€11,904)', 'Financial', 'pending', '2027-05-01', 'Open immediately after receiving Admission Letter']
    ];
    for (const d of demoDocs) {
      seedChecklist.run(userId, ...d);
    }
  }

    console.log('Database seeding completed successfully.');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
