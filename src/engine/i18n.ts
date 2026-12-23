import type { GenderId, Language, ScenarioEvent, VulnerabilityKey } from './types'

export const VULNERABILITY_LABELS: Record<
  VulnerabilityKey,
  { id: string; en: string; descId: string; descEn: string }
> = {
  impulse_micro: {
    id: 'Belanja Receh Impulsif',
    en: 'Micro-Impulse Spending',
    descId: 'Mudah tergoda transaksi kecil (TikTok, flash sale, jajan) yang diam-diam menumpuk.',
    descEn: 'Susceptible to small "harmless" purchases (TikTok deals, snacks) that silently snowball.',
  },
  gacha_chase: {
    id: 'Gacha & Sunk-Cost',
    en: 'Gacha & Sunk-Cost Chasing',
    descId: 'Sekali mengeluarkan modal di skin/blind box/spekulasi, sulit berhenti karena merasa "tanggung".',
    descEn: 'Once the first hurdle is crossed in skins, blind boxes, or bets, sunk-cost bias pulls deeper.',
  },
  social_fomo: {
    id: 'Tekanan Sosial & FOMO',
    en: 'Social Pressure & FOMO',
    descId: 'Sulit menolak ajakan sirkel, senior, atau gengsi pergaulan meski melebihi anggaran.',
    descEn: 'Hard to say no to peers, seniors, or social circles even when spending breaks the budget.',
  },
  comfort_coping: {
    id: 'Belanja Pelepas Stres',
    en: 'Stress-Relief Spending',
    descId: 'Saat stres kuliah naik, cenderung lari ke belanja, delivery, atau healing mahal.',
    descEn: 'When academic stress rises, tends to cope via delivery, treats, or expensive outings.',
  },
  credit_normalization: {
    id: 'Normalisasi Cicilan / PayLater',
    en: 'Credit & PayLater Normalization',
    descId: 'Tergoda opsi "Rp0 hari ini" yang perlahan menormalisasi utang berbunga.',
    descEn: 'Drawn to "Rp0 today" installments that gradually normalize high-interest debt.',
  },
}

