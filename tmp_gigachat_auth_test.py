import httpx
creds = 'MDE5ZTM2ZmItYjBlOS03OGIxLWJjYjMtZWYzYzY4MGViY2FjOmE4NjYwZjEwLTg2ZjEtNGJjZS1hOTk4LTE0NTg0NjQ5ZWRiYQ=='
try:
    r = httpx.post(
        'https://ngw.devices.sberbank.ru:9443/api/v2/oauth',
        data={'scope': 'GIGACHAT_API_PERS'},
        headers={'Authorization': f'Basic {creds}', 'User-Agent': 'test'},
        verify=False,
        timeout=20,
    )
    print('status', r.status_code)
    print('headers', r.headers)
    print('body', r.text)
except Exception as e:
    print('error', e)
