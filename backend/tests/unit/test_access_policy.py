import pytest

from app.access import POLICY, load_policy


def test_project_policy_gives_each_role_explicit_scenarios():
    assert set(POLICY) == {'guest', 'user'}
    assert 'projects.list' not in POLICY['guest']
    assert {'reviews.list', 'auth.login', 'auth.register'} <= POLICY['guest']
    assert {'projects.update', 'subscription.checkout', 'reviews.create'} <= POLICY['user']


@pytest.mark.parametrize('content', [
    '',
    '[roles.user]\nscenarios = ["profile.get"]\n',
    '[roles.guest]\nscenarios = "reviews.list"\n',
    '[roles.guest]\nscenarios = [1]\n',
])
def test_malformed_policy_is_rejected(tmp_path, content):
    path = tmp_path / 'access.toml'
    path.write_text(content, encoding='utf-8')
    with pytest.raises(RuntimeError):
        load_policy(path)
