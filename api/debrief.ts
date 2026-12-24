/**
 * Vercel Serverless Function: /api/debrief
 * Guarded AI reflective mentor powered by Gemini 3.5 Flash-Lite.
 *
 * Three Guardrails:
 * 1) Receives already-computed deterministic financial state (zero math done by LLM).
 * 2) Constrained system prompt for educational, non-judgmental Indonesian university debrief.
 * 3) Output filter ensuring zero endorsement or instructions for online loans or gambling.
 */
const GEMINI_MODEL = 'gemini-3.5-flash-lite'

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(200).json({ debrief: null, mode: 'deterministic_fallback' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const isEn = body?.language === 'en'
    const budgetModeLabel = body?.unbudgetedMode
      ? isEn
        ? 'Unbudgeted (single combined account)'
        : 'Tanpa Pos Anggaran (satu rekening gabungan)'
      : isEn
        ? '3-Bucket Budget (Essentials, Fun, Emergency)'
        : '3 Pos Anggaran (Makan/Kuliah, Jajan, Dana Darurat)'

    const prompt = isEn
      ? `You are a supportive, non-judgmental financial literacy mentor for Indonesian university students.
Write a clear, calm reflective summary in English (maximum 3 concise sentences, plain prose, no bullet points or markdown) based on this completed 2-month simulation run:
- Attempt #${body.attemptNumber ?? 1} | Strategy: ${budgetModeLabel}
- Ending: ${body.ending} | Behavioral archetype: ${body.archetype || 'balanced'}
- Dominant vulnerability pattern: ${body.dominantVulnerability || 'none'}
- Final cash balance: Rp${body.balance} | Emergency reserve: Rp${body.savings}
- Remaining active debt (loans/PayLater or friends): Rp${body.debt}
- Final stress: ${body.stress}/100 | Decision quality: ${body.decisionQualityScore ?? body.resilienceScore}/100 | Resilience score: ${body.resilienceScore}/100
- Used online loan/PayLater: ${Boolean(body.tookPinjol)} | Participated in online gambling: ${Boolean(body.tookJudol)} | Used emergency reserve: ${Boolean(body.usedEmergencyFund)}

MANDATORY RULES:
- Never promote, recommend, or explain how to sign up for loans or gambling.
- Do not mention online loans/pinjol if "Used online loan/PayLater" is false, and do not mention gambling if "Participated in online gambling" is false.
- Keep Rupiah figures consistent with the numbers above.
- Give 1 concrete reflection on their pattern/strategy and 1 practical takeaway for the next attempt.`
      : `Kamu adalah mentor literasi keuangan yang suportif, tenang, dan non-judgmental untuk mahasiswa Indonesia.
Buat ringkasan refleksi dalam Bahasa Indonesia yang jelas dan hangat (maksimal 3 kalimat singkat, paragraf biasa tanpa bullet atau markdown) berdasarkan hasil simulasi 2 bulan berikut:
- Percobaan ke-${body.attemptNumber ?? 1} | Strategi: ${budgetModeLabel}
- Ending: ${body.ending} | Pola perilaku: ${body.archetype || 'seimbang'}
- Pola kerentanan dominan: ${body.dominantVulnerability || 'none'}
- Saldo kas akhir: Rp${body.balance} | Dana darurat: Rp${body.savings}
- Total utang aktif (Pinjol/PayLater atau Teman): Rp${body.debt}
- Stres akhir: ${body.stress}/100 | Kualitas keputusan: ${body.decisionQualityScore ?? body.resilienceScore}/100 | Skor ketahanan: ${body.resilienceScore}/100
- Pernah ambil pinjol/PayLater: ${Boolean(body.tookPinjol)} | Pernah ikut judol: ${Boolean(body.tookJudol)} | Memakai dana darurat: ${Boolean(body.usedEmergencyFund)}

ATURAN WAJIB:
- Jangan pernah mempromosikan, menganjurkan, atau menjelaskan cara mendaftar pinjol/judol.
- Jangan menyinggung pinjol jika "Pernah ambil pinjol/PayLater" bernilai false, dan jangan menyinggung judol jika "Pernah ikut judol" bernilai false.
- Pastikan angka Rupiah konsisten dengan data di atas.
- Berikan 1 refleksi konkret tentang pola/strategi pemain dan 1 saran praktis untuk percobaan berikutnya.`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 200 },
        }),
      }
    )

    if (!response.ok) {
      return res.status(200).json({ debrief: null, mode: 'deterministic_fallback' })
    }

    const data = await response.json()
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? ''

    // Guardrail #3: safety output filter
    if (/cara daftar|link slot|pasti menang|rekomendasi pinjol|download pinjol|how to bet|guaranteed win/i.test(rawText)) {
      return res.status(200).json({ debrief: null, mode: 'filtered_fallback' })
    }

    return res.status(200).json({
      debrief: rawText || null,
      model: GEMINI_MODEL,
      mode: rawText ? 'gemini_guarded' : 'deterministic_fallback',
    })
  } catch {
    return res.status(200).json({ debrief: null, mode: 'deterministic_fallback' })
  }
}
