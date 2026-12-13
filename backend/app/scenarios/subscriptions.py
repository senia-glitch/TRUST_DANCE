"""Subscriptions artifact: tariff catalog, trial period and demo checkout without payment."""
from datetime import datetime, timedelta, timezone
from typing import Literal

from core import BaseScenario, NotFoundError, register_scenario
from pydantic import BaseModel, Field

TRIAL_DAYS = 14
PAID_PERIOD_DAYS = 30
PLANS = {
    'basic': {'title': 'Базовая версия', 'price': 400},
    'advanced': {'title': 'Продвинутая версия', 'price': 600},
}
ACCOUNT_TYPES = {'physical': 'Физическое лицо', 'business': 'Юридическое лицо'}
STATUS_TITLES = {'trial': 'Пробный период', 'active': 'Активна', 'expired': 'Истекла'}

PlanId = Literal['basic', 'advanced']
AccountType = Literal['physical', 'business']


class NoInputDTO(BaseModel):
    pass


class PlanItem(BaseModel):
    id: str
    title: str
    price: int


class PlanListResponse(BaseModel):
    items: list[PlanItem]
    period_days: int
    trial_days: int


class UserIdDTO(BaseModel):
    user_id: int = Field(gt=0)


class CheckoutChoice(BaseModel):
    """Only the tariff choice is accepted: card details never reach the server."""
    plan: PlanId
    account_type: AccountType = 'physical'


class CheckoutDTO(CheckoutChoice):
    user_id: int = Field(gt=0)


class SubscriptionResponse(BaseModel):
    plan: str
    plan_title: str
    account_type: str
    account_type_title: str
    status: Literal['trial', 'active', 'expired']
    status_title: str
    price: int
    expires_at: datetime
    days_left: int


def describe(plan, account_type, status, price, expires_at, now) -> SubscriptionResponse:
    if expires_at <= now:
        status = 'expired'
    seconds_left = max((expires_at - now).total_seconds(), 0)
    return SubscriptionResponse(
        plan=plan, plan_title=PLANS[plan]['title'],
        account_type=account_type, account_type_title=ACCOUNT_TYPES[account_type],
        status=status, status_title=STATUS_TITLES[status], price=price,
        expires_at=expires_at, days_left=int(-(-seconds_left // 86400)))


@register_scenario('subscriptions.list_plans', dto=NoInputDTO, response=PlanListResponse)
class ListPlans(BaseScenario):
    async def execute(self, dto):
        return PlanListResponse(
            items=[PlanItem(id=key, title=value['title'], price=value['price']) for key, value in PLANS.items()],
            period_days=PAID_PERIOD_DAYS, trial_days=TRIAL_DAYS)


@register_scenario('subscriptions.get', dto=UserIdDTO, response=SubscriptionResponse)
class GetSubscription(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query(
            'SELECT u.created_at, s.plan, s.account_type, s.price, s.expires_at '
            'FROM users u LEFT JOIN subscriptions s ON s.user_id = u.id WHERE u.id = :id',
            {'id': dto.user_id})
        if not rows:
            raise NotFoundError('Аккаунт не найден', code=2104)
        row = rows[0]
        now = datetime.now(timezone.utc)
        if row['plan'] is None:
            # Every new account starts with the basic plan's free trial.
            trial_end = row['created_at'] + timedelta(days=TRIAL_DAYS)
            return describe('basic', 'physical', 'trial', PLANS['basic']['price'], trial_end, now)
        return describe(row['plan'], row['account_type'], 'active', row['price'], row['expires_at'], now)


@register_scenario('subscriptions.checkout', dto=CheckoutDTO, response=SubscriptionResponse)
class Checkout(BaseScenario):
    async def execute(self, dto):
        now = datetime.now(timezone.utc)
        # One statement: create the subscription or extend the current period by 30 days.
        rows = await self._db.query(
            'INSERT INTO subscriptions (user_id, plan, account_type, price, started_at, expires_at) '
            'VALUES (:user_id, :plan, :account_type, :price, CAST(:now AS TIMESTAMPTZ), '
            'CAST(:now AS TIMESTAMPTZ) + make_interval(days => CAST(:days AS INTEGER))) '
            'ON CONFLICT (user_id) DO UPDATE SET plan = EXCLUDED.plan, account_type = EXCLUDED.account_type, '
            'price = EXCLUDED.price, started_at = EXCLUDED.started_at, '
            'expires_at = GREATEST(subscriptions.expires_at, EXCLUDED.started_at) '
            '+ make_interval(days => CAST(:days AS INTEGER)) '
            'RETURNING plan, account_type, price, expires_at',
            {'user_id': dto.user_id, 'plan': dto.plan, 'account_type': dto.account_type,
             'price': PLANS[dto.plan]['price'], 'now': now, 'days': PAID_PERIOD_DAYS},
            channel='write')
        row = rows[0]
        return describe(row['plan'], row['account_type'], 'active', row['price'], row['expires_at'], now)
