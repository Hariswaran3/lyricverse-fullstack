import io
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from google import genai
from gtts import gTTS
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="LyricVerse GenAI Service", version="1.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None
MODELS = ["gemini-2.5-flash-lite", "gemini-2.5-flash"]


class TranslateRequest(BaseModel):
    lyrics: str
    target_language: str


class LyricsRequest(BaseModel):
    lyrics: str
    song_title: str = ""
    artist: str = ""


def generate_content(prompt: str) -> str:
    if not client:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in fastapi-service/.env"
        )
    last_err = None
    for model_id in MODELS:
        try:
            response = client.models.generate_content(
                model=model_id,
                contents=prompt,
            )
            return response.text
        except Exception as e:
            last_err = e
            print(f"[Gemini {model_id} error]: {repr(e)}")
    raise HTTPException(status_code=500, detail=f"Gemini API error: {str(last_err)}")


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "LyricVerse FastAPI"}


@app.post("/api/ai/translate")
def translate_lyrics(req: TranslateRequest):
    prompt = (
        f"Translate the following song lyrics into {req.target_language}. "
        f"Preserve the poetic tone, rhythm, and emotional nuance as much as possible. "
        f"Return only the translated lyrics without extra commentary:\n\n{req.lyrics}"
    )
    return {"translation": generate_content(prompt), "target_language": req.target_language}


@app.post("/api/ai/explain")
def explain_lyrics(req: LyricsRequest):
    context = f" for '{req.song_title}' by {req.artist}" if req.song_title else ""
    prompt = (
        f"Provide a clear, insightful explanation of the themes, metaphors, and meaning "
        f"behind these song lyrics{context}. Break it down cleanly into Overall Meaning "
        f"and Key Lines/Metaphors:\n\n{req.lyrics}"
    )
    return {"explanation": generate_content(prompt)}


@app.post("/api/ai/mood")
def analyze_mood(req: LyricsRequest):
    prompt = (
        f"Analyze the emotional mood, tone, and vibe of these song lyrics. "
        f"Provide: 1) Primary Mood (1-3 words), 2) Emotional Breakdown, and 3) Suggested Listening Setting:\n\n{req.lyrics}"
    )
    return {"mood_analysis": generate_content(prompt)}


@app.post("/api/ai/transliterate")
def transliterate_lyrics(req: LyricsRequest):
    prompt = (
        f"Transliterate the following song lyrics into phonetic English (Roman script) "
        f"so someone who cannot read the native script can sing along accurately. "
        f"Keep line breaks identical to the original and return only the transliterated lyrics:\n\n{req.lyrics}"
    )
    return {"transliteration": generate_content(prompt)}


@app.post("/api/ai/vocal-coach")
def vocal_coach(req: LyricsRequest):
    has_lyrics = req.lyrics and "not found automatically" not in req.lyrics.lower() and len(req.lyrics.strip()) > 25
    source_text = f"Lyrics provided:\n{req.lyrics}" if has_lyrics else f"Song: '{req.song_title}' by '{req.artist}'"

    prompt = (
        f"Act as an expert Carnatic & Tamil/Indian film vocal coach teaching a student how to sing and pronounce "
        f"'{req.song_title}' by '{req.artist}'.\n\n{source_text}\n\n"
        f"Provide a clear, practical singing lesson with:\n"
        f"1. **Pallavi (பல்லவி) — Line-by-Line Singing & Pronunciation**:\n"
        f"   - Give the Pallavi lines in native script AND syllable-by-syllable phonetic English (highlight retroflex sounds like 'zh' for ழ, 'll' for ள, 'nn' for ண, and CAPS for stressed beats).\n"
        f"   - Show breath pauses (`|`) and stretched notes (`aa~`).\n"
        f"   - Explain the melody contour (where pitch rises, drops, or uses gamakam/glide).\n"
        f"2. **Saranam / Charanam (சரணம்) — Verse Transition & Pronunciation**:\n"
        f"   - Break down how the Saranam starts (usually on a higher swara/pitch), key pronunciation traps, and rhythm delivery.\n"
        f"3. **2-Minute Vocal Warm-Up**: Quick Sa-Pa-Sa / humming tip to nail the Pallavi."
    )
    return {"coaching": generate_content(prompt)}


@app.post("/api/ai/sing-tamil")
def sing_tamil_pallavi(req: LyricsRequest):
    has_lyrics = req.lyrics and "not found automatically" not in req.lyrics.lower() and len(req.lyrics.strip()) > 20
    fallback_lines = (
        "\n".join([l.strip() for l in req.lyrics.splitlines() if l.strip()][:5])
        if has_lyrics
        else f"{req.song_title}, {req.artist}"
    )

    tamil_melodic_text = fallback_lines
    try:
        source_text = req.lyrics if has_lyrics else f"Song: {req.song_title} by {req.artist}"
        prompt = (
            f"Provide ONLY the 4-6 lines of the Tamil Pallavi (பல்லவி) for '{req.song_title}' by '{req.artist}'.\n"
            f"Source:\n{source_text}\n\n"
            f"Write it strictly in Tamil script (தமிழ் எழுத்துக்கள்) with commas and ellipses (...) between phrases "
            f"so a Tamil voice synthesizer pronounces it with song-like melody and rhythm. "
            f"Return ONLY the Tamil lines, no headings or English."
        )
        tamil_melodic_text = generate_content(prompt).strip()
    except Exception as e:
        print(f"[sing-tamil fallback to direct text]: {e}")

    try:
        tts = gTTS(text=tamil_melodic_text, lang="ta", slow=False)
        mp3_fp = io.BytesIO()
        tts.write_to_fp(mp3_fp)
        mp3_fp.seek(0)
        return StreamingResponse(mp3_fp, media_type="audio/mpeg")
    except Exception as e:
        print(f"[gTTS error]: {repr(e)}")
        raise HTTPException(status_code=500, detail=f"gTTS audio error: {str(e)}")
