from app.config import ROOT
from contextlib import asynccontextmanager
from core import ScenarioRegistry, shutdown_core, start_core
from fastbase import make_app, start
from fastapi.staticfiles import StaticFiles
from run_infrastructure import start_infrastructure


@asynccontextmanager
async def lifespan(app):
    router = await start_infrastructure()
    try:
        await start_core(router=router, discover='app.scenarios')
        expected = {
            'system.ready', 'accounts.register', 'accounts.login', 'accounts.get_profile',
            'accounts.update_profile', 'subscriptions.list_plans', 'subscriptions.get',
            'subscriptions.checkout', 'projects.list', 'projects.create', 'projects.get',
            'projects.update', 'projects.delete', 'reviews.list', 'reviews.create',
        }
        if not expected.issubset(set(ScenarioRegistry.list_scenarios())):
            raise RuntimeError('Required scenarios were not discovered')
        yield
    finally:
        try:
            await shutdown_core()
        finally:
            await router.shutdown()


app = make_app()
app.router.lifespan_context = lifespan
if '0' == '1':
    # API routes and docs are mounted before static files.
    app.mount('/', StaticFiles(directory=ROOT / 'frontend', html=True), name='frontend')

if __name__ == '__main__':
    start()
