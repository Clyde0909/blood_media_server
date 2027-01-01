# Media Server (Blood)

A self-hosted media server written in [Blood](https://github.com/anomalyco/blood) for ZIP/CBZ comic scans and video files.

- **Instant comic reader** — Reads ZIP/CBZ archives page by page without extracting them (natural sorting, keyboard/swipe navigation, width/screen fit, next-page preloading).
- **Asynchronous encoding** — Background ffmpeg job queue with editable quality presets (resolution, CRF, audio bitrate). Configure auto-encoding on upload, the default preset, and the number of concurrent encodes.
- **Folder and file management** — Create folders, nest them, rename/delete folders, move media between folders, and breadcrumb navigation. Deleting a folder recursively removes its contents.
- **Multi-selection** — Single-click selects, double-click opens. Use `Ctrl`/`Cmd`+click to toggle, `Shift`+click for a range, or drag a selection box on empty space. Selected media/folders can be moved or deleted together via the selection bar or right-click menu.
- **Sorting** — Sort media and comic archives by title, size, modified date, date added, type, or duration, with an ascending/descending toggle. The chosen sort is remembered in the browser.
- **Custom right-click menu** — Right-click a media card, folder card, or empty library area for context actions (open, download, rename, move to folder, upload here, new folder, delete). Right-clicking a multi-selection shows bulk move/delete actions.
- **Drag and drop** — Drop files from the OS to upload into the current folder or directly onto a folder card/breadcrumb. Drag media cards or folders onto another folder (or breadcrumb) to move them.
- **Tag management** — Attach/remove tags per file, filter by tag, and search by name.
- **Web upload/download** — Drag and drop, progress/speed display, unlimited size, and an **Erase all finished** button in the upload panel. Files stream from the browser to the server and are written to disk in chunks instead of being buffered in memory.
- **Streaming playback** — Play original or encoded files with HTTP Range seeking, and download either variant.
- **Job management** — Pending/processing/done/failed states with progress, plus cancel, retry, and result deletion. Processing jobs are reset to pending after a server restart.
- **Optional password authentication** — Set or change the password from the Settings menu (salted SHA-256 hash stored in SQLite), or use `MEDIA_SERVER_PASSWORD` as an initial env fallback. Successful login stores an access hash in `localStorage` so the browser can skip password entry for a configurable duration (default 180 minutes).
- **Dashboard i18n** — Korean, English, Spanish, and Japanese are supported; any other language falls back to English.
- **PWA installation** — Web app manifest, service worker, app icons, and an install button when the browser offers installation. (Requires HTTPS or localhost for service workers/installability.)
- **Disk size management** — Reads the system filesystem capacity (via `df`), initializes the server max size from the filesystem total, lets users set a custom max server size, and shows server data usage + filesystem usage in Settings. Uploads and transcodes are blocked when the limit is reached.

## Requirements

- Blood `0.0.30` toolchain (the build uses `std`, `zip`, `sql`, and `sql.sqlite` from `package.lock`)
- Clang 16+ (required by the Blood compiler)
- `ffmpeg` and `ffprobe` available on `PATH`

The project dependencies are pinned in `package.lock`:

- `zip` — ZIP/CBZ archive reading
- `sql` + `sql.sqlite` — SQLite persistence via `bsqlite`

## Build and run

```bash
export PATH="$HOME/.blood/bin:$PATH"

blood check
blood test
blood build

# Runs the built binary, rebuilding automatically when sources are newer.
./run.sh

# Custom bind address/port
HOST=127.0.0.1 PORT=9000 ./run.sh

# Password protection
MEDIA_SERVER_PASSWORD=my-secret ./run.sh

# Custom data directory (default: ./data)
MEDIA_DATA_DIR=/mnt/media/data ./run.sh
```

Open `http://<server-address>:8000` in a browser.

`blood build` produces `./media_server` in the project root. `./run.sh` checks whether the binary is missing or older than `src/`, `package.blood`, or `package.lock`, runs `blood build` if needed, and then executes the binary.

### Environment variables

| Variable | Description | Default |
| --- | --- | --- |
| `MEDIA_DATA_DIR` | Uploaded originals, encoded outputs, and SQLite database; also used with `df` to locate the filesystem whose capacity initializes the server max size | `./data` |
| `MEDIA_SERVER_PASSWORD` | Optional env fallback password (a password set in Settings takes precedence) | none |
| `HOST` | Bind address (`127.0.0.1`/`localhost` bind loopback; otherwise all interfaces) | `0.0.0.0` |
| `PORT` | Listen port | `8000` |

### Reverse proxy

Disable body size limits and request buffering so uploads remain unlimited and streamed.

**nginx**

```nginx
server {
    listen 80;
    server_name media.example.com;
    client_max_body_size 0;        # no upload size limit
    proxy_request_buffering off;   # streaming uploads
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## Usage

1. **Upload** — Click `+ Upload` or drag files into the browser window. Multiple files can be selected (up to two parallel uploads). Uploads go into the current folder; use `Erase all finished` to remove completed/failed/cancelled entries from the upload panel.
2. **Folders** — Use `New folder` or right-click the empty media area to create folders. Click a card to select it and double-click a folder to open it. Navigate with the breadcrumb, right-click for folder actions, or drag selected folders/media onto a folder or breadcrumb to move them. Dropping OS files onto a folder card uploads into that folder.
3. **Video** — Uploading a video queues an encoding job with the default preset when auto-encoding is enabled. Click a card to play the original or an encoded variant, queue additional encodes, edit tags, download, or delete.
4. **Comics** — Click `Read` on a `.zip`/`.cbz` card to open the reader. Use `←`/`→`, `PageUp`/`PageDown`, `Space`, or swipe on mobile to turn pages; `Esc` closes the reader.
5. **Encoding jobs** — Check progress and cancel, retry, or delete results. Completed outputs can be played and downloaded from the detail view.
6. **Settings** — Configure auto-encoding, the default preset, concurrent encodes (1–8), preset CRUD, tags, access password/access duration, and disk storage (view system filesystem info, server data usage, remaining quota, and set a custom max server size in GB). After login, the access hash is saved in browser `localStorage` and reused until the configured expiry.

The preset `vertical resolution` keeps the source resolution when set to `0`, and otherwise scales the video down to at most that height while preserving aspect ratio (for example `720` → 720p, `480` → 480p). Output is H.264 (`yuv420p`) + AAC in an `.mp4` container with faststart for browser compatibility.

### Language selection (i18n)

The dashboard ships with Korean (`ko`), English (`en`), Spanish (`es`), and Japanese (`ja`) translations.

- The initial language comes from `?lang=xx`, a saved preference in `localStorage`, or the browser language list.
- Regional variants use their base language (`es-MX` → Spanish, `ja-JP` → Japanese).
- Any unsupported language is routed to English (`en`).
- A language selector is available on the login screen, in the top bar, and in Settings. Changing it updates the UI without a full page reload.
- The UI translation configuration lives in `static/i18n.js`. Optional overrides can be supplied before it loads:

```html
<script>
  window.MEDIA_SERVER_I18N_CONFIG = {
    defaultLanguage: 'en',
    fallbackLanguage: 'en',
    supportedLanguages: ['ko', 'en', 'es', 'ja'],
    storageKey: 'media_server_lang',
  };
</script>
<script src="/static/i18n.js"></script>
```

Server error details are localized on the client through the dashboard translation table, so unsupported languages still see English error messages.

## Project layout

```text
src/
├── main.blood       # entry point, poll loop, connection and job threads
├── api.blood        # HTTP routing, JSON API, auth, static files, range responses
├── http.blood       # HTTP/1.1 parsing, streaming/chunked uploads, response writer
├── db.blood         # SQLite schema and queries
├── transcode.blood  # ffprobe/ffmpeg job queue and progress tracking
├── comics.blood     # ZIP/CBZ page index and bounded archive cache
├── util.blood       # path/encoding/range/natural-sort helpers
└── util_tests.blood # Blood unit tests for helpers
static/
├── index.html       # dashboard shell
├── app.js           # frontend state, uploads, reader, settings
├── i18n.js          # ko/en/es/ja translations and fallback routing
└── style.css        # dark dashboard theme
package.blood        # Blood package manifest (dependencies and capabilities)
package.lock         # pinned dependency revisions
run.sh               # build-if-needed launcher
```

## Data storage

```text
data/
├── media.db                 # SQLite (media/tags/presets/transcode jobs/settings/sessions)
├── uploads/<media_id>/original.<ext>
└── transcodes/<media_id>/<transcode_id>.mp4
```

## API summary

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{"ok": true}`) |
| `GET` | `/api/auth/status` | Whether a password is required and whether the request is authenticated |
| `POST` | `/api/login` · `/api/logout` | Login / logout (when a password is configured). Login returns `{token, expires_at}` and sets an auth cookie |
| `POST/DELETE` | `/api/auth/password` | Set/change the access password (returns a fresh access hash/session) / remove the password |
| `POST` | `/api/media/upload` | Streaming upload of the raw request body (`X-File-Name: encodeURIComponent(filename)`, optional `X-Folder-Id: root\|<id>`, no size limit; chunked bodies supported) |
| `GET` | `/api/media?kind=&tag_id=&q=&folder_id=&sort=&order=&limit=&offset=` | List/filter/search media (`folder_id=root` or an id; omit to search all folders). `sort=created\|updated\|name\|size\|kind\|duration`, `order=asc\|desc` |
| `GET/PATCH/DELETE` | `/api/media/{id}` | Detail / rename / delete |
| `POST` | `/api/media/{id}/move` | Move media to a folder (`{"folder_id": <id>\|null}`) |
| `GET/POST` | `/api/folders` | List all folders (with media/folder counts) / create folder (`{"name": ..., "parent_id": <id>\|null}`) |
| `PATCH/DELETE` | `/api/folders/{id}` | Rename / recursively delete a folder |
| `POST` | `/api/folders/{id}/move` | Move a folder (`{"parent_id": <id>\|null}`; cycles rejected) |
| `GET/HEAD` | `/api/media/{id}/stream/{original\|transcode_id}` | Range-capable streaming |
| `GET/HEAD` | `/api/media/{id}/download?variant=original\|transcode_id` | Download |
| `GET` | `/api/comics/{id}` | Comic page list |
| `GET` | `/api/comics/{id}/pages/{index}` | Page image read directly from the ZIP |
| `POST` | `/api/media/{id}/transcode` | `{preset_id}` create an encoding job |
| `GET` | `/api/transcodes?status=&media_id=` | List encoding jobs |
| `GET` | `/api/transcodes/{id}` | Job detail |
| `POST` | `/api/transcodes/{id}/cancel` · `/retry` | Cancel / retry |
| `DELETE` | `/api/transcodes/{id}` | Delete result and job |
| `GET/POST` | `/api/tags` | List / create tags |
| `DELETE` | `/api/tags/{id}` | Delete a tag |
| `PUT/POST` | `/api/media/{id}/tags` | Replace all tags (`{tag_ids:[...]}`) / attach a tag (`{tag_id}`) |
| `DELETE` | `/api/media/{id}/tags/{tag_id}` | Detach a tag |
| `GET/POST/PUT/DELETE` | `/api/presets` | Quality preset management (`/api/presets/{id}` for update/delete) |
| `GET/PUT` | `/api/settings` | Auto-encoding, default preset, concurrency, auth timeout (`auth_timeout_minutes`, 1–10080, default 180), and storage quota (`max_storage_bytes`, 0 = system filesystem capacity). Also returns `auth_enabled`, storage usage, remaining quota, and filesystem info (`fs_total_bytes`, `fs_used_bytes`, `fs_available_bytes`, `fs_mount`). Send `"default_preset_id": null` to clear the default preset |
| `GET` | `/api/storage` | Current server data usage, quota, remaining bytes, and system filesystem info |
| `GET/HEAD` | `/` and `/static/{file}` | Dashboard and static assets |

