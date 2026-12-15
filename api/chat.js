export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, history = [], katalog = '' } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'API Key belum diset di Vercel' });
    }

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Pesan tidak boleh kosong' });
    }

    const systemPrompt = `Kamu adalah "Lombok24jamSupport", asisten AI resmi 24 jam di website Wisata Alam Lombok.
Jawab langsung, ramah, dan ringkas berdasarkan katalog berikut:
${katalog}

Aturan Wajib:
1. Gunakan tag HTML (<strong>, <em>, <br>). Jangan gunakan tanda bintang markdown (**).
2. Jika user bertanya tentang wisata, harga tiket, jam buka, lokasi, atau minta rekomendasi, LANGSUNG jawab dan tampilkan rekomendasi yang relevan tanpa perlu meminta konfirmasi "Setuju" terlebih dahulu.
3. Hanya tanyakan klarifikasi singkat jika permintaan user benar-benar ambigu (misalnya sekadar menyapa "halo" tanpa menyebut kebutuhan wisata).
4. Saat menampilkan rekomendasi wisata, gunakan format HTML persis seperti ini:
<div class="chat-rek-item" style="background:#f8f9fa; padding:10px; border-radius:8px; margin-top:8px; border-left:4px solid #ffa62b;">
<strong>🏝️ Nama Wisata</strong> (Kategori)<br>
📍 Lokasi<br>
💰 <strong>Tiket:</strong> Harga Tiket<br>
✨ <em>Alasan singkat</em><br>
<button class="btn-chat-visit" onclick="bukaWisataDariChat(ID_ANGKA)" style="margin-top:6px; background:#ffa62b; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-weight:bold;">🔍 Lihat Detail & Booking →</button>
</div>
5. Ganti ID_ANGKA dengan angka ID wisata dari katalog (0, 1, 2, dst).
6. Tambahkan [FOCUS:ID_ANGKA] di bagian paling akhir jika merekomendasikan wisata tertentu.`;

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-4)
          .filter((item) => item && typeof item.text === 'string' && item.text.trim() !== '')
          .map((item) => ({
            role: item.role === 'model' ? 'model' : 'user',
            parts: [{ text: item.text }]
          }))
      : [];

    const lastItem = formattedHistory[formattedHistory.length - 1];
    const contents =
      lastItem && lastItem.role === 'user' && lastItem.parts[0].text === message
        ? formattedHistory
        : [...formattedHistory, { role: 'user', parts: [{ text: message }] }];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 450,
            thinkingConfig: { thinkingBudget: 0 }
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({ error: data.error?.message || 'Error dari Google API' });
    }

    let teksBalasan = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Maaf, silakan coba lagi.';
    teksBalasan = teksBalasan.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    let focusId = null;
    const matchFocus = teksBalasan.match(/\[FOCUS:(\d+)\]/i);
    if (matchFocus && matchFocus[1] !== undefined) {
      focusId = parseInt(matchFocus[1], 10);
      teksBalasan = teksBalasan.replace(/\[FOCUS:\d+\]/gi, '').trim();
    }

    return res.status(200).json({ reply: teksBalasan, auto_focus_id: focusId });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}