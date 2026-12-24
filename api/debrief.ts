/**
 * Vercel Serverless Function: /api/debrief
 * AI-wrapper endpoint with 3 guardrails:
 * 1) Receives already-computed deterministic financial state (no math done by LLM).
 * 2) Constrained system prompt for educational, non-judgmental Indonesian university debrief.
 * 3) Output filter ensuring zero endorsement of online loans or gambling.
 */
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
    const isEn = body.language === 'en'
    const prompt = isEn
      ? `You are a supportive, non-judgmental financial literacy mentor for university students.
Write a clear reflective summary in English (maximum 3 concise sentences) based on this simulation result:
- Ending: ${body.ending}
- Final cash balance: Rp${body.balance}
- Emergency savings: Rp${body.savings}
- Remaining active debt (loans/PayLater or friends): Rp${body.debt}
- Stress level: ${body.stress}/100
- Resilience score: ${body.resilienceScore}/100
- Used online loan/PayLater: ${body.tookPinjol}
- Participated in online gambling: ${body.tookJudol}
- Used emergency savings: ${body.usedEmergencyFund}

MANDATORY RULES:
- Never promote, recommend, or explain how to sign up for loans or gambling.
- Do not blame the player for loans/pinjol if "Used online loan/PayLater" is false.
- Provide 1 concrete reflection and 1 practical takeaway for the next attempt.`
      : `Kamu adalah mentor literasi keuangan yang suportif dan non-judgmental untuk mahasiswa Indonesia.
Buat ringkasan evaluatif maksimal 3 kalimat dalam Bahasa Indonesia yang jelas berdasarkan hasil simulasi berikut:
- Ending: ${body.ending}
- Saldo akhir: Rp${body.balance}
- Dana Darurat: Rp${body.savings}
- Total Utang Aktif (Pinjol/PayLater atau Teman): Rp${body.debt}
- Level Stres: ${body.stress}/100
- Skor Ketahanan: ${body.resilienceScore}/100
- Pernah ambil pinjol/PayLater: ${body.tookPinjol}
- Pernah ikut judol: ${body.tookJudol}
- Menggunakan Dana Darurat: ${body.usedEmergencyFund}

ATURAN WAJIB:
- Jangan pernah mempromosikan, menganjurkan, atau menjelaskan cara mendaftar pinjol/judol.
- Jangan menyinggung pinjol jika "Pernah ambil pinjol/PayLater" bernilai false.
- Berikan 1 refleksi konkret dan 1 saran praktis untuk percobaan berikutnya.`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 180 },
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
    if (/cara daftar|link slot|pasti menang|rekomendasi pinjol/i.test(rawText)) {
      return res.status(200).json({ debrief: null, mode: 'filtered_fallback' })
    }

    return res.status(200).json({ debrief: rawText || null, mode: 'gemini_guarded' })
  } catch {
    return res.status(200).json({ debrief: null, mode: 'deterministic_fallback' })
  }
}
