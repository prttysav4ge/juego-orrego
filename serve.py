"""Servidor estático de desarrollo para el juego completo.

Sirve TODO el proyecto desde la raíz (para que las rutas absolutas de los
assets, p. ej. /Escenario%201.png y /assets_juego/..., funcionen) y manda
cabeceras anti-caché para que cada recarga del navegador traiga siempre la
última versión de los archivos (.html / .js) mientras desarrollamos.

Uso:  python serve.py            (puerto 8000 por defecto)
      python serve.py 8080       (otro puerto)
"""
import sys
import mimetypes
import http.server
import socketserver

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

# Asegura el tipo MIME del audio (algunos Windows no traen .m4a registrado), para
# que el navegador lo reproduzca en localhost. En producción ya viene correcto.
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("audio/mpeg", ".mp3")


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Nada de caché: el navegador siempre pide el archivo fresco.
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True  # rearrancar sin esperar al cierre del socket


if __name__ == "__main__":
    with Server(("127.0.0.1", PORT), NoCacheHandler) as httpd:
        print(f"Juego completo servido en  http://127.0.0.1:{PORT}/")
        httpd.serve_forever()
