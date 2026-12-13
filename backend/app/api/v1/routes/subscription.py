from fastapi import APIRouter, Depends
from core import run

from app.access import Principal, allow
from app.scenarios.subscriptions import (CheckoutChoice, CheckoutDTO, NoInputDTO, PlanListResponse,
                                         SubscriptionResponse, UserIdDTO)

router = APIRouter(tags=['subscription'])


@router.get('/plans', response_model=PlanListResponse, dependencies=[Depends(allow('plans.list'))])
async def list_plans():
    return await run('subscriptions.list_plans', NoInputDTO())


@router.get('/subscription', response_model=SubscriptionResponse)
async def get_subscription(principal: Principal = Depends(allow('subscription.get'))):
    return await run('subscriptions.get', UserIdDTO(user_id=principal.user_id))


@router.post('/subscription/checkout', response_model=SubscriptionResponse)
async def checkout(choice: CheckoutChoice, principal: Principal = Depends(allow('subscription.checkout'))):
    return await run('subscriptions.checkout', CheckoutDTO(user_id=principal.user_id, **choice.model_dump()))
