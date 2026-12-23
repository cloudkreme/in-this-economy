/**
 * Vercel Serverless Function: /api/event
 * Dynamically re-frames everyday scenario narration using Gemini (structured JSON output)
 * while keeping financial math and choice outcomes strictly deterministic on the client.
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(200).json({ title: null, body: null, mode: 'validated_library_fallback' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const prompt = `Kamu adalah penulis skenario game simulasi literasi keuangan mahasiswa Indonesia.
Tulis ulang judul (maks 8 kata) dan deskripsi situasi (maks 2 kalimat natural ala mahasiswa Indonesia) berdasarkan konteks berikut:
- Judul dasar: ${body.baseTitle}
- Situasi dasar: ${body.baseBody}
- Persona pemain: ${body.personaName}
- Bulan ke-${body.month}, sisa saldo Rp${body.balance}, utang Rp${body.debt}

ATURAN WAJIB:
- Pertahankan nominal Rupiah yang sama persis dengan situasi dasar.
- Jangan pernah mempromosikan, menganjurkan, atau memberi cara menggunakan pinjol/judol.
- Jawab HANYA dalam JSON valid: {"title":"...","body":"..."}`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 160,
            responseMimeType: 'application/json',
          },
        }),
      }
    )

    if (!response.ok) {
      return res.status(200).json({ title: null, body: null, mode: 'validated_library_fallback' })
    }

    const data = await response.json()
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? ''
    const parsed = JSON.parse(rawText)

    if (
      typeof parsed?.title === 'string' &&
      typeof parsed?.body === 'string' &&
      !/cara daftar|link slot|pasti menang|rekomendasi pinjol/i.test(parsed.body)
    ) {
      return res.status(200).json({
        title: parsed.title,
        body: parsed.body,
        mode: 'gemini_structured',
      })
    }

    return res.status(200).json({ title: null, body: null, mode: 'filtered_fallback' })
  } catch {
    return res.status(200).json({ title: null, body: null, mode: 'validated_library_fallback' })
  }
}
