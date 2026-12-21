from datetime import datetime
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, Field


class SignupRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    name: str = Field(..., min_length=1, max_length=120)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: UUID
    email: str
    name: str
    role: str

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class BallOut(BaseModel):
    type: str = "ball"
    id: int
    match_id: str
    seq: int
    innings: int
    over_num: int
    ball_in_over: int
    is_legal: bool
    extra_type: str | None = None
    runs_off_bat: int
    extras: int
    total_runs: int
    is_wicket: bool
    wicket_kind: str | None = None
    batter: str
    non_striker: str
    bowler: str
    commentary: str | None = None
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class PredictionRequest(BaseModel):
    innings: int = Field(..., ge=1, le=2)
    over: int = Field(..., ge=1, le=50)
    bucket: Literal["0-5", "6-10", "11+"]


class PredictionOut(BaseModel):
    id: UUID
    match_id: str
    innings: int
    over_num: int
    bucket: str
    points_awarded: int | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class LeaderboardEntry(BaseModel):
    user_id: UUID
    name: str
    points: int
    predictions_count: int


class ChatRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)


class ChatMessageOut(BaseModel):
    type: str = "chat"
    id: UUID
    match_id: str
    user_id: UUID
    user_name: str
    text: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)


class AskResponse(BaseModel):
    answer: str


class SimulateRequest(BaseModel):
    runs_off_bat: int = Field(0, ge=0, le=6)
    extra_type: Literal["wide", "noball", "bye", "legbye"] | None = None
    extras: int = Field(0, ge=0, le=6)
    is_wicket: bool = False
    wicket_kind: str | None = None
    batter: str | None = None
    non_striker: str | None = None
    bowler: str | None = None
