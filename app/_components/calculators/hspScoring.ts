export type HspTrack = 'academic' | 'technical' | 'business'

export type EducationLevel =
  | 'doctorate'
  | 'master'
  | 'mba_mot'
  | 'bachelor'
  | 'other'

export type ExperienceTier = 'lt3' | '3_4' | '5_6' | '7_9' | '10_plus'

export type AgeBracket = 'under30' | '30_34' | '35_39' | '40_plus'

export type ResearchCount = '0' | '1' | '2_plus'

export type ExecutiveRole = 'none' | 'director' | 'representative'

export type JapaneseLicenseCount = '0' | '1' | '2_plus'

export type JapaneseProficiency = 'none' | 'n2' | 'n1'

export type HspCalculatorInput = {
  track: HspTrack
  education: EducationLevel
  hasDualDegree: boolean
  experience: ExperienceTier
  /** Annual gross salary in 10,000 JPY units (万円). E.g. 1000 = ¥10,000,000. */
  salaryManYen: number
  ageBracket: AgeBracket
  researchCount: ResearchCount
  executiveRole: ExecutiveRole
  japaneseLicenses: JapaneseLicenseCount
  hasForeignQualification: boolean
  japaneseProficiency: JapaneseProficiency
  graduatedJapanUniversity: boolean
  graduatedTopUniversity: boolean
  innovationOrgBonus: boolean
  smeRdBonus: boolean
  investment100mBonus: boolean
  jicaTrainingBonus: boolean
  growthFieldBonus: boolean
}

export type HspEligibilityTier = 'pr_1_year' | 'pr_3_year' | 'below_70'

export type HspScoreBreakdown = {
  education: number
  dualDegree: number
  experience: number
  salary: number
  age: number
  research: number
  executive: number
  licensesAndCerts: number
  japaneseLanguage: number
  universityBonuses: number
  specialBonuses: number
}

export type HspScoreResult = {
  totalPoints: number
  breakdown: HspScoreBreakdown
  eligibilityTier: HspEligibilityTier
  pointsNeededFor70: number
  pointsNeededFor80: number
  jSkipEligible: boolean
  jSkipReasonEn: string
  jSkipReasonJa: string
  belowTechnicalSalaryFloor: boolean
  n2SupersededByJapanUniversity: boolean
  jicaSupersededByJapanUniversity: boolean
}

export const DEFAULT_HSP_INPUT: HspCalculatorInput = {
  track: 'technical',
  education: 'bachelor',
  hasDualDegree: false,
  experience: '5_6',
  salaryManYen: 800,
  ageBracket: '30_34',
  researchCount: '0',
  executiveRole: 'none',
  japaneseLicenses: '0',
  hasForeignQualification: false,
  japaneseProficiency: 'none',
  graduatedJapanUniversity: false,
  graduatedTopUniversity: false,
  innovationOrgBonus: false,
  smeRdBonus: false,
  investment100mBonus: false,
  jicaTrainingBonus: false,
  growthFieldBonus: false,
}

function scoreEducation(track: HspTrack, education: EducationLevel): number {
  switch (education) {
    case 'doctorate':
      return track === 'business' ? 20 : 30
    case 'master':
      return 20
    case 'mba_mot':
      return track === 'business' ? 25 : 20
    case 'bachelor':
      return 10
    case 'other':
      return 0
  }
}

function scoreExperience(track: HspTrack, experience: ExperienceTier): number {
  if (track === 'academic') {
    switch (experience) {
      case 'lt3':
        return 0
      case '3_4':
        return 5
      case '5_6':
        return 10
      case '7_9':
      case '10_plus':
        return 15
    }
  }
  if (track === 'technical') {
    switch (experience) {
      case 'lt3':
        return 0
      case '3_4':
        return 5
      case '5_6':
        return 10
      case '7_9':
        return 15
      case '10_plus':
        return 20
    }
  }
  switch (experience) {
    case 'lt3':
      return 0
    case '3_4':
      return 10
    case '5_6':
      return 15
    case '7_9':
      return 20
    case '10_plus':
      return 25
  }
}

