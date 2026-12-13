"""Accounts, subscriptions, editor projects and reviews; seed published reviews."""
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = '0002_trustdans'
down_revision = '0001_empty'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('username', sa.String(40), nullable=False),
        sa.Column('username_key', sa.String(40), nullable=False, unique=True),
        sa.Column('email', sa.String(254), nullable=False, unique=True),
        sa.Column('password_hash', sa.String(100), nullable=False),
        sa.Column('name', sa.String(80), nullable=False),
        sa.Column('phone', sa.String(32), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        'subscriptions',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'),
                  nullable=False, unique=True),
        sa.Column('plan', sa.String(20), nullable=False),
        sa.Column('account_type', sa.String(20), nullable=False),
        sa.Column('price', sa.Integer(), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        'projects',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('name', sa.String(120), nullable=False),
        sa.Column('data', postgresql.JSONB(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_projects_user_id', 'projects', ['user_id'])
    reviews = op.create_table(
        'reviews',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('author_name', sa.String(80), nullable=False),
        sa.Column('author_role', sa.String(60), nullable=False),
        sa.Column('text', sa.String(1000), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
    )
    seeded = datetime(2026, 11, 1, tzinfo=timezone.utc)
    op.bulk_insert(reviews, [
        {'author_name': 'Дарья', 'author_role': 'Педагог-хореограф', 'created_at': seeded,
         'text': 'Хорошая идея для подготовки к выступлениям. Визуализация делает обсуждение постановки нагляднее.'},
        {'author_name': 'Илья', 'author_role': 'Танцор', 'created_at': seeded,
         'text': 'Быстро разобрался с редактором. Особенно удобно видеть траектории и расположение каждого участника.'},
        {'author_name': 'Мария', 'author_role': 'Руководитель студии', 'created_at': seeded,
         'text': 'Можно показать идею команде ещё до репетиции. Это помогает всем одинаково представить рисунок танца.'},
        {'author_name': 'Алёна', 'author_role': 'Хореограф', 'created_at': seeded,
         'text': 'Приложение удобное и понятное в использовании. Очень нравится, обязательно буду пользоваться дальше.'},
    ])


def downgrade():
    raise RuntimeError('Destructive downgrade requires an explicit reviewed data migration')
