# Сайт Universe Explorer v67

Готовый статический сайт об игре: описание, галерея скриншотов и скачивание сборок для Android, Windows и Linux.
Никаких сборок и зависимостей не нужно — это обычные HTML, CSS и JavaScript.

## Как открыть

- **Локально:** откройте `index.html` двойным щелчком в браузере. Сайт работает и по `file://`, но для проверки скачивания файлов удобнее поднять локальный сервер:

  ```bash
  cd universe-explorer-site
  python3 -m http.server 8080
  # затем открыть http://localhost:8080
  ```

- **В интернете:** загрузите всё содержимое этой папки на любой статический хостинг
  (GitHub Pages, Cloudflare Pages, Netlify, обычный хостинг с FTP) — сайт сразу заработает.
  Папку `UniverseExplorer_v67` из `Downloads` загружать не нужно: все файлы для скачивания уже лежат в `files/`.

## Что внутри

```
index.html            — единственная страница сайта
css/style.css         — все стили и адаптивные правила
js/main.js            — звёздное небо, меню, галерея, вкладки, копирование сумм
assets/fonts/         — шрифты Unbounded и Manrope (локально, без Google Fonts)
assets/img/           — скриншоты в WebP/JPG, иконки и фавиконы
files/                — файлы для скачивания
  UniverseExplorer-v67-android.apk         — Android 7.0+ (APK)
  UniverseExplorer-v67-windows-x64.zip     — Windows 10/11 x64 (EXE + PCK + README)
  UniverseExplorer-v67-linux-x64.tar.gz    — Linux x86-64 (бинарник + PCK + README)
  UniverseExplorer-v67-source.zip          — исходники Godot 4.8, сервер, README, ОНЛАЙН.md
  SHA256SUMS.txt                           — контрольные суммы SHA-256
```

## Что умеет страница

- Автоматически определяет платформу посетителя (Android, Windows, Linux) и подсвечивает нужную карточку,
  а главная кнопка «Скачать» ведёт на подходящий файл. Для iPhone/iPad показывается подсказка, что iOS не поддерживается.
- Галерея из одиннадцати скриншотов в виде мозаики (крупный кадр + широкие и обычные плитки) с полноэкранным просмотром: стрелки, `Esc`, свайпы влево/вправо на телефоне, лента миниатюр и подписи к кадрам.
- Вкладки «Компьютер / Телефон» в разделе управления, FAQ на нативных `<details>`, копирование SHA-256 в один клик.
- Адаптивная вёрстка от 320 px до широких мониторов, поддержка `prefers-reduced-motion`, видимый фокус для клавиатуры.
- Работает без интернета: шрифты, картинки и скрипты лежат рядом.

## Если будете менять

- Ссылки на скачивание и размеры файлов — в `index.html` (секция `#download` и футер).
- Если меняете файлы в `files/`, обновите контрольные суммы:
  `cd files && sha256sum UniverseExplorer-* > SHA256SUMS.txt`
  и продублируйте значения в `data-copy` и `<code>` в `index.html`.
- Сайт настроен на адрес `https://idkkoti-cyber.github.io/universe-explorer/` (репозиторий `idkkoti-cyber/universe-explorer`).
  Он указан в `robots.txt`, `sitemap.xml`, `rel="canonical"`, `og:url`, `og:image` и JSON-LD в `index.html`.
  Если подключите свой домен — замените этот адрес в этих файлах.
- Скриншоты в галерее лежат в `assets/img/`: `earth-meadow`, `space-earth`, `saturn`, `blackhole`, `jupiter`, `ocean-planet`, `volcano-planet`, `gas-giant-blue`, `alien-ridge`, `landscape`, `planet` — каждый в WebP и JPG, плюс `-md`/`-sm`-варианты. Порядок и подписи кадров задаются в массиве `shots` в `js/main.js` и разметке `#gallery` в `index.html`.
- Файл `google1b4e520eae729153.html` в корне нужен для подтверждения прав владельца в Google Search Console — не удаляйте его.
