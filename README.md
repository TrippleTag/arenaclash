# ARENA CLASH Online

## Contenido
- `index.html`: frontend del juego para GitHub Pages.
- `server.js` + `package.json`: servidor Node.js / Socket.IO para Render.

## 1. Publicar el backend en Render
1. Crea un repositorio GitHub nuevo, por ejemplo `arena-clash-online`.
2. Sube `server.js` y `package.json` a la raíz del repositorio.
3. En Render: **New → Web Service** y conecta ese repositorio.
4. Configura:
   - Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance: Free (si está disponible en tu cuenta)
5. Despliega y copia la URL HTTPS que te dé Render, por ejemplo `https://arena-clash-online.onrender.com`.
6. Abre la URL raíz: debe responder con JSON y `status: ok`.

## 2. Publicar el juego en GitHub Pages
1. Sube `index.html` a tu repositorio web y renómbralo `index.html` si hace falta.
2. En GitHub: **Settings → Pages → Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/root`.
4. Guarda y abre la URL de GitHub Pages.

## 3. Conectar
1. Abre el juego en ambos ordenadores.
2. En el cuadro de URL pega la URL HTTPS de Render.
3. Para jugar con alguien concreto: un jugador pulsa **Crear sala** y comparte el código; el otro lo introduce y pulsa **Unirme con código**.
4. Para emparejamiento público: ambos pulsan **Buscar rival**. El primero espera en cola y el segundo completa la pareja.
5. El anfitrión configura habilidades, pasivas y mapa y pulsa comenzar.

## Controles
- Jugador 1 (anfitrión): A/D mover, W saltar, F atacar, Q/E habilidades, R habilidad especial del Guantelete.
- Jugador 2 (invitado): ←/→ mover, ↑ saltar, L atacar, K/O habilidades, P habilidad especial del Guantelete.

## Limitaciones importantes de esta primera versión
El servidor coordina salas, emparejamiento y retransmisión de controles. La simulación del combate se ejecuta en ambos navegadores usando la misma semilla aleatoria y configuración inicial; no es todavía un servidor autoritativo. Según la latencia, el navegador o eventos aleatorios dependientes del tiempo, pueden aparecer pequeñas diferencias de posición/estado. Para un multijugador competitivo robusto habría que mover la simulación al servidor y sincronizar estados completos con reconciliación.
