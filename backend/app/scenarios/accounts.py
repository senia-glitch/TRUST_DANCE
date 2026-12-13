"""Accounts artifact: registration, sign-in and the user's profile."""
from datetime import datetime, timezone

from core import BaseScenario, ConflictError, CoreError, NotFoundError, register_scenario
from core.utils.security import create_access_token, hash_password, verify_password
from pydantic import BaseModel, Field, field_validator

USER_ROLE = 'user'
EMAIL_PATTERN = r'^[^@\s]+@[^@\s]+\.[^@\s]+$'


class InvalidCredentialsError(CoreError):
    def __init__(self):
        super().__init__('Неверное имя пользователя или пароль', code=2101, http_status=401)


def collapse_spaces(value: str) -> str:
    return ' '.join(value.split())


class RegisterDTO(BaseModel):
    username: str = Field(min_length=2, max_length=40)
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    password: str = Field(min_length=8, max_length=72)

    @field_validator('username')
    @classmethod
    def normalize_username(cls, value):
        value = collapse_spaces(value)
        if len(value) < 2:
            raise ValueError('Имя пользователя слишком короткое')
        return value

    @field_validator('email')
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower()

    @field_validator('password')
    @classmethod
    def fits_bcrypt(cls, value):
        if len(value.encode('utf-8')) > 72:
            raise ValueError('Пароль длиннее 72 байт')
        return value


class LoginDTO(BaseModel):
    login: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=72)


class UserIdDTO(BaseModel):
    user_id: int = Field(gt=0)


class ProfileChanges(BaseModel):
    """Profile fields a user may edit; validated at the HTTP boundary."""
    name: str = Field(min_length=1, max_length=80)
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    phone: str = Field(default='', max_length=32)

    @field_validator('name')
    @classmethod
    def normalize_name(cls, value):
        value = collapse_spaces(value)
        if not value:
            raise ValueError('Укажите имя')
        return value

    @field_validator('email')
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower()

    @field_validator('phone')
    @classmethod
    def normalize_phone(cls, value):
        return value.strip()


class UpdateProfileDTO(ProfileChanges):
    user_id: int = Field(gt=0)


class ProfileResponse(BaseModel):
    id: int
    username: str
    email: str
    name: str
    phone: str
    created_at: datetime


class SessionResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'
    user: ProfileResponse


PROFILE_COLUMNS = 'id, username, email, name, phone, created_at'


def unique_violation(error: Exception) -> str | None:
    """Name the violated unique key without exposing the driver message."""
    text = str(error)
    if 'users_email_key' in text:
        return 'email'
    if 'users_username_key_key' in text:
        return 'username'
    return None


def email_taken():
    return ConflictError('Аккаунт с такой почтой уже существует', code=2102)


@register_scenario('accounts.register', dto=RegisterDTO, response=SessionResponse)
class Register(BaseScenario):
    async def execute(self, dto):
        record = {
            'username': dto.username,
            'username_key': dto.username.casefold(),
            'email': dto.email,
            'password_hash': await hash_password(dto.password),
            'name': dto.username,
            'phone': '',
            'created_at': datetime.now(timezone.utc),
        }
        try:
            rows = await self._db.query(
                'INSERT INTO users (username, username_key, email, password_hash, name, phone, created_at) '
                'VALUES (:username, :username_key, :email, :password_hash, :name, :phone, :created_at) '
                f'RETURNING {PROFILE_COLUMNS}', record, channel='write')
        except Exception as error:
            field = unique_violation(error)
            if field == 'email':
                raise email_taken() from None
            if field == 'username':
                raise ConflictError('Это имя пользователя уже занято', code=2103) from None
            raise
        user = ProfileResponse(**rows[0])
        return SessionResponse(access_token=create_access_token(user.id, USER_ROLE), user=user)


@register_scenario('accounts.login', dto=LoginDTO, response=SessionResponse)
class Login(BaseScenario):
    async def execute(self, dto):
        login = dto.login.strip()
        rows = await self._db.query(
            f'SELECT {PROFILE_COLUMNS}, password_hash FROM users '
            'WHERE username_key = :key OR email = :email ORDER BY id LIMIT 1',
            {'key': collapse_spaces(login).casefold(), 'email': login.lower()})
        if not rows:
            raise InvalidCredentialsError()
        row = dict(rows[0])
        try:
            valid = await verify_password(dto.password, row.pop('password_hash'))
        except ValueError:
            valid = False
        if not valid:
            raise InvalidCredentialsError()
        user = ProfileResponse(**row)
        return SessionResponse(access_token=create_access_token(user.id, USER_ROLE), user=user)


@register_scenario('accounts.get_profile', dto=UserIdDTO, response=ProfileResponse)
class GetProfile(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query(f'SELECT {PROFILE_COLUMNS} FROM users WHERE id = :id', {'id': dto.user_id})
        if not rows:
            raise NotFoundError('Аккаунт не найден', code=2104)
        return ProfileResponse(**rows[0])


@register_scenario('accounts.update_profile', dto=UpdateProfileDTO, response=ProfileResponse)
class UpdateProfile(BaseScenario):
    async def execute(self, dto):
        try:
            rows = await self._db.query(
                'UPDATE users SET name = :name, email = :email, phone = :phone WHERE id = :id '
                f'RETURNING {PROFILE_COLUMNS}',
                {'id': dto.user_id, 'name': dto.name, 'email': dto.email, 'phone': dto.phone},
                channel='write')
        except Exception as error:
            if unique_violation(error) == 'email':
                raise email_taken() from None
            raise
        if not rows:
            raise NotFoundError('Аккаунт не найден', code=2104)
        return ProfileResponse(**rows[0])