function scoreSalary(
  track: HspTrack,
  salaryManYen: number,
  ageBracket: AgeBracket
): number {
  const safeSalary = Number.isFinite(salaryManYen)
    ? Math.max(0, salaryManYen)
    : 0

  if (track === 'business') {
    if (safeSalary >= 3000) return 40
    if (safeSalary >= 2500) return 30
    if (safeSalary >= 2000) return 20
    if (safeSalary >= 1000) return 10
    return 0
  }

  // Academic & Technical age-tiered ISA gross salary table
  if (safeSalary >= 1000) return 40
  if (safeSalary >= 900) return 35
  if (safeSalary >= 800) return 30

  const isUnder40 = ageBracket !== '40_plus'
  const isUnder35 = ageBracket === 'under30' || ageBracket === '30_34'

  if (safeSalary >= 700) return isUnder40 ? 25 : 0
  if (safeSalary >= 600) return isUnder40 ? 20 : 0
  if (safeSalary >= 500) return isUnder40 ? 15 : 0
  if (safeSalary >= 400) return isUnder35 ? 10 : 0
  return 0
}

function scoreAge(track: HspTrack, ageBracket: AgeBracket): number {
  if (track === 'business') return 0
  switch (ageBracket) {
    case 'under30':
      return 15
    case '30_34':
      return 10
    case '35_39':
      return 5
    case '40_plus':
      return 0
  }
}

function scoreResearch(track: HspTrack, researchCount: ResearchCount): number {
  if (track === 'business' || researchCount === '0') return 0
  if (track === 'academic') {
    return researchCount === '2_plus' ? 25 : 20
  }
  return 15
}

function scoreExecutive(track: HspTrack, role: ExecutiveRole): number {
  if (track !== 'business') return 0
  if (role === 'representative') return 10
  if (role === 'director') return 5
  return 0
}

function scoreLicensesAndCerts(
  track: HspTrack,
  japaneseLicenses: JapaneseLicenseCount,
  hasForeignQualification: boolean
): number {
  if (track !== 'technical') return 0
  const jpLicensePoints =
    japaneseLicenses === '2_plus' ? 10 : japaneseLicenses === '1' ? 5 : 0
  const foreignCertPoints = hasForeignQualification ? 5 : 0
  return jpLicensePoints + foreignCertPoints
}

function evaluateJSkip(input: HspCalculatorInput): {
  eligible: boolean
  reasonEn: string
  reasonJa: string
} {
  const safeSalary = Number.isFinite(input.salaryManYen)
    ? Math.max(0, input.salaryManYen)
    : 0

  if (input.track === 'business') {
    const hasMgmtExp =
      input.experience === '5_6' ||
      input.experience === '7_9' ||
      input.experience === '10_plus'
    const eligible = safeSalary >= 4000 && hasMgmtExp
    return {
      eligible,
      reasonEn: eligible
        ? 'Meets J-Skip Business Management criteria (5+ years management experience and ¥40M+ annual income) — eligible for 1-year PR fast-track without points.'
        : 'J-Skip Business Management requires 5+ years of executive/management experience and ¥40,000,000+ annual income.',
      reasonJa: eligible
        ? '特別高度人材（J-Skip・経営管理）要件（実務経験5年以上かつ年収4,000万円以上）を満たしており、ポイント計算なしで1年永住の対象になります。'
        : 'J-Skip（経営管理）の対象となるには、経営・管理の実務経験5年以上かつ年収4,000万円以上が必要です。',
    }
  }

  const hasGradDegree =
    input.education === 'doctorate' ||
    input.education === 'master' ||
    input.education === 'mba_mot'
  const has10YrExp = input.experience === '10_plus'
  const eligible = safeSalary >= 2000 && (hasGradDegree || has10YrExp)

  return {
    eligible,
    reasonEn: eligible
      ? 'Meets J-Skip Academic/Technical criteria (Master’s+ degree or 10+ years experience, plus ¥20M+ annual income) — eligible for 1-year PR fast-track without points.'
      : 'J-Skip Academic/Technical requires ¥20,000,000+ annual income plus either a Master’s/PhD degree or 10+ years of career experience.',
    reasonJa: eligible
      ? '特別高度人材（J-Skip・学術研究/専門技術）要件（修士号以上または実務経験10年以上、かつ年収2,000万円以上）を満たしており、ポイント計算なしで1年永住の対象になります。'
      : 'J-Skip（学術研究・専門技術）の対象となるには、修士号以上または実務経験10年以上、かつ年収2,000万円以上が必要です。',
  }
}

