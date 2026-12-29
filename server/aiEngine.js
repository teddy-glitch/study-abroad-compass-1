import { db } from './db.js';

export function normalizeToIelts(testType, rawScore) {
  const s = String(rawScore || '').trim().toUpperCase();
  if (!s || testType === 'Planning to Take') return 6.0;
  const num = parseFloat(s);

  if (testType === 'IELTS') {
    return isNaN(num) ? 6.0 : Math.min(9.0, Math.max(4.0, num));
  }
  if (testType === 'PTE') {
    if (isNaN(num)) return 6.0;
    if (num >= 79) return 8.0;
    if (num >= 73) return 7.5;
    if (num >= 65) return 7.0;
    if (num >= 58) return 6.5;
    if (num >= 50) return 6.0;
    return 5.5;
  }
  if (testType === 'TOEFL') {
    if (isNaN(num)) return 6.0;
    if (num >= 110) return 8.0;
    if (num >= 102) return 7.5;
    if (num >= 94) return 7.0;
    if (num >= 79) return 6.5;
    if (num >= 60) return 6.0;
    return 5.5;
  }
  if (testType.includes('German')) {
    if (s.includes('C2') || s.includes('C1') || s.includes('5')) return 7.5;
    if (s.includes('B2') || s.includes('4')) return 7.0;
    if (s.includes('B1')) return 6.0;
    return 5.5;
  }
  if (testType.includes('Japanese')) {
    if (s.includes('N1')) return 7.5;
    if (s.includes('N2')) return 6.5;
    if (s.includes('N3')) return 6.0;
    return 5.5;
  }
  return 6.0;
}

export function normalizeGpaToPercent(gpaVal, scale) {
  const v = parseFloat(gpaVal);
  if (isNaN(v)) return 75;
  if (scale === '4.0') return Math.min(100, Math.round((v / 4.0) * 100));
  if (scale === '10.0') return Math.min(100, Math.round(v * 9.5));
  return Math.min(100, Math.max(0, v));
}

