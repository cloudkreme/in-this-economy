/**
 * Vercel Serverless Function: /api/event
 * Lightweight guarded narrative framing using Gemini 3.5 Flash-Lite (structured JSON output).
 *
 * Three Guardrails:
 * 1) Deterministic Financial Math: All Rupiah amounts from the base scene are verified verbatim;
 *    if the model alters or drops any Rp figure, it falls back to the validated scenario library.
 * 2) Predefined Scenario Library: Choices, outcomes, and shock branches are strictly deterministic;
 *    this endpoint ONLY refreshes the 1-2 sentence opening narration on select everyday turns.
 * 3) Anti-Endorsement Output Filter: Rejects any loan/gambling promotion or instructions.
 *
 * Free-Plan Quota Protection: Client caps calls to at most 2 everyday scenes per playthrough
 * with session caching and strict timeout fallback.
 */
const GEMINI_MODEL = 'gemini-3.5-flash-lite'

function extractCurrencyTokens(text: string): string[] {
  const matches = text.match(/Rp\s?[\d.,]+(?:\s?(?:rb|jt|k|ribu|juta))?/gi) ?? []
  return matches.map((m) => m.replace(/\s+/g, '').toLowerCase())
}

function preservesAllNumbers(baseText: string, candidateText: string): boolean {
  const baseTokens = extractCurrencyTokens(baseText)
  if (baseTokens.length === 0) return true
  const normalizedCandidate = candidateText.replace(/\s+/g, '').toLowerCase()
  return baseTokens.every((tok) => normalizedCandidate.includes(tok))
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(200).json({ opening: null, mode: 'validated_library_fallback' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const isEn = body?.language === 'en'
    const baseOpening: string = typeof body?.baseOpening === 'string' ? body.baseOpening.trim() : ''
    if (!baseOpening || baseOpening.length > 600) {
      return res.status(200).json({ opening: null, mode: 'validated_library_fallback' })
    }

    const prompt = isEn
      ? `You are a narrative writer for a realistic Indonesian university student financial life simulation game ("In This Economy").
Lightly rephrase the opening narration below so it feels fresh and tailored to this student's situation, while keeping the exact same event, tone, and facts:
- Base narration: ${baseOpening}
- Student profile: ${body.personaName || 'University Student'} (${body.living === 'ortu' ? 'lives with parents' : 'dorm/kost'}, major: ${body.major || 'general'})
- Current state: Month ${body.month || 1}, balance Rp${body.balance ?? 0}, debt Rp${body.debt ?? 0}, stress ${body.stress ?? 0}%

STRICT RULES:
- Maximum 2 concise, natural sentences in first-person ("I") or direct scene voice matching the base narration.
- Keep EVERY Rupiah amount (e.g., Rp15.000, Rp45rb) EXACTLY identical to the base narration. Do not invent new prices or choices.
- Never promote, recommend, or explain how to use online loans or gambling.
- Reply ONLY in valid JSON: {"opening":"..."}`
      : `Kamu adalah penulis narasi untuk game simulasi literasi keuangan mahasiswa Indonesia ("In This Economy").
Tulis ulang sedikit narasi pembuka berikut agar terasa segar dan relevan dengan kondisi mahasiswa ini, tanpa mengubah inti kejadian, nada cerita, maupun faktanya:
- Narasi dasar: ${baseOpening}
- Profil pemain: ${body.personaName || 'Mahasiswa'} (${body.living === 'ortu' ? 'tinggal bersama orang tua' : 'anak kos'}, jurusan: ${body.major || 'umum'})
- Kondisi saat ini: Bulan ke-${body.month || 1}, saldo Rp${body.balance ?? 0}, utang Rp${body.debt ?? 0}, stres ${body.stress ?? 0}%

ATURAN WAJIB:
- Maksimal 2 kalimat natural ala mahasiswa Indonesia dengan sudut pandang yang sama seperti narasi dasar.
- Pertahankan SEMUA nominal Rupiah (mis. Rp15.000, Rp45rb) SAMA PERSIS dengan narasi dasar. Jangan mengarang harga atau opsi baru.
- Jangan pernah mempromosikan, menganjurkan, atau menjelaskan cara memakai pinjol/judol.
- Jawab HANYA dalam JSON valid: {"opening":"..."}`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 160,
            responseMimeType: 'application/json',
          },
        }),
      }
    )

    if (!response.ok) {
      return res.status(200).json({ opening: null, mode: 'validated_library_fallback' })
    }

    const data = await response.json()
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? ''
    const parsed = JSON.parse(rawText)
    const opening = typeof parsed?.opening === 'string' ? parsed.opening.trim() : ''

    const unsafePattern = /cara daftar|link slot|pasti menang|rekomendasi pinjol|download pinjol|how to bet|guaranteed win/i
    if (
      opening.length >= 20 &&
      opening.length <= 360 &&
      preservesAllNumbers(baseOpening, opening) &&
      !unsafePattern.test(opening)
    ) {
      return res.status(200).json({
        opening,
        model: GEMINI_MODEL,
        mode: 'gemini_structured',
      })
    }

    return res.status(200).json({ opening: null, mode: 'filtered_fallback' })
  } catch {
    return res.status(200).json({ opening: null, mode: 'validated_library_fallback' })
  }
}