export const UI_COPY = {
  id: {
    tagline: 'Jalani dua bulan kehidupan kampus dengan caramu sendiri.',
    namePlaceholder: 'Nama panggilan...',
    startBtn: 'Mulai',
    savedRuns: (n: number) => `${n} riwayat run tersimpan`,
    createChar: 'Buat karaktermu',
    gender: 'Gender',
    genders: { cowok: 'Cowok', cewek: 'Cewek', hijab: 'Berhijab' },
    living: 'Tempat Tinggal',
    livings: { kost: 'Anak Kos', ortu: 'Tinggal sama Ortu' },
    major: 'Jurusan Kuliah',
    economy: 'Kondisi Ekonomi',
    hobbies: 'Hobi (pilih 1–3)',
    income: 'Masuk/bln',
    rent: 'Kost & Jurusan',
    fixedCostOrtu: 'Biaya Jurusan',
    netLeft: 'Sisa bersih',
    nextBudget: 'Lanjut ke Alokasi Budget',
    budgetTitle: 'Alokasi bulanan',
    presets: { safe: 'Main Aman', balanced: 'Seimbang', yolo: 'Mode YOLO' },
    needs: 'Makan & Kuliah',
    wants: 'Nongkrong & Jajan',
    emergency: 'Dana Darurat',
    lockBudget: 'Kunci Budget & Mulai',
    history: 'History',
    mbanking: 'M-Banking',
    historyTitle: 'Riwayat Cerita',
    ongoing: 'Sedang berlangsung',
    noHistory: 'Belum ada keputusan sebelumnya di run ini.',
    balance: 'Saldo',
    savings: 'Darurat',
    debt: 'Utang',
    stress: 'Stres',
    monthShort: 'B',
    dayShort: 'H',
    consequenceSpeaker: 'Akibat Keputusan',
    month2Banner: 'Bulan 1 selesai — kiriman Bulan 2 sudah masuk ke saldomu.',
    lackSavings: (amt: string) => `Darurat kurang (butuh ${amt})`,
    lackBalance: (amt: string) => `Saldo kurang (butuh ${amt})`,
    score: 'Skor',
    finalBalance: 'Saldo Akhir',
    totalDebt: 'Total Utang',
    aiReview: 'Evaluasi & Profil Perilaku',
    detectedPattern: 'Pola Kerentanan Terdeteksi',
    noPattern: 'Terkendali — tidak ada pola kerentanan dominan.',
    replayBtn: 'Main Ulang & Bandingkan',
    educatorBtn: 'Buka Educator Dashboard',
    educatorTitle: 'In This Economy — Educator Dashboard',
    educatorSub: 'Analitik Literasi Keuangan & Profil Kerentanan Mahasiswa',
    backGame: 'Kembali ke Game',
  },
  en: {
    tagline: 'Experience two months of university life your way.',
    namePlaceholder: 'Your nickname...',
    startBtn: 'Start',
    savedRuns: (n: number) => `${n} saved runs on this device`,
    createChar: 'Customize character',
    gender: 'Gender',
    genders: { cowok: 'Male', cewek: 'Female', hijab: 'Hijab' },
    living: 'Living Situation',
    livings: { kost: 'Dorm / Kost', ortu: 'With Parents' },
    major: 'University Major',
    economy: 'Financial Background',
    hobbies: 'Hobbies (pick 1–3)',
    income: 'Income/mo',
    rent: 'Rent & Major',
    fixedCostOrtu: 'Major Costs',
    netLeft: 'Disposable',
    nextBudget: 'Continue to Budget',
    budgetTitle: 'Monthly budget',
    presets: { safe: 'Play Safe', balanced: 'Balanced', yolo: 'YOLO Mode' },
    needs: 'Food & Study',
    wants: 'Social & Fun',
    emergency: 'Emergency Fund',
    lockBudget: 'Lock Budget & Start',
    history: 'History',
    mbanking: 'M-Banking',
    historyTitle: 'Story History',
    ongoing: 'Current scene',
    noHistory: 'No past decisions in this run yet.',
    balance: 'Balance',
    savings: 'Emergency',
    debt: 'Debt',
    stress: 'Stress',
    monthShort: 'M',
    dayShort: 'D',
    consequenceSpeaker: 'Outcome',
    month2Banner: 'Month 1 complete — your Month 2 allowance has arrived.',
    lackSavings: (amt: string) => `Emergency fund too low (needs ${amt})`,
    lackBalance: (amt: string) => `Insufficient balance (needs ${amt})`,
    score: 'Score',
    finalBalance: 'Final Balance',
    totalDebt: 'Total Debt',
    aiReview: 'Behavioral Review',
    detectedPattern: 'Detected Vulnerability Pattern',
    noPattern: 'Disciplined — no dominant risk vulnerability detected.',
    replayBtn: 'Replay & Compare Runs',
    educatorBtn: 'Open Educator Dashboard',
    educatorTitle: 'In This Economy — Educator Dashboard',
    educatorSub: 'Student Financial Literacy & Behavioral Vulnerability Analytics',
    backGame: 'Back to Game',
  },
} as const

/** Formats simulation month (1=Sep, 2=Oct) & day into realistic Indonesian/English calendar dates */
export function formatSimDate(month: number, day: number, lang: Language, compact = false): string {
  // Semester starts September 2026 (month 1 = Sep 2026, month 2 = Oct 2026)
  const jsMonth = month === 1 ? 8 : 9
  const safeDay = Math.max(1, Math.min(30, day))
  const date = new Date(2026, jsMonth, safeDay)
  const dow = date.getDay()

  const daysId = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
  const daysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const daysEnFull = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const monthsId = compact ? ['Sep', 'Okt'] : ['September', 'Oktober']
  const monthsEn = compact ? ['Sep', 'Oct'] : ['September', 'October']

  const mIdx = month === 1 ? 0 : 1
  if (lang === 'en') {
    return compact
      ? `${daysEn[dow]}, ${monthsEn[mIdx]} ${safeDay}`
      : `${daysEnFull[dow]}, ${monthsEn[mIdx]} ${safeDay}`
  }
  return `${daysId[dow]}, ${safeDay} ${monthsId[mIdx]}`
}