export function calculateHspScore(input: HspCalculatorInput): HspScoreResult {
  const education = scoreEducation(input.track, input.education)
  const isGraduateDegree =
    input.education === 'doctorate' ||
    input.education === 'master' ||
    input.education === 'mba_mot'
  const dualDegree = input.hasDualDegree && isGraduateDegree ? 5 : 0

  const experience = scoreExperience(input.track, input.experience)
  const salary = scoreSalary(input.track, input.salaryManYen, input.ageBracket)
  const age = scoreAge(input.track, input.ageBracket)
  const research = scoreResearch(input.track, input.researchCount)
  const executive = scoreExecutive(input.track, input.executiveRole)
  const licensesAndCerts = scoreLicensesAndCerts(
    input.track,
    input.japaneseLicenses,
    input.hasForeignQualification
  )

  // Official ISA rule: JLPT N2 (+10) and JICA training (+5) do NOT stack with the
  // "Graduated from a Japanese university" (+10) bonus. JLPT N1 (+15) DOES stack.
  const n2SupersededByJapanUniversity =
    input.japaneseProficiency === 'n2' && input.graduatedJapanUniversity
  const jicaSupersededByJapanUniversity =
    input.jicaTrainingBonus && input.graduatedJapanUniversity

  const japaneseLanguage =
    input.japaneseProficiency === 'n1'
      ? 15
      : input.japaneseProficiency === 'n2' && !n2SupersededByJapanUniversity
        ? 10
        : 0

  const universityBonuses =
    (input.graduatedJapanUniversity ? 10 : 0) +
    (input.graduatedTopUniversity ? 10 : 0)

  const specialBonuses =
    (input.innovationOrgBonus ? 10 : 0) +
    (input.smeRdBonus ? 5 : 0) +
    (input.track === 'business' && input.investment100mBonus ? 5 : 0) +
    (input.jicaTrainingBonus && !jicaSupersededByJapanUniversity ? 5 : 0) +
    (input.growthFieldBonus ? 10 : 0)

  const breakdown: HspScoreBreakdown = {
    education,
    dualDegree,
    experience,
    salary,
    age,
    research,
    executive,
    licensesAndCerts,
    japaneseLanguage,
    universityBonuses,
    specialBonuses,
  }

  const totalPoints = Object.values(breakdown).reduce(
    (sum, pts) => sum + pts,
    0
  )

  const jSkip = evaluateJSkip(input)
  const safeSalary = Number.isFinite(input.salaryManYen)
    ? Math.max(0, input.salaryManYen)
    : 0
  const belowTechnicalSalaryFloor =
    input.track === 'technical' && safeSalary < 300

  let eligibilityTier: HspEligibilityTier = 'below_70'
  if (totalPoints >= 80 || jSkip.eligible) {
    eligibilityTier = 'pr_1_year'
  } else if (totalPoints >= 70) {
    eligibilityTier = 'pr_3_year'
  }

  return {
    totalPoints,
    breakdown,
    eligibilityTier,
    pointsNeededFor70: Math.max(0, 70 - totalPoints),
    pointsNeededFor80: Math.max(0, 80 - totalPoints),
    jSkipEligible: jSkip.eligible,
    jSkipReasonEn: jSkip.reasonEn,
    jSkipReasonJa: jSkip.reasonJa,
    belowTechnicalSalaryFloor,
    n2SupersededByJapanUniversity,
    jicaSupersededByJapanUniversity,
  }
}
