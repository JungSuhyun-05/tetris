from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path
from threading import Lock

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parents[1]
SCORES_FILE = PROJECT_DIR / "data" / "scores.json"
_score_lock = Lock()

app = FastAPI(title="Tetris")
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")


class ScoreSubmission(BaseModel):
    name: str = Field(min_length=1, max_length=12)
    score: int = Field(ge=0, strict=True)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value or len(value) > 12:
            raise ValueError("name must contain 1 to 12 non-space characters")
        return value


def read_scores() -> list[dict[str, int | str]]:
    try:
        with SCORES_FILE.open(encoding="utf-8") as file:
            raw = json.load(file)
        if not isinstance(raw, list):
            return []
        valid = [
            {"name": row["name"], "score": row["score"]}
            for row in raw
            if isinstance(row, dict)
            and isinstance(row.get("name"), str)
            and isinstance(row.get("score"), int)
            and row["score"] >= 0
        ]
        return sorted(valid, key=lambda row: row["score"], reverse=True)[:10]
    except (OSError, json.JSONDecodeError):
        return []


def save_scores(scores: list[dict[str, int | str]]) -> None:
    SCORES_FILE.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(dir=SCORES_FILE.parent, prefix="scores-", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(scores, file, ensure_ascii=False, indent=2)
        os.replace(temp_name, SCORES_FILE)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


@app.get("/")
def home() -> FileResponse:
    return FileResponse(BASE_DIR / "static" / "index.html")


@app.get("/api/scores")
def get_scores() -> list[dict[str, int | str]]:
    with _score_lock:
        return read_scores()


@app.post("/api/scores", status_code=201)
def post_score(submission: ScoreSubmission) -> dict[str, int | str]:
    with _score_lock:
        scores = read_scores()
        saved = {"name": submission.name, "score": submission.score}
        scores.append(saved)
        scores.sort(key=lambda row: row["score"], reverse=True)
        save_scores(scores[:10])
        return saved


def run() -> None:
    import uvicorn

    # Loopback binding makes the game available only on this computer.
    uvicorn.run("tetris.main:app", host="127.0.0.1", port=8000)