/** Lightweight fallback English phrasing for Indonesian-authored events when EN mode is active */
export function pickText(idText: string, enText: string | undefined, lang: Language): string {
  if (lang === 'en' && enText) return enText
  return idText
}

/** Ensures female / hijab players are NEVER addressed as "Mas" or "Bro" in Indonesian or English! */
export function adaptGenderAddress(text: string, gender: GenderId, lang: Language): string {
  if (gender === 'cowok') return text
  if (lang === 'en') {
    return text
      .replace(/\bBro\b/g, 'Hey')
      .replace(/\bbro\b/g, 'friend')
  }
  return text
    .replace(/,\s*Mas\b/g, ', Kak')
    .replace(/\bMas\b(?!\s+(Operator|Bengkel|Kasir|Kurir))/g, 'Kak')
    .replace(/\bBro\b/g, 'Eh')
    .replace(/\bbro\b/g, 'bestie')
}

/** Adapts dorm-specific location labels when the player lives with parents ('ortu') */
export function adaptLivingAddress(text: string, living: 'kost' | 'ortu', lang: Language): string {
  if (!text || living !== 'ortu') return text
  if (lang === 'en') {
    return text.replace(/\bDorm Room\b/g, 'Bedroom at Home').replace(/\bDorm\b/g, 'Home')
  }
  return text.replace(/\bKamar Kost?\b/gi, 'Kamar di Rumah')
}

/** Recursively localizes every beat, choice, outcome, and same-day branch + adapts gender & living addressing! */
export function getLocalizedEvent(
  ev: ScenarioEvent,
  lang: Language,
  gender: GenderId = 'cowok',
  living: 'kost' | 'ortu' = 'kost'
): ScenarioEvent {
  const fix = (s: string) => adaptLivingAddress(adaptGenderAddress(s, gender, lang), living, lang)
  const innerVoice = (value:string) => '“' + fix(value).trim().replace(/^["“]|["”]$/g,'') + '”'
  const localizeSub = (sub: Omit<ScenarioEvent, 'month' | 'day'>): Omit<ScenarioEvent, 'month' | 'day'> => ({
    ...sub,
    title: lang === 'en' && sub.titleEn ? sub.titleEn : sub.title,
    body: fix(lang === 'en' && sub.bodyEn ? sub.bodyEn : sub.body),
    promptSummary: fix(lang === 'en' && sub.promptSummaryEn ? sub.promptSummaryEn : sub.promptSummary),
    storyBeats: sub.storyBeats.map((b) => ({
      ...b,
      speaker: fix(lang === 'en' && b.speakerEn ? b.speakerEn : b.speaker),
      text: fix(lang === 'en' && b.textEn ? b.textEn : b.text),
    })),
    choices: sub.choices.map((c) => ({
      ...c,
      label: fix(lang === 'en' && c.labelEn ? c.labelEn : c.label),
      sublabel: innerVoice(lang === 'en' && c.sublabelEn ? c.sublabelEn : c.sublabel),
      disabledReason:
        lang === 'en' && c.disabledReasonEn
          ? fix(c.disabledReasonEn)
          : c.disabledReason
            ? fix(c.disabledReason)
            : undefined,
      outcomeSpeaker: lang === 'en' && c.outcomeSpeakerEn ? c.outcomeSpeakerEn : c.outcomeSpeaker,
      outcomeText: fix(lang === 'en' && c.outcomeTextEn ? c.outcomeTextEn : c.outcomeText),
      nextEvent: c.nextEvent ? localizeSub(c.nextEvent) : undefined,
      probabilisticOutcomes: c.probabilisticOutcomes?.map((p) => ({
        ...p,
        outcomeSpeaker: lang === 'en' && p.outcomeSpeakerEn ? p.outcomeSpeakerEn : p.outcomeSpeaker,
        outcomeText: fix(lang === 'en' && p.outcomeTextEn ? p.outcomeTextEn : p.outcomeText),
        nextEvent: p.nextEvent ? localizeSub(p.nextEvent) : undefined,
      })),
    })),
  })

  return {
    ...localizeSub(ev),
    month: ev.month,
    day: ev.day,
    isSameDayBranch: ev.isSameDayBranch,
  }
}
