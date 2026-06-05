#!/bin/bash
# Скрипт для быстрой публикации проекта на GitHub.
# Запустите из корня проекта:
# bash publish.sh "Сообщение коммита"

if [ -z "$1" ]; then
  echo "Использование: bash publish.sh \"Сообщение коммита\""
  exit 1
fi

if ! command -v git >/dev/null 2>&1; then
  echo "Git не найден. Установите git и повторите попытку."
  exit 1
fi

git add .
git commit -m "$1"
git push origin main
