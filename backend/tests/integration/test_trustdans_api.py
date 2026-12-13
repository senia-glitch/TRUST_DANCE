import uuid

import pytest
from sqlalchemy import create_engine, text

API = '/api/v1'


@pytest.fixture(scope='module')
def created_users():
    ids = []
    yield ids
    if ids:
        from app.config import database_url
        engine = create_engine(database_url(test=True))
        try:
            with engine.begin() as connection:
                connection.execute(text('DELETE FROM reviews WHERE user_id = ANY(:ids)'), {'ids': ids})
                connection.execute(text('DELETE FROM users WHERE id = ANY(:ids)'), {'ids': ids})
        finally:
            engine.dispose()


def register(client, created_users, **overrides):
    suffix = uuid.uuid4().hex[:8]
    body = {'username': f'Танцор {suffix}', 'email': f'dancer-{suffix}@example.com', 'password': 'secret-pass-1'}
    body.update(overrides)
    response = client.post(f'{API}/auth/register', json=body)
    assert response.status_code == 201, response.text
    session = response.json()
    created_users.append(session['user']['id'])
    return body, session, {'Authorization': f"Bearer {session['access_token']}"}


def test_registration_login_and_profile(client, created_users):
    body, session, auth = register(client, created_users)
    assert session['user']['name'] == body['username']
    assert 'password' not in str(session['user'])

    # Duplicate username (any letter case) and e-mail are refused.
    duplicate = client.post(f'{API}/auth/register', json={**body, 'username': body['username'].upper(),
                                                          'email': 'other-' + body['email']})
    assert duplicate.status_code == 409
    duplicate = client.post(f'{API}/auth/register', json={**body, 'username': 'Другой ' + body['username'][-8:]})
    assert duplicate.status_code == 409
    assert client.post(f'{API}/auth/register', json={**body, 'password': 'short'}).status_code == 422

    # Sign-in by username or e-mail; wrong password gives one neutral error.
    assert client.post(f'{API}/auth/login', json={'login': body['username'], 'password': body['password']}).status_code == 200
    assert client.post(f'{API}/auth/login', json={'login': body['email'].upper(), 'password': body['password']}).status_code == 200
    wrong = client.post(f'{API}/auth/login', json={'login': body['username'], 'password': 'wrong-password'})
    assert wrong.status_code == 401
    assert wrong.json()['error']['message'] == 'Неверное имя пользователя или пароль'

    me = client.get(f'{API}/me', headers=auth)
    assert me.status_code == 200 and me.json()['email'] == body['email']
    updated = client.put(f'{API}/me', headers=auth, json={'name': '  Алёна   Иванова ', 'email': body['email'],
                                                          'phone': '+7 900 000-00-00'})
    assert updated.status_code == 200
    assert updated.json()['name'] == 'Алёна Иванова'
    assert client.put(f'{API}/me', headers=auth, json={'name': 'X', 'email': 'not-an-email'}).status_code == 422


def test_access_policy_rejects_guests_and_bad_tokens(client, created_users):
    assert client.get(f'{API}/health').status_code == 200
    assert client.get(f'{API}/ready').json() == {'status': 'ready'}
    assert client.get(f'{API}/reviews').status_code == 200
    for method, path in [('get', '/me'), ('get', '/projects'), ('post', '/projects'), ('get', '/subscription'),
                         ('post', '/subscription/checkout'), ('post', '/reviews'), ('delete', '/projects/1')]:
        response = getattr(client, method)(f'{API}{path}', **({'json': {}} if method == 'post' else {}))
        assert response.status_code == 401, (method, path, response.status_code)
    bad = client.get(f'{API}/me', headers={'Authorization': 'Bearer not-a-token'})
    assert bad.status_code == 401
    # An invalid token is not silently downgraded to a guest, even on public routes.
    assert client.get(f'{API}/reviews', headers={'Authorization': 'Bearer not-a-token'}).status_code == 401

    from core.utils.security import create_access_token, create_refresh_token
    _, session, _ = register(client, created_users)
    user_id = session['user']['id']
    refresh = create_refresh_token(user_id)
    assert client.get(f'{API}/me', headers={'Authorization': f'Bearer {refresh}'}).status_code == 401
    for role in ('guest', 'admin', 'system'):
        token = create_access_token(user_id, role)
        assert client.get(f'{API}/me', headers={'Authorization': f'Bearer {token}'}).status_code == 401