export function computeRecommendations(user) {
  const countries = db.prepare('SELECT * FROM countries').all();
  const universities = db.prepare(`
    SELECT u.*, c.name as country_name, c.slug as country_slug, c.flag_emoji, c.avg_visa_success_rate,
           c.visa_fee_usd, c.health_insurance_yearly_usd, c.medical_test_fee_usd, c.proof_of_funds_usd,
           c.living_cost_yearly_usd, ci.name as city_name, ci.monthly_rent_usd, ci.monthly_living_usd
    FROM universities u
    JOIN countries c ON u.country_id = c.id
    JOIN cities ci ON u.city_id = ci.id
  `).all();
  const courses = db.prepare('SELECT * FROM courses').all();
  const scholarships = db.prepare('SELECT * FROM scholarships').all();

  const userPct = normalizeGpaToPercent(user.gpa_percentage, user.gpa_scale);
  const userIelts = normalizeToIelts(user.language_test_type, user.language_score);
  const userBudget = Number(user.budget_usd) || 20000;
  const interest = (user.field_of_interest || '').toLowerCase();

  const countryRecommendations = countries.map((country) => {
    const annualEstimate =
      country.tuition_avg_yearly_usd +
      country.living_cost_yearly_usd +
      country.health_insurance_yearly_usd;
    const upfrontFees =
      country.offer_letter_fee_usd +
      country.visa_fee_usd +
      country.medical_test_fee_usd;

    let score = 55;
    const reasons = [];
    const cautions = [];

    // GPA fit
    if (userPct >= country.min_gpa_percent + 8) {
      score += 16;
      reasons.push(`Your ${userPct}% academic score exceeds typical ${country.name} entry threshold (${country.min_gpa_percent}%+).`);
    } else if (userPct >= country.min_gpa_percent) {
      score += 10;
      reasons.push(`Meets ${country.name}'s minimum academic baseline (${country.min_gpa_percent}%).`);
    } else {
      score -= 10;
      cautions.push(`Average entry threshold is ~${country.min_gpa_percent}%; target pathway or holistic universities.`);
    }

    // Language fit
    if (userIelts >= country.min_ielts) {
      score += 12;
      reasons.push(`${user.language_test_type} (${user.language_score}) satisfies English/track benchmarks.`);
    } else {
      score -= 6;
      cautions.push(`Aim for IELTS ${country.min_ielts}+ equivalent (currently ~${userIelts}) before offer confirmation.`);
    }

    // Budget fit
    if (userBudget >= annualEstimate) {
      score += 14;
      reasons.push(`Comfortably fits your ~$${userBudget.toLocaleString()}/yr budget (est. $${annualEstimate.toLocaleString()}/yr total).`);
    } else if (userBudget >= country.tuition_avg_yearly_usd + 5000) {
      score += 5;
      reasons.push(`Manageable with part-time work (${country.work_rights.split(';')[0]}) or merit scholarships.`);
    } else {
      score -= 10;
      cautions.push(`Full annual cost (~$${annualEstimate.toLocaleString()}) exceeds budget; requires full scholarships like ${country.slug === 'germany' ? 'DAAD' : country.slug === 'japan' ? 'MEXT' : 'merit aid'}.`);
    }

    // Special bonus for German / Japanese language learners
    if (country.slug === 'germany' && user.language_test_type.includes('German')) {
      score += 8;
      reasons.push('German proficiency boosts admission & part-time job prospects.');
    }
    if (country.slug === 'japan' && user.language_test_type.includes('Japanese')) {
      score += 8;
      reasons.push('JLPT score gives a huge edge in Japanese research labs & MEXT.');
    }
    if (country.slug === user.preferred_country?.toLowerCase() || country.name.toLowerCase() === user.preferred_country?.toLowerCase()) {
      score += 4;
    }

    // Visa probability tailored to profile
    let visaProbability = country.avg_visa_success_rate;
    if (userBudget >= country.proof_of_funds_usd) visaProbability += 4;
    else visaProbability -= 6;
    if (userIelts >= country.min_ielts) visaProbability += 2;
    visaProbability = Math.min(97, Math.max(45, visaProbability));

    const matchScore = Math.min(98, Math.max(38, Math.round(score)));
    const countryUnis = universities.filter((u) => u.country_id === country.id);
    const countrySchols = scholarships.filter((s) => s.country_id === country.id);

    return {
      ...country,
      matchScore,
      visaProbability,
      annualTotalEstimateUsd: annualEstimate,
      upfrontFeesUsd: upfrontFees,
      totalFirstYearOutlayUsd: annualEstimate + upfrontFees,
      reasons,
      cautions,
      universityCount: countryUnis.length,
      scholarshipCount: countrySchols.length
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  const universityRecommendations = universities.map((uni) => {
    const uniCourses = courses.filter((c) => c.university_id === uni.id);
    const matchingCourses = uniCourses.filter((c) =>
      interest ? (c.category + ' ' + c.name).toLowerCase().includes(interest.split('&')[0].trim()) : true
    );
    const avgTuition = Math.round((uni.tuition_min_usd + uni.tuition_max_usd) / 2);
    const yearlyLiving = (uni.monthly_rent_usd + uni.monthly_living_usd) * 12;
    const totalAnnual = avgTuition + yearlyLiving + uni.health_insurance_yearly_usd;

    let score = 50;
    if (userPct >= uni.min_gpa_percent + 5) score += 20;
    else if (userPct >= uni.min_gpa_percent) score += 12;
    else score -= 12;

    if (userIelts >= uni.min_ielts) score += 15;
    else score -= 8;

    if (userBudget >= totalAnnual) score += 12;
    else if (userBudget >= avgTuition + 6000) score += 4;
    else score -= 8;

    if (matchingCourses.length > 0) score += 6;

    const matchScore = Math.min(98, Math.max(35, Math.round(score)));
    const tier =
      userPct >= uni.min_gpa_percent + 4 && userIelts >= uni.min_ielts
        ? 'Safe / Strong Fit'
        : userPct >= uni.min_gpa_percent - 2
          ? 'Target Match'
          : 'Ambitious Reach';

    return {
      ...uni,
      avgTuitionUsd: avgTuition,
      yearlyLivingUsd: yearlyLiving,
      totalAnnualUsd: totalAnnual,
      matchScore,
      tier,
      matchingCourses: matchingCourses.length > 0 ? matchingCourses : uniCourses
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  return {
    normalizedProfile: {
      gpaPercent: userPct,
      ieltsEquivalent: userIelts,
      budgetUsd: userBudget
    },
    countries: countryRecommendations,
    universities: universityRecommendations
  };
}

export async function generateConsultancyReply(user, userMessage, contextCountrySlug) {
  const recs = computeRecommendations(user);
  const countries = recs.countries;
  const universities = recs.universities;
  const scholarships = db.prepare(`
    SELECT s.*, c.name as country_name, c.slug as country_slug
    FROM scholarships s JOIN countries c ON s.country_id = c.id
  `).all();
  const news = db.prepare('SELECT * FROM news_articles ORDER BY published_date DESC LIMIT 5').all();

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const systemContext = `You are Study Abroad Compass AI, an honest, zero-commission, unbiased international education consultant.
Student Profile:
- Name: ${user.full_name}
- Level: ${user.academic_level} (${user.academic_years})
- Grades: ${user.gpa_percentage} (${user.gpa_scale}, ~${recs.normalizedProfile.gpaPercent}%)
- Language: ${user.language_test_type} ${user.language_score} (Target: ${user.language_target || 'N/A'})
- Budget: $${user.budget_usd}/year
- Preferred Country: ${user.preferred_country}
- Field: ${user.field_of_interest}
Top recommended countries from DB: ${countries.slice(0, 4).map(c => `${c.name} (${c.matchScore}% match, ~$${c.annualTotalEstimateUsd}/yr total, ${c.visaProbability}% visa prob)`).join('; ')}
Give transparent, accurate guidance including hidden fees (visa, medical, health insurance, proof of funds), scholarship tips, and SOP help.`;

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: `${systemContext}\n\nStudent Question: ${userMessage}` }] }]
          })
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      }
    } catch (e) {
      // Fall back cleanly to deterministic consultancy brain
    }
  }

  // Deterministic Rich Consultancy Intelligence Engine
  const q = userMessage.toLowerCase();
  const targetCountry =
    countries.find((c) => q.includes(c.name.toLowerCase()) || q.includes(c.slug)) ||
    (contextCountrySlug ? countries.find((c) => c.slug === contextCountrySlug) : null) ||
    countries[0];

  const top3Countries = countries.slice(0, 3);
  const targetUnis = universities.filter((u) => u.country_slug === targetCountry.slug);
  const targetSchols = scholarships.filter((s) => s.country_slug === targetCountry.slug);

  if (q.includes('sop') || q.includes('statement of purpose') || q.includes('motivation')) {
    const sampleUni = targetUnis[0] || universities[0];
    return `### SOP & Research Strategy for ${sampleUni.name} (${sampleUni.country_name})

Here is an unbiased, tailored SOP blueprint built around your **${user.field_of_interest}** profile (${recs.normalizedProfile.gpaPercent}% grades, ${user.language_test_type} ${user.language_score}):

1. **Hook & Academic Spark (15%)**: Connect a real project or problem you solved during your ${user.academic_years} studies—avoid generic quotes.
2. **Technical Readiness (30%)**: Quantify your coursework, labs, or coding/research metrics (${user.gpa_percentage} on ${user.gpa_scale} scale).
3. **Why ${sampleUni.name} & ${sampleUni.city_name} (30%)**:
   - *Insider Research Note*: ${sampleUni.sop_research_notes}
   - Mention ${sampleUni.city_name}'s ecosystem and specific electives from our course catalog.
4. **Post-Study Career Plan & Visa Alignment (25%)**: Clearly connect your degree to global or home-country career ROI (visa officers look for realistic post-study clarity).

💡 *Tip*: Open the **SOP & Research Lab** tab in the app to auto-generate an editable draft for ${sampleUni.name}!`;
  }

  if (q.includes('cost') || q.includes('fee') || q.includes('budget') || q.includes('expense') || q.includes('insurance') || q.includes('proof')) {
    return `### Full Transparent Cost Breakdown: ${targetCountry.flag_emoji} ${targetCountry.name}

Unlike traditional agents who only quote tuition, here is the **complete 1st-year financial reality** for **${targetCountry.name}**:

- **Offer Letter / Portal Fee**: ~$${targetCountry.offer_letter_fee_usd}
- **Annual Tuition (Avg Public/Top)**: ~$${targetCountry.tuition_avg_yearly_usd.toLocaleString()}/year
- **Living & Accommodation**: ~$${targetCountry.living_cost_yearly_usd.toLocaleString()}/year
- **Mandatory Health Insurance**: ~$${targetCountry.health_insurance_yearly_usd.toLocaleString()}/year
- **Student Visa Application Fee**: ~$${targetCountry.visa_fee_usd}
- **Medical / TB / Biometric Test**: ~$${targetCountry.medical_test_fee_usd}
- **Proof of Funds Required for Visa**: **$${targetCountry.proof_of_funds_usd.toLocaleString()}** (must be verifiable liquid funds / blocked account / GIC)

**Your Budget Comparison ($${Number(user.budget_usd).toLocaleString()}/yr)**:
- Estimated Total 1st-Year Outlay: **$${targetCountry.totalFirstYearOutlayUsd.toLocaleString()}**
- Part-time Work Rights: ${targetCountry.work_rights}

Want to stretch your budget? **Germany** (~$650/yr public tuition), **Japan** (~$4,200/yr national tuition), **Italy** (DSU need-based free dorm + stipend), and **Russia** (~$4,200/yr) offer the lowest tuition globally.`;
  }

  if (q.includes('scholarship') || q.includes('daad') || q.includes('mext') || q.includes('gks') || q.includes('free') || q.includes('fund')) {
    const scholList = targetSchols.length > 0 ? targetSchols : scholarships.slice(0, 3);
    const lines = scholList.map((s) =>
      `- **${s.name}** (${s.provider})\n  - *Coverage*: ${s.coverage_type} (up to $${s.max_amount_usd.toLocaleString()})\n  - *Deadline*: ${s.deadline}\n  - *Easiest Way to Win*: ${s.easiest_way_guide}`
    ).join('\n\n');

    return `### Best & Easiest Scholarship Paths for Your Profile

Based on your **${recs.normalizedProfile.gpaPercent}%** academic score and **${user.field_of_interest}** focus, here are the highest-probability funding strategies:

${lines}

💡 **Pro Strategy**: Never rely on just one ultra-competitive government award. Pair a national scholarship (like **DAAD**, **MEXT**, or **Open Doors**) with automatic university merit waivers (like **UNSW**, **Manchester**, or **Politecnico di Milano**).`;
  }

  if (q.includes('visa') || q.includes('reject') || q.includes('probability') || q.includes('chance')) {
    return `### Visa Possibility & Rejection Prevention: ${targetCountry.flag_emoji} ${targetCountry.name}

- **Your Estimated Visa Approval Odds**: **${targetCountry.visaProbability}%** (National Avg: ${targetCountry.avg_visa_success_rate}%)
- **Post-Study Work Visa**: ${targetCountry.post_study_work_visa}

**How to Guarantee Smooth Approval:**
${targetCountry.visa_tips}

**Top Reasons Students Get Rejected (Avoid These!):**
${targetCountry.common_rejection_reasons}

Check your **Document Checklist** tab so you don't miss time-sensitive prerequisites like APS (Germany), PAL (Canada), 28-day bank maturation (UK), or COE (Japan).`;
  }

  if (q.includes('news') || q.includes('update') || q.includes('latest')) {
    const headlines = news.slice(0, 3).map((n) => `- **${n.title}** (*${n.country_name} · ${n.impact_tag}*): ${n.summary}`).join('\n');
    return `### Latest Authentic Study Abroad Updates\n\n${headlines}\n\nVisit the **News & Insights** tab to read full policy breakdowns and visa rate alerts.`;
  }

  // Default holistic profile consultancy response
  const topCountriesText = top3Countries
    .map((c, idx) => `${idx + 1}. ${c.flag_emoji} **${c.name}** — **${c.matchScore}% Match** | Est. $${c.annualTotalEstimateUsd.toLocaleString()}/yr | Visa Odds: ${c.visaProbability}%`)
    .join('\n');

  const topUnisText = universities
    .slice(0, 3)
    .map((u) => `- **${u.name}** (${u.country_name}, #${u.ranking_world} World) — *${u.tier}* (${u.matchScore}% fit, Tuition ~$${u.avgTuitionUsd.toLocaleString()}/yr)`)
    .join('\n');

  return `### Honest Consultancy Assessment for ${user.full_name}

I've analyzed your profile (**${user.academic_level}**, **${recs.normalizedProfile.gpaPercent}%** grades, **${user.language_test_type} ${user.language_score}**, Budget **$${Number(user.budget_usd).toLocaleString()}/yr**, Field: **${user.field_of_interest}**):

**Top Unbiased Country Matches:**
${topCountriesText}

**Recommended Universities Right Now:**
${topUnisText}

**What You Can Ask Me Next:**
- *"Show the full cost breakdown including visa & health insurance for ${targetCountry.name}"*
- *"What is the easiest way to get a scholarship in ${targetCountry.name}?"*
- *"Check my visa possibilities and rejection risks for ${targetCountry.name}"*
- *"Help me research and write an SOP for ${targetUnis[0]?.name || universities[0].name}"*`;
}
