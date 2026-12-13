def test_http_core_database_readiness(client):
    assert client.get('/api/v1/health').json() == {'status': 'ok'}
    response = client.get('/api/v1/ready')
    assert response.status_code == 200
    assert response.json() == {'status': 'ready'}
    assert client.get('/api/v1/notes').status_code == 404
