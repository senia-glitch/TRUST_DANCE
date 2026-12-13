from starlette.applications import Starlette
from starlette.testclient import TestClient

from app.main import SinglePageApp


def make_client(tmp_path):
    (tmp_path / 'index.html').write_text('<!doctype html><title>spa</title>', encoding='utf-8')
    (tmp_path / 'assets').mkdir()
    (tmp_path / 'assets' / 'app.js').write_text('console.log(1)', encoding='utf-8')
    site = Starlette()
    site.mount('/', SinglePageApp(directory=tmp_path, html=True))
    return TestClient(site)


def test_client_routes_get_index_html(tmp_path):
    client = make_client(tmp_path)
    for path in ('/', '/app', '/workspace/12', '/library/music'):
        response = client.get(path)
        assert response.status_code == 200
        assert 'spa' in response.text


def test_existing_files_are_served(tmp_path):
    response = make_client(tmp_path).get('/assets/app.js')
    assert response.status_code == 200
    assert 'console.log' in response.text


def test_missing_files_and_server_paths_stay_404(tmp_path):
    client = make_client(tmp_path)
    for path in ('/assets/missing.js', '/favicon.ico', '/api/v1/unknown', '/docs/x'):
        assert client.get(path).status_code == 404
