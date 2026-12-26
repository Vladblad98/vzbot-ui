"""Запуск VZbot UI на этом ПК.
Отдаёт файлы из dist-vzbot/ и пересылает запросы Moonraker на принтер.
Запуск: python serve.py [адрес_принтера] [порт]   Открыть: http://127.0.0.1:8088
"""
import asyncio, mimetypes, pathlib, sys
from urllib.parse import unquote, urlsplit

PRINTER = sys.argv[1] if len(sys.argv) > 1 else 'vzbot.local'
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8088
DIST = (pathlib.Path(__file__).parent / 'dist-vzbot').resolve()
API = ('/websocket', '/printer', '/server', '/machine', '/access', '/api', '/webcam')
TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml',
         '.json': 'application/json', '.woff2': 'font/woff2'}
LOCAL = {f'127.0.0.1:{PORT}', f'localhost:{PORT}'}


async def pipe(r, w):
    try:
        while data := await r.read(65536):
            w.write(data)
            await w.drain()
    except (ConnectionError, asyncio.CancelledError):
        pass
    finally:
        try: w.close()
        except Exception: pass


def answer(w, status, body=b'', kind='text/plain; charset=utf-8'):
    w.write(f'HTTP/1.1 {status}\r\nContent-Type: {kind}\r\nContent-Length: {len(body)}\r\n'
            f'Cache-Control: no-cache\r\nConnection: close\r\n\r\n'.encode() + body)


async def handle(r, w):
    try:
        lines = (await r.readuntil(b'\r\n\r\n')).decode('latin-1').split('\r\n')
        method, target, _ = lines[0].split(' ', 2)
        heads = [l.split(':', 1) for l in lines[1:] if ':' in l]
        get = lambda n: next((v.strip() for k, v in heads if k.lower() == n), '')
        # Чужие сайты в браузере не должны достучаться до принтера через этот прокси.
        origin = get('origin')
        if get('host') not in LOCAL or (origin and urlsplit(origin).netloc not in LOCAL):
            answer(w, '403 Forbidden'); return
        path = unquote(urlsplit(target).path)
        if any(path == a or path.startswith(a + '/') for a in API):
            ws = get('upgrade').lower() == 'websocket'
            out = [lines[0], f'Host: {PRINTER}']
            for k, v in heads:
                if k.lower() in ('host', 'connection'): continue
                if k.lower() == 'origin': v = f' http://{PRINTER}'
                out.append(f'{k}:{v}')
            out.append('Connection: ' + ('Upgrade' if ws else 'close'))
            try:
                br, bw = await asyncio.wait_for(asyncio.open_connection(PRINTER, 80), 6)
            except (OSError, asyncio.TimeoutError):
                answer(w, '502 Bad Gateway', 'Принтер не отвечает'.encode()); return
            bw.write(('\r\n'.join(out) + '\r\n\r\n').encode('latin-1'))
            up = asyncio.create_task(pipe(r, bw))
            await pipe(br, w)
            up.cancel()
            return
        f = (DIST / path.lstrip('/')).resolve()
        if path == '/': f = DIST / 'index.html'
        if method not in ('GET', 'HEAD') or not f.is_relative_to(DIST) or not f.is_file():
            answer(w, '404 Not Found'); return
        answer(w, '200 OK', f.read_bytes(), TYPES.get(f.suffix) or mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, ConnectionError, ValueError):
        pass
    finally:
        try:
            await w.drain(); w.close()
        except Exception: pass


async def main():
    s = await asyncio.start_server(handle, '127.0.0.1', PORT)
    print(f'http://127.0.0.1:{PORT} -> {PRINTER}', flush=True)
    async with s: await s.serve_forever()

try: asyncio.run(main())
except KeyboardInterrupt: pass
