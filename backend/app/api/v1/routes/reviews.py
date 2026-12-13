from fastapi import APIRouter, Depends, Query
from core import run

from app.access import Principal, allow
from app.scenarios.reviews import CreateReviewDTO, ListReviewsDTO, ReviewListResponse, ReviewResponse, ReviewText

router = APIRouter(tags=['reviews'])
prefix = '/reviews'


@router.get('', response_model=ReviewListResponse, dependencies=[Depends(allow('reviews.list'))])
async def list_reviews(limit: int = Query(50, ge=1, le=100), offset: int = Query(0, ge=0)):
    return await run('reviews.list', ListReviewsDTO(limit=limit, offset=offset))


@router.post('', status_code=201, response_model=ReviewResponse)
async def create_review(review: ReviewText, principal: Principal = Depends(allow('reviews.create'))):
    return await run('reviews.create', CreateReviewDTO(user_id=principal.user_id, **review.model_dump()))
