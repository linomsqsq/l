import base64
key = 'MDE5ZTM2ZmItYjBlOS03OGIxLWJjYjMtZWYzYzY4MGViY2FjOmE4NjYwZjEwLTg2ZjEtNGJjZS1hOTk4LTE0NTg0NjQ5ZWRiYQ=='
print(base64.b64decode(key).decode('utf-8'))
