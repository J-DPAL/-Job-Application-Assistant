"""Data models for the application."""

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from . import db


class User(db.Model):
    """User account model."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    # JSONB stores flexible profile metadata without rigid schema constraints.
    # Expected structure includes (all optional):
    # - name, email, skills, experience
    # - phone_number, location (string or { city, country })
    # - linkedin_url, portfolio_url, github_url
    # - work_authorization, years_of_experience, preferred_roles[]
    # - education[] { degree, institution, year }
    # - work_experience[] { company, title, dates, description }
    profile_json = Column(JSONB, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    applications = relationship("Application", back_populates="user", cascade="all, delete-orphan")
    resume_analyses = relationship(
        "ResumeAnalysis", back_populates="user", cascade="all, delete-orphan"
    )
    auth = relationship(
        "UserAuth", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class Application(db.Model):
    """Job application tracking model."""

    __tablename__ = "applications"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    company = Column(String(200), nullable=False)
    role = Column(String(200), nullable=False)
    status = Column(String(50), nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    user = relationship("User", back_populates="applications")


class ResumeAnalysis(db.Model):
    """Stores AI analysis results for a resume vs job description."""

    __tablename__ = "resume_analyses"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    job_description = Column(Text, nullable=False)
    # JSONB stores structured AI output for flexible analysis results.
    result_json = Column(JSONB, nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    user = relationship("User", back_populates="resume_analyses")


class AICallLog(db.Model):
    """Tracks AI usage metrics without storing prompt content."""

    __tablename__ = "ai_call_logs"

    id = Column(Integer, primary_key=True)
    agent = Column(String(80), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    success = Column(Boolean, nullable=False, default=False)
    retries = Column(Integer, nullable=False, default=0)
    duration_ms = Column(Integer, nullable=False, default=0)
    feedback = Column(String(10), nullable=True)
    feedback_comment = Column(Text, nullable=True)
    feedback_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)


class UserAuth(db.Model):
    """Authentication model for users."""

    __tablename__ = "user_auth"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    user = relationship("User", back_populates="auth")