### curl examples

```bash
# Upload (filename is percent-encoded; 20 = space)
curl -X POST "http://localhost:8000/api/media/upload" \
  -H "X-File-Name: sample%20comic.zip" \
  --data-binary @sample.zip

# Upload with a Korean filename (percent-encode with jq, if installed)
curl -X POST "http://localhost:8000/api/media/upload" \
  -H "X-File-Name: $(jq -rn --arg v '만화.zip' '$v | @uri')" \
  --data-binary @만화.zip

# Download
curl -OJ "http://localhost:8000/api/media/1/download"

# Range streaming
curl -H "Range: bytes=0-1023" "http://localhost:8000/api/media/2/stream/original"
```

## PWA installation

The dashboard includes `static/manifest.webmanifest`, `static/sw.js`, and 192/512 PNG icons. `/sw.js` is served from the site root with `Service-Worker-Allowed: /` so its scope covers the whole app.

- On Chrome/Edge/Android, use the **Install app** button in the top bar when it appears (or the browser's install menu).
- On iOS Safari, use Share → Add to Home Screen.
- Service workers and PWA installation require a **secure context**: HTTPS or `http://localhost` / `http://127.0.0.1`. Plain HTTP on a public IP will render the dashboard normally but browsers will not register the service worker or offer installation.

## Testing

```bash
export PATH="$HOME/.blood/bin:$PATH"

blood test
blood check
blood lint
```

`blood test` runs the Blood unit tests in `src/*_tests.blood`. The test suite covers natural sorting, HTTP Range parsing, filename sanitization with Unicode input, percent decoding/query parsing, MIME/extension classification, and cookie parsing.
