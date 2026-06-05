#!/bin/bash
set -e

# Запуск на Linux-сервере (Timeweb VPS / выделенный сервер)
# 1. Скопируйте файл .env из .env.example и заполните его.
# 2. Запустите: bash deploy.sh

if [ ! -f .env ]; then
  echo "Файл .env не найден. Скопируйте .env.example и заполните значения."
  exit 1
fi

# Установить зависимости Python
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# Установить зависимости Node.js
npm install

# Запустить Python-ассистент в фоне
nohup python assistant_backend.py > assistant_backend.log 2>&1 &
PYTHON_PID=$!

echo "Python assistant_backend.py запущен с PID $PYTHON_PID"

echo "Запустить Node.js сервер"
nohup npm start > node_server.log 2>&1 &
NODE_PID=$!

echo "Node.js server запущен с PID $NODE_PID"

echo "Готово. Логи: assistant_backend.log, node_server.log"
