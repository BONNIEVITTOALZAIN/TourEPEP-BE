import OpenAI from 'openai';
import { logger } from '../utils/logger.js';

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

/**
 * Analyze a Free Fire match screenshot using AI Vision to detect all teams
 * @param {Buffer} imageBuffer - Image file buffer
 * @param {string} mimeType - Image MIME type
 * @param {Array<{id: string, name: string}>} teamsList - List of registered teams
 * @returns {Promise<Array<{team_id: string, placement: number, kills: number, confidence: number}>>}
 */
export async function analyzeScreenshot(imageBuffer, mimeType, teamsList) {
  try {
    const base64Image = imageBuffer.toString('base64');
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    const model = process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-001';

    const VISION_PROMPT = `Anda adalah ahli turnamen esports Free Fire.
Analisa screenshot tabel hasil pertandingan (scoreboard) Free Fire ini.

Berikut adalah daftar tim yang terdaftar di turnamen (dalam format JSON):
${JSON.stringify(teamsList, null, 2)}

Tugas Anda:
1. Baca semua baris pada tabel hasil pertandingan.
2. Cari nama tim pada gambar, dan cocokkan dengan daftar tim yang terdaftar di atas. Lakukan pencocokan sebaik mungkin (fuzzy match/kemiripan teks).
3. Untuk setiap tim yang berhasil dicocokkan, ambil data:
   - placement: Peringkat/posisi tim tersebut (angka 1, 2, 3, dst).
   - kills: Total kill yang didapatkan tim tersebut (angka).
   - team_id: ID tim dari daftar yang terdaftar yang cocok dengan nama di gambar.

Kembalikan HANYA JSON array valid dengan format seperti ini:
[
  {
    "team_id": "uuid-dari-tim",
    "placement": 1,
    "kills": 12,
    "confidence": 95
  }
]

Catatan:
- Pastikan team_id benar-benar persis seperti di daftar.
- Confidence adalah tingkat kepercayaan Anda (0-100) terhadap kecocokan nama dan angka yang dibaca.
- Hanya sertakan tim yang Anda temukan di gambar dan cocok dengan daftar.
- Jangan berikan teks apapun selain JSON array tersebut.`;

    logger.info('Sending image to AI Vision for multi-team detection', { model, mimeType, sizeKB: Math.round(imageBuffer.length / 1024) });

    const response = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: VISION_PROMPT },
            {
              type: 'image_url',
              image_url: { url: dataUrl },
            },
          ],
        },
      ],
      max_tokens: 1000,
      temperature: 0.1,
    });

    const content = response.choices[0]?.message?.content?.trim();
    logger.info('AI Vision raw response', { content });

    if (!content) {
      throw new Error('AI Vision tidak mengembalikan respons');
    }

    // Extract JSON array from response
    let jsonStr = content;
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }
    
    // In case it's not wrapped in markdown but has text around it
    const arrayStart = jsonStr.indexOf('[');
    const arrayEnd = jsonStr.lastIndexOf(']') + 1;
    if (arrayStart >= 0 && arrayEnd > arrayStart) {
      jsonStr = jsonStr.substring(arrayStart, arrayEnd);
    }

    const results = JSON.parse(jsonStr);

    if (!Array.isArray(results)) {
      throw new Error('AI tidak mengembalikan format array');
    }

    return results.map(r => ({
      team_id: r.team_id,
      placement: typeof r.placement === 'number' ? r.placement : parseInt(r.placement) || 0,
      kills: typeof r.kills === 'number' ? r.kills : parseInt(r.kills) || 0,
      confidence: typeof r.confidence === 'number' ? r.confidence : parseInt(r.confidence) || 0,
    })).filter(r => r.team_id && r.placement > 0);
  } catch (error) {
    logger.error('AI Vision analysis failed', { error: error.message });
    throw new Error(`Gagal menganalisis screenshot: ${error.message}`);
  }
}
