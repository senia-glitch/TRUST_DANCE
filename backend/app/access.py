"""One-role access policy for external (HTTP) scenarios.

The role comes only from a verified access token; anonymous requests are guests.
An invalid token is rejected instead of silently becoming a guest.
"""
import tomllib
from dataclasses import dataclass

import jwt
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastbase import ForbiddenError, UnauthorizedError

from app.config import ROOT

POLICY_PATH = ROOT / 'config' / 'access.toml'
GUEST = 'guest'


def load_policy(path=POLICY_PATH) -> dict[str, frozenset[str]]:
    with open(path, 'rb') as handle:
        raw = tomllib.load(handle)
    roles = raw.get('roles')
    if not isinstance(roles, dict) or not roles:
        raise RuntimeError('Access policy has no roles')
    policy = {}
    for role, body in roles.items():
        scenarios = body.get('scenarios') if isinstance(body, dict) else None
        if not isinstance(scenarios, list) or not all(isinstance(item, str) and item for item in scenarios):
            raise RuntimeError(f'Access policy for role {role!r} is malformed')
        policy[role] = frozenset(scenarios)
    if GUEST not in policy:
        raise RuntimeError('Access policy must define the guest role')
    return policy


POLICY = load_policy()


@dataclass(frozen=True)
class Principal:
    role: str
    user_id: int | None = None


class InvalidTokenError(UnauthorizedError):
    message = 'Сессия недействительна или истекла. Войдите снова.'


class SignInRequiredError(UnauthorizedError):
    message = 'Требуется вход в аккаунт'


class AccessDeniedError(ForbiddenError):
    message = 'Действие недоступно'


_bearer = HTTPBearer(auto_error=False)


def resolve_principal(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> Principal:
    if credentials is None:
        return Principal(role=GUEST)
    from core.utils.security import decode_token
    try:
        payload = decode_token(credentials.credentials)
        if payload.get('type') != 'access':
            raise InvalidTokenError()
        role = payload.get('role')
        user_id = int(payload['sub'])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise InvalidTokenError() from None
    if not isinstance(role, str) or role == GUEST or role not in POLICY or user_id <= 0:
        raise InvalidTokenError()
    return Principal(role=role, user_id=user_id)


def allow(external_scenario: str):
    """FastAPI dependency: permit the request only if the caller's role lists the scenario."""

    def check(request: Request, principal: Principal = Depends(resolve_principal)) -> Principal:
        if external_scenario in POLICY.get(principal.role, frozenset()):
            return principal
        if principal.role == GUEST:
            raise SignInRequiredError()
        raise AccessDeniedError()

    check.__name__ = f'allow_{external_scenario.replace(".", "_")}'
    return check
