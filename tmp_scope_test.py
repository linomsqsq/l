import httpx
creds = 'MDE5ZTM2ZmItYjBlOS03OGIxLWJjYjMtZWYzYzY4MGViY2FjOmE4NjYwZjEwLTg2ZjEtNGJjZS1hOTk4LTE0NTg0NjQ5ZWRiYQ=='
for scope in ['GIGACHAT_API_PERS', 'GIGACHAT_API_B2B', 'GIGACHAT_API_CORP']:
    try:
        r = httpx.post(
            'https://ngw.devices.sberbank.ru:9443/api/v2/oauth',
            data={'scope': scope},
            headers={'Authorization': f'Basic {creds}', 'User-Agent': 'test'},
            verify=False,
            timeout=20,
        )
        print(scope, r.status_code, r.text)
    except Exception as e:
        print(scope, 'error', e)
