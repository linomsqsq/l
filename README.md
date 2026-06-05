# Linomello

Проект Linomello — это сайт премиальной мебели с фронтендом и backend-сервисами.

## Что в проекте

- `client/` — статические страницы, CSS, JavaScript и изображения
- `server.js` — Node.js сервер, который раздаёт фронтенд и обрабатывает API
- `assistant_backend.py` — Python Flask-сервис для GigaChat ассистента
- `.env.example` — пример файла переменных окружения
- `README_TIMEWEB.md` — инструкция по развёртыванию на Timeweb
- `deploy.sh` — скрипт запуска на Linux-сервере

## Как подготовить репозиторий

### 1. Инициализация Git

```bash
cd /path/to/linomello
git init
git add .
git commit -m "Initial commit"
```

### 2. Добавление удалённого репозитория

```bash
git remote add origin https://github.com/<ваш-логин>/<ваш-репозиторий>.git
git push -u origin main
```

## Важно

- На GitHub Pages можно разместить только статическую часть сайта (`client/`).
- Полноценно сайт работает только на сервере с Node.js и Python.

## Если хотите опубликовать код на GitHub и одновременно запустить сайт

1. Залейте весь проект на GitHub как репозиторий.
2. Для реального запуска используйте Timeweb VPS/Cloud или другой сервер, где можно запустить `npm start` и `python assistant_backend.py`.

## Как запустить на сервере

1. Скопируйте `.env.example` в `.env` и заполните данные.
2. Установите зависимости:
   - `npm install`
   - `pip install -r requirements.txt`
3. Запустите сервисы:
   - `python assistant_backend.py`
   - `npm start`

> Если на сервере есть `bash`, можно использовать `bash deploy.sh`.

## Примечание

Если Git не установлен в текущей рабочей среде, установите его и выполните шаги выше. Я не могу сам выполнить `git push` из этой среды, но проект полностью готов к публикации.
