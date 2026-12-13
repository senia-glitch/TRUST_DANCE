"""Create the public demo account once (idempotent). Run after migrations, before the server.

The account is created only if its username is free; an existing account is never changed,
so a deleted demo project is not restored on the next start.
"""
import asyncio
import json
import logging
import os

from app.config import ROOT  # noqa: F401  (loads configuration before core)

from core import ConflictError, run, shutdown_core, start_core

from run_infrastructure import start_infrastructure

SEED_PROJECT = ROOT / 'seed' / 'demo_project.json'


async def main():
    logging.getLogger('core').propagate = False
    from app.scenarios.accounts import ProfileChanges, RegisterDTO, UpdateProfileDTO
    from app.scenarios.projects import CreateProjectDTO

    username = os.getenv('DEMO_USERNAME', 'demo')
    email = os.getenv('DEMO_EMAIL', 'demo@trustdans.local')
    password = os.getenv('DEMO_PASSWORD', 'demo12345')
    display_name = os.getenv('DEMO_NAME', 'Демо-пользователь')

    router = await start_infrastructure()
    try:
        await start_core(router=router, discover='app.scenarios')
        try:
            session = await run('accounts.register', RegisterDTO(username=username, email=email, password=password))
        except ConflictError:
            print('Demo account already exists')
            return
        user_id = session.user.id
        changes = ProfileChanges(name=display_name, email=email, phone='')
        await run('accounts.update_profile', UpdateProfileDTO(user_id=user_id, **changes.model_dump()))
        project = json.loads(SEED_PROJECT.read_text(encoding='utf-8'))
        await run('projects.create', CreateProjectDTO(user_id=user_id, name=project['name'], data=project['data']))
        print('Demo account created')
    finally:
        try:
            await shutdown_core()
        finally:
            await router.shutdown()


if __name__ == '__main__':
    asyncio.run(main())
