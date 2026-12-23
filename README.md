# Ночная смена: КПП-9

2D HTML5-игра на поиск аномалий для платформы Яндекс Игры (Этап 1: стилизованный прототип + автотесты).

## Стек
- Vite + TypeScript + чистый HTML/CSS + SVG (без тяжёлых фреймворков)
- Vitest для автотестов ядра и конфигов
- Web Audio API процедурный синтезатор (без внешних аудиофайлов)
- Обёртка Yandex Games SDK (`src/sdk/yandexSdk.ts`) с безопасным локальным моком

## Команды
```bash
npm install
npm run dev      # локальный запуск для разработки
npm test         # запуск автотестов Vitest
npm run build    # проверка TypeScript + сборка в dist/ (base: './')
npm run preview  # просмотр собранной версии из dist/
```

## Архитектура
Подробная спецификация, схема JSON-конфигов (`src/config/anomalies.json`, `src/config/nights.json`) и критерии приёмки описаны в [SPEC.md](./SPEC.md).