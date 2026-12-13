import os
from contextlib import asynccontextmanager

from app.config import ROOT  # noqa: F401  (loads configuration before core and fastbase)
from core import ScenarioRegistry, shutdown_core, start_core
from fastbase import make_app, start
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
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


class SinglePageApp(StaticFiles):
    """Built Vue app: unknown client routes (/app, /workspace/1) get index.html."""

    SERVER_PREFIXES = {'api', 'docs', 'redoc', 'openapi.json'}

    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as error:
            parts = path.replace('\\', '/').split('/')  # StaticFiles joins with os.sep
            is_file = '.' in parts[-1]
            if error.status_code != 404 or is_file or parts[0] in self.SERVER_PREFIXES:
                raise
            return await super().get_response('index.html', scope)


# The Docker image serves the built frontend from the same origin; API routes and docs are matched first.
FRONTEND_DIR = os.getenv('FRONTEND_DIR', '')
if FRONTEND_DIR:
    app.mount('/', SinglePageApp(directory=FRONTEND_DIR, html=True), name='frontend')

if __name__ == '__main__':
    start()
