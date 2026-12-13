"""Reviews artifact: public review feed; signed-in users publish under their profile name."""
from datetime import datetime, timezone

from core import BaseScenario, NotFoundError, register_scenario
from pydantic import BaseModel, Field, field_validator


class ListReviewsDTO(BaseModel):
    limit: int = Field(default=50, ge=1, le=100)
    offset: int = Field(default=0, ge=0)


class ReviewText(BaseModel):
    """What the author writes; the name comes from the verified account."""
    role: str = Field(default='', max_length=60)
    text: str = Field(min_length=10, max_length=1000)

    @field_validator('role')
    @classmethod
    def normalize_role(cls, value):
        return ' '.join(value.split())

    @field_validator('text')
    @classmethod
    def normalize_text(cls, value):
        value = value.strip()
        if len(value) < 10:
            raise ValueError('Отзыв слишком короткий')
        return value


class CreateReviewDTO(ReviewText):
    user_id: int = Field(gt=0)


class ReviewResponse(BaseModel):
    id: int
    name: str
    role: str
    text: str
    created_at: datetime


class ReviewListResponse(BaseModel):
    items: list[ReviewResponse]
    total: int


SELECT_REVIEW = 'id, author_name AS name, author_role AS role, text, created_at'


@register_scenario('reviews.list', dto=ListReviewsDTO, response=ReviewListResponse)
class ListReviews(BaseScenario):
    async def execute(self, dto):
        rows = await self._db.query(
            f'SELECT {SELECT_REVIEW} FROM reviews ORDER BY created_at DESC, id DESC LIMIT :limit OFFSET :offset',
            dto.model_dump())
        total = await self._db.query('SELECT count(*) AS total FROM reviews', {})
        return ReviewListResponse(items=rows, total=total[0]['total'])


@register_scenario('reviews.create', dto=CreateReviewDTO, response=ReviewResponse)
class CreateReview(BaseScenario):
    async def execute(self, dto):
        # Author name is taken from the account in the same statement.
        rows = await self._db.query(
            'INSERT INTO reviews (user_id, author_name, author_role, text, created_at) '
            'SELECT id, name, :role, :text, :now FROM users WHERE id = :user_id '
            f'RETURNING {SELECT_REVIEW}',
            {'user_id': dto.user_id, 'role': dto.role, 'text': dto.text, 'now': datetime.now(timezone.utc)},
            channel='write')
        if not rows:
            raise NotFoundError('Аккаунт не найден', code=2104)
        return ReviewResponse(**rows[0])