def test_projects_are_private_to_their_owner(client, created_users):
    _, _, owner = register(client, created_users)
    _, _, stranger = register(client, created_users)
    document = {'view': '3d', 'scene': {'brightness': 68}, 'actors': [{'id': 'actor-1', 'name': 'Модель_1'}],
                'timeline': {'fps': 24, 'keyframes': []}, 'note': '', 'history': ['Создан проект']}

    assert client.post(f'{API}/projects', headers=owner, json={'name': ' ', 'data': document}).status_code == 422
    created = client.post(f'{API}/projects', headers=owner, json={'name': 'Постановка', 'data': document})
    assert created.status_code == 201
    project = created.json()
    assert project['data'] == document

    listing = client.get(f'{API}/projects', headers=owner).json()['items']
    assert [item['id'] for item in listing] == [project['id']]
    assert client.get(f'{API}/projects', headers=stranger).json()['items'] == []

    path = f"{API}/projects/{project['id']}"
    changed = {**document, 'note': 'Смена рисунка на 00:08'}
    updated = client.put(path, headers=owner, json={'name': 'Постановка v2', 'data': changed})
    assert updated.status_code == 200
    assert updated.json()['data']['note'] == 'Смена рисунка на 00:08'
    assert updated.json()['updated_at'] >= project['updated_at']

    # Another account sees "not found" for every operation and cannot change the project.
    assert client.get(path, headers=stranger).status_code == 404
    assert client.put(path, headers=stranger, json={'name': 'Чужой', 'data': {}}).status_code == 404
    assert client.delete(path, headers=stranger).status_code == 404
    assert client.get(path, headers=owner).json()['name'] == 'Постановка v2'

    too_big = {'blob': 'x' * (2 * 1024 * 1024 + 1)}
    assert client.put(path, headers=owner, json={'name': 'Большой', 'data': too_big}).status_code == 422

    assert client.delete(path, headers=owner).status_code == 204
    assert client.get(path, headers=owner).status_code == 404


def test_reviews_feed_and_publishing(client, created_users):
    feed = client.get(f'{API}/reviews').json()
    assert feed['total'] >= 4
    assert {'Алёна', 'Мария', 'Илья', 'Дарья'} <= {item['name'] for item in feed['items']}

    _, session, auth = register(client, created_users)
    assert client.post(f'{API}/reviews', headers=auth, json={'role': 'Хореограф', 'text': 'коротко'}).status_code == 422
    # A client-supplied name or user id is ignored: the author comes from the account.
    published = client.post(f'{API}/reviews', headers=auth, json={
        'name': 'Кто-то другой', 'user_id': 1, 'role': 'Хореограф', 'text': 'Собрали номер за вечер, очень удобно.'})
    assert published.status_code == 201
    assert published.json()['name'] == session['user']['name']
    newest = client.get(f'{API}/reviews', params={'limit': 1}).json()['items'][0]
    assert newest['id'] == published.json()['id']


def test_subscription_trial_and_demo_checkout(client, created_users):
    plans = client.get(f'{API}/plans').json()
    assert {item['id']: item['price'] for item in plans['items']} == {'basic': 400, 'advanced': 600}

    _, _, auth = register(client, created_users)
    trial = client.get(f'{API}/subscription', headers=auth).json()
    assert trial['status'] == 'trial' and trial['plan'] == 'basic' and trial['days_left'] == 14

    assert client.post(f'{API}/subscription/checkout', headers=auth, json={'plan': 'premium'}).status_code == 422
    # The price is set by the server; card fields are not accepted as part of the contract.
    bought = client.post(f'{API}/subscription/checkout', headers=auth,
                         json={'plan': 'advanced', 'account_type': 'business', 'price': 1})
    assert bought.status_code == 200
    body = bought.json()
    assert (body['status'], body['plan'], body['price'], body['account_type']) == ('active', 'advanced', 600, 'business')
    assert body['days_left'] == 30
    assert client.get(f'{API}/subscription', headers=auth).json()['status'] == 'active'

    renewed = client.post(f'{API}/subscription/checkout', headers=auth, json={'plan': 'basic'}).json()
    assert renewed['plan'] == 'basic' and renewed['days_left'] == 60
