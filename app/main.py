# app/main.py
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
from pypdf import PdfReader
import io
import re
import math

app = FastAPI(title="Resume ATS Backend (Improved)")

# Allow Next.js dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Basic lists for detection (expand as you like)
COMMON_SKILLS = [
    "python","java","c++","c","sql","fastapi","flask","django",
    "pytorch","tensorflow","keras","scikit-learn","sklearn","pandas","numpy","opencv",
    "docker","kubernetes","aws","gcp","azure","rest","api","react","nextjs","typescript",
    "git","gitlab","github","linux"
]

DEGREE_KEYWORDS = [
    "b.tech", "btech", "bachelor", "bachelor of", "m.tech", "mtech", "master", "msc", "b.sc", "bsc", "b.e", "b.e.", "phd", "m.sc"
]

def extract_text_from_pdf_file(file_bytes: bytes) -> str:
    try:
        reader = PdfReader(io.BytesIO(file_bytes))
        text_pages = []
        for p in reader.pages:
            text = p.extract_text()
            if text:
                text_pages.append(text)
        return "\n\n".join(text_pages).strip()
    except Exception as e:
        raise

def simple_parse_resume(text: str) -> Dict[str, Any]:
    lower = text.lower()
    # skills detected (present in the resume)
    skills = []
    for s in COMMON_SKILLS:
        if re.search(r"\b" + re.escape(s) + r"\b", lower):
            skills.append(s)

    # experience heuristics: lines with verbs and length > 30
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    experience = []
    for l in lines:
        if len(l) > 30 and re.search(r"(develop|built|created|designed|worked|implemented|lead|managed|improved|developed|engineer|develops|designs|implemented)", l.lower()):
            experience.append(l)

    # education heuristics: look for degree keywords and common year patterns
    education = []
    for l in lines:
        for deg in DEGREE_KEYWORDS:
            if deg in l.lower():
                education.append(l)
                break
        # detect "2021-2025" or "2019 | 2021" or "2019-21"
        if re.search(r"\b(19|20)\d{2}\b", l) and len(l) < 120:
            if "uni" in l.lower() or "college" in l.lower() or "btech" in l.lower() or "bachelor" in l.lower():
                if l not in education:
                    education.append(l)

    # fallback: empty lists remain empty
    return {
        "skills": skills,
        "experience": experience,
        "education": education,
        "raw": text,
    }

def compute_score(parsed: Dict[str, Any], job_text: str) -> Dict[str, Any]:
    jlower = job_text.lower()
    # keywords from JD
    jd_words = re.findall(r"\b[a-zA-Z0-9\-\+\.]+\b", jlower)
    jd_words = [w for w in jd_words if len(w) > 1]

    # unique keywords to match
    jd_set = set(jd_words)

    # skill match: fraction of JD-known skills found
    jd_skills = [s for s in COMMON_SKILLS if s in jd_set]
    matched_skills = [s for s in parsed["skills"] if s in jd_skills]
    skill_score = (len(matched_skills) / max(1, len(jd_skills))) if jd_skills else 0

    # keyword overlap (simple)
    raw_lower = parsed["raw"].lower()
    matched_keywords = sum(1 for w in jd_words if re.search(r"\b" + re.escape(w) + r"\b", raw_lower))
    keyword_score = matched_keywords / max(1, len(jd_words))

    # experience presence (if resume includes any experience lines)
    experience_score = 1.0 if parsed["experience"] else 0.0

    # education presence
    education_score = 1.0 if parsed["education"] else 0.0

    # Weighted aggregate
    total = (0.40 * skill_score) + (0.35 * keyword_score) + (0.15 * experience_score) + (0.10 * education_score)
    total_pct = round(total * 100)

    # suggestions: rule based
    suggestions = []
    if total_pct < 60:
        suggestions.append("Add job-specific keywords from the JD to your summary/skills bullets.")
    if not parsed["education"]:
        suggestions.append("Add degree and institution lines under Education (year & degree help ATS).")
    if not parsed["experience"]:
        suggestions.append("Add concise experience bullets with metrics (numbers, % improvements).")
    if len(parsed["skills"]) < 5:
        suggestions.append("List important tools/frameworks you used on projects (e.g., FastAPI, Docker).")
    # Suggest missing JD skills
    missing = [s for s in jd_skills if s not in parsed["skills"]]
    if missing:
        suggestions.append("Keywords from JD not found in resume: " + ", ".join(missing[:8]))

    return {
        "total_score": total_pct,
        "skill_score": round(skill_score * 100),
        "keyword_score": round(keyword_score * 100),
        "experience_score": round(experience_score * 100),
        "education_score": round(education_score * 100),
        "suggestions": suggestions,
    }

class AnalyzeResponse(BaseModel):
    parsed: Dict[str, Any]
    scores: Dict[str, Any]

@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_endpoint(job_text: str = Form(...), file: UploadFile = File(...)):
    # Only accept pdf or txt
    name = file.filename.lower()
    if not (name.endswith(".pdf") or name.endswith(".txt")):
        raise HTTPException(status_code=400, detail="Only PDF or TXT accepted.")

    # read bytes
    file_bytes = await file.read()

    if name.endswith(".txt"):
        try:
            text = file_bytes.decode("utf-8", errors="ignore")
        except:
            text = str(file_bytes)
    else:
        try:
            text = extract_text_from_pdf_file(file_bytes)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to read PDF file: {e}")

    if not text or len(text.strip()) == 0:
        raise HTTPException(status_code=400, detail="No text extracted from the uploaded file.")

    parsed = simple_parse_resume(text)
    scores = compute_score(parsed, job_text or "")

    return {"parsed": parsed, "scores": scores}