"""TRUST DANCE storage models. Every table must be listed in get_all_schemas()."""
from datetime import datetime
from typing import Any

from sqlalchemy import Column, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel


class User(SQLModel, table=True):
    __tablename__ = 'users'
    id: int | None = Field(default=None, primary_key=True)
    username: str = Field(max_length=40)
    # Lower-cased copy keeps usernames unique regardless of letter case.
    username_key: str = Field(max_length=40, unique=True)
    email: str = Field(max_length=254, unique=True)
    password_hash: str = Field(max_length=100)
    name: str = Field(max_length=80)
    phone: str = Field(default='', max_length=32)
    created_at: datetime


class Subscription(SQLModel, table=True):
    __tablename__ = 'subscriptions'
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(sa_column=Column(Integer, ForeignKey('users.id', ondelete='CASCADE'),
                                          nullable=False, unique=True))
    plan: str = Field(max_length=20)
    account_type: str = Field(max_length=20)
    price: int
    started_at: datetime
    expires_at: datetime


class Project(SQLModel, table=True):
    __tablename__ = 'projects'
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(sa_column=Column(Integer, ForeignKey('users.id', ondelete='CASCADE'),
                                          nullable=False, index=True))
    name: str = Field(max_length=120)
    # Scene, actors, timeline, note and history of the editor as one document.
    data: dict[str, Any] = Field(sa_type=JSONB)
    created_at: datetime
    updated_at: datetime


class Review(SQLModel, table=True):
    __tablename__ = 'reviews'
    id: int | None = Field(default=None, primary_key=True)
    # Seeded reviews have no account; an account removal keeps the published text.
    user_id: int | None = Field(default=None, sa_column=Column(
        Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True))
    author_name: str = Field(max_length=80)
    author_role: str = Field(default='', max_length=60)
    text: str = Field(max_length=1000)
    created_at: datetime


metadata = SQLModel.metadata


def get_all_schemas():
    return {'users': User, 'subscriptions': Subscription, 'projects': Project, 'reviews': Review}
