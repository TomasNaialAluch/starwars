# Tajo estelar

Trivia de Star Wars para el celular: elegís un sable de luz y cortás el panel con la respuesta correcta.
Hecha por fans, sin relación oficial con la saga.

- **Jugar:** desde esta carpeta corré `python -m http.server 5010 -d public` y abrí `http://localhost:5010`. Si abrís `index.html` suelto anda igual, pero sin los sonidos del sable.
- **Publicar:** `firebase deploy --only hosting` sube la carpeta `public` al proyecto `starwars-5bd8f`. La conexión está en `public/firebase.js`.
- **Personalizar:** el nombre, el mensaje final y las preguntas están en `public/preguntas.js`. También podés pasar el nombre en el link: `?para=Juli`.
- **Dificultad:** los segundos por pregunta (`SEGUNDOS`) están al principio de `public/juego.js`.
- **Sonidos del sable:** están en `public/sable.mp3`; `CLIPS`, en `public/juego.js`, dice dónde empieza cada uno.
- **Intro:** al tocar "Jugar" se ve `public/escenas/intro.mp4` desde la cabina de una nave. `RECORRIDO`, en `public/juego.js`, dice hacia dónde mira la cámara en cada momento. La palanca, las flechas o inclinar el celular suman un poco de movimiento. El giroscopio necesita https.
- **Escenas:** cada partida pasa los videos de `public/escenas/` en orden y hace una pregunta de cada uno. Las preguntas están en `ESCENAS`, en `public/preguntas.js`. En pantallas verticales avisa que hay que girar el celular y la escena se dibuja de costado, a pantalla completa.
- **Música:** es `public/musica.mp3`. Suena desde el menú, se pausa en las escenas y sigue desde donde quedó. El volumen inicial de música y efectos está en `VOL`, en `public/juego.js`.
- **Fondo:** es `public/fondo.jpg`. `FOCO`, en `public/juego.js`, define qué parte del ancho se ve en celular.
