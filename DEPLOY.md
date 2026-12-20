# Как выложить тренажёр на https://vitalikryzhenkous.github.io/learning/

Сайт статический: HTML и JS без сборки, без сервера, без ключей. Прогресс хранится в браузере (localStorage), на каждом устройстве свой.

## 1. Репозиторий

1. На GitHub: New repository, имя `learning`, владелец `vitalikryzhenkous`, **Public** (бесплатный GitHub Pages работает только с публичными репозиториями).
2. Без README, .gitignore и лицензии: всё нужное уже лежит в этой папке.

## 2. Залить файлы

Из папки с этими файлами (там, где `index.html`):

```bash
git init -b main
git add .
git commit -m "Тренажёр навыков v6"
git remote add origin https://github.com/vitalikryzhenkous/learning.git
git push -u origin main
```

Скрытые файлы `.nojekyll` и `.github/workflows/pages.yml` тоже должны попасть в коммит (`git add .` их берёт).

## 3. Включить Pages

Settings → Pages → Build and deployment → Source: **GitHub Actions**.

Workflow `Deploy static content to Pages` запустится сам на каждый push в `main` (или вручную: Actions → Run workflow). Через 1–2 минуты сайт откроется по адресу:

**https://vitalikryzhenkous.github.io/learning/**

Запасной путь без Actions: Source: Deploy from a branch → `main` / `(root)`.

## 4. На iPhone

Открой адрес в Safari → «Поделиться» → «На экран Домой». Иконка тренажёра появится рядом с приложениями и откроется на весь экран.

## Что работает вне Claude

- Всё, кроме голоса Claude: озвучка идёт через голоса самого устройства (Safari и Chrome умеют), диктовка недоступна, проверка произношения просит повторить вслух.
- Прогресс сайта и прогресс в артефакте Claude не связаны: это разные адреса, у каждого своё хранилище.

## Обновление

Поменял файлы → `git commit` → `git push`. Workflow выложит новую версию сам.
