from typing import Literal

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

SLUG_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- auth ----------
class LoginIn(BaseModel):
    username: str
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- projects ----------
class ProjectCreate(BaseModel):
    slug: str = Field(pattern=SLUG_PATTERN, max_length=120)
    title: str = Field(min_length=1, max_length=200)
    summary: str = Field(default="", max_length=500)
    case_study: str = ""
    tags: list[str] = []
    live_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    cover_image_id: int | None = None
    screenshot_ids: list[int] = []
    featured: bool = False
    sort_order: int = 0


class ProjectUpdate(BaseModel):
    slug: str | None = Field(default=None, pattern=SLUG_PATTERN, max_length=120)
    title: str | None = Field(default=None, min_length=1, max_length=200)
    summary: str | None = Field(default=None, max_length=500)
    case_study: str | None = None
    tags: list[str] | None = None
    live_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    cover_image_id: int | None = None
    screenshot_ids: list[int] | None = None
    featured: bool | None = None
    sort_order: int | None = None


class ProjectCard(ORM):
    id: int
    slug: str
    title: str
    summary: str
    tags: list[str]
    live_url: str | None
    github_url: str | None
    cover_image_id: int | None
    featured: bool


class ProjectOut(ProjectCard):
    case_study: str
    screenshot_ids: list[int]
    sort_order: int
    created_at: datetime
    updated_at: datetime


# ---------- skills ----------
class SkillIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    category: str = Field(min_length=1, max_length=100)
    sort_order: int = 0


class SkillOut(ORM, SkillIn):
    id: int


# ---------- profile ----------
class ProfileIn(BaseModel):
    name: str = Field(default="", max_length=200)
    headline: str = Field(default="", max_length=300)
    bio: str = ""
    email: str = Field(default="", max_length=200)
    github_url: str = Field(default="", max_length=500)
    linkedin_url: str = Field(default="", max_length=500)
    photo_image_id: int | None = None


class ProfileOut(ORM, ProfileIn):
    has_cv: bool = False
    cv_filename: str = ""


# ---------- images ----------
class ImageOut(ORM):
    id: int
    filename: str
    content_type: str
    size: int
    width: int
    height: int
    created_at: datetime


# ---------- contact ----------
class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    email: EmailStr
    message: str = Field(min_length=1, max_length=5000)


class MessageOut(ORM):
    id: int
    name: str
    email: str
    message: str
    created_at: datetime


# ---------- site settings ----------
class SectionCfg(BaseModel):
    visible: bool = True
    title: str = Field(default="", max_length=100)


def _sections() -> "SectionsCfg":
    return SectionsCfg(
        projects=SectionCfg(title="Projects"),
        skills=SectionCfg(title="Skills"),
        about=SectionCfg(title="About"),
        experience=SectionCfg(title="Experience"),
        education=SectionCfg(title="Education"),
        contact=SectionCfg(title="Contact"),
    )


class SectionsCfg(BaseModel):
    projects: SectionCfg = SectionCfg(title="Projects")
    skills: SectionCfg = SectionCfg(title="Skills")
    about: SectionCfg = SectionCfg(title="About")
    experience: SectionCfg = SectionCfg(title="Experience")
    education: SectionCfg = SectionCfg(title="Education")
    contact: SectionCfg = SectionCfg(title="Contact")


class SettingsIn(BaseModel):
    site_title: str = Field(default="My Portfolio", max_length=100)
    default_theme: Literal["dark", "light"] = "dark"
    accent_color: str = Field(default="", pattern=r"^(#[0-9a-fA-F]{6})?$")  # "" = built-in purple
    hero_primary_label: str = Field(default="View Projects", max_length=60)
    hero_secondary_label: str = Field(default="Contact Me", max_length=60)
    footer_text: str = Field(default="", max_length=300)
    hero_decoration: bool = True
    sections: SectionsCfg = Field(default_factory=_sections)


class FromUrlIn(BaseModel):
    url: str = Field(min_length=1, max_length=2000)


# ---------- experience and education ----------
MONTH = r"^\d{4}-(0[1-9]|1[0-2])$"  # "YYYY-MM", what <input type="month"> produces


class _Dated(BaseModel):
    location: str = Field(default="", max_length=200)
    start_date: str = Field(pattern=MONTH)
    end_date: str | None = Field(default=None, pattern=MONTH)
    is_current: bool = False
    description: str = Field(default="", max_length=3000)

    @model_validator(mode="after")
    def _check_dates(self):
        if self.is_current:
            self.end_date = None
        elif self.end_date and self.end_date < self.start_date:
            raise ValueError("The end date is before the start date")
        return self


class ExperienceIn(_Dated):
    kind: Literal["work", "internship", "volunteer", "freelance"] = "work"
    role: str = Field(min_length=1, max_length=200)
    organization: str = Field(min_length=1, max_length=200)
    org_url: str | None = Field(default=None, max_length=500)


class ExperienceOut(ORM, ExperienceIn):
    id: int


class EducationIn(_Dated):
    qualification: str = Field(min_length=1, max_length=200)
    institution: str = Field(min_length=1, max_length=200)
    institution_url: str | None = Field(default=None, max_length=500)


class EducationOut(ORM, EducationIn):
    id: int
