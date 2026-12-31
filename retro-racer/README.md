# Retro Racer — AxByZ OS

Adaptación de https://github.com/simondiep/retro-racer, revisión
07d6a46b27b9f5aa448ab807a45b60a55380fb0b. Conserva
la música, la carretera segmentada y la proyección pseudo-3D.
`road.js` y `canvas-view.js` adaptan el código del repositorio.
El bucle original se sustituye por una simulación fija de 60 pasos por segundo.

## Controles y reglas

- Flechas / WASD: acelerar, frenar y cambiar de carril.
- Usa C, espacio o MISIL para lanzar misiles. Empiezas con 20. Los iconos de
  misil con punta roja dan 5 más, hasta 40.
- Pulsa R o NITRO una vez para gastar la carga hasta agotarla. Otra pulsación
  corta el impulso y conserva el resto. Al agotarse, la siguiente recarga
  queda disponible hasta que vuelvas a pulsar. Empiezas al
  100 % y puedes utilizar cualquier fracción. Una barra completa dura 3 s.
  Destruir un auto con un disparo añade 15 puntos hasta 100, incluso durante
  el impulso. No hay reserva adicional, recogidas de nitro ni recarga por tiempo.
- Un tanque lleno permite recorrer 2 km. Cada bidón verde añade 25 puntos de
  gasolina (hasta 500 m), con tope de 100 %. Detenerse conserva el combustible.
  Hay misiles y bidones alternados cada 160 m desde el metro 90.
- Los tres corazones indican las vidas restantes. Tras chocar tienes 1,4 s de
  protección. Un mismo auto solo puede quitar una vida por encuentro.
- P / Escape: pausa. Enter: iniciar / continuar. Reiniciar: nueva carrera.
- A la izquierda, NITRO y MISIL sobre los dos giros. A la derecha, ACELERAR ocupa ambas filas. Puedes mantener varios botones a la vez. Suelta el acelerador para perder velocidad. Con teclado, ↓ o S frenan.
- Cada toque en esos cinco controles solicita un pulso de 50 ms en móviles con la API de vibración. Probar solicita un pulso de 180 ms. El resultado indica si el navegador aceptó la petición. La vibración física depende del equipo y de sus ajustes. Sin soporte, el control queda desactivado. Al deslizar el dedo a otra flecha o al acelerador, el control cambia y se solicita otro pulso. Se puede acelerar con el otro dedo. Pasar por el espacio entre botones mantiene la dirección. Misil y nitro requieren una pulsación directa. Mantener, soltar o usar el teclado o el ratón no produce pulsos adicionales. En la ayuda (?) puedes probar o desactivar la vibración. El navegador recuerda tu elección.
- El botón de las cuatro esquinas activa la pantalla completa. Si el navegador no la permite, el juego aprovecha el área disponible y oculta el escritorio. Se sale con el mismo botón o con Escape.
- Máximo normal de 320 km/h y de 450 km/h con nitro. Aceleración de 0–320 km/h
  en unos 1,37 s y de 320–450 km/h en 0,28 s. Al terminar
  el nitro, conserva unos 401 km/h tras 3 s con el acelerador y sigue bajando
  gradualmente hasta 320 km/h (unos 8 s en total, sin frenar ni chocar).
  Al soltarlo decae más rápido y el freno permite reducirla inmediatamente.
  Salida de 1 s. La separación media entre nuevos autos baja de 112 m a 30 m
  en unos 5 km y se mantiene al cambiar de vuelta.
- Los rojos buscan tu posición lateral entre 205 m y 24 m. Los verdes eligen
  un carril vecino cada 0,54 a 0,99 s. Amarillos y naranjas circulan despacio,
  blancos y violetas a ritmo medio, azules y celestes más rápido.
- Al disparar en el aire el misil baja hasta la pista en 55 m como máximo.
  Si hay un auto más cerca en la trayectoria, el descenso se acorta.
  BAJAS cuenta solo vehículos destruidos con misiles durante la carrera.
- El recorrido de 4,8 km se repite con tramos de 1,6 km y sin límite de tiempo.
  La partida termina al tercer choque o al quedarse sin gasolina.
- Usa el trofeo o T para abrir el Top 10. Las partidas terminadas se ordenan
  por distancia y muestran piloto, metros, bajas y velocidad máxima. Puedes
  elegir apodo antes de jugar o asignarlo a tu marca al acabar. Se conserva
  en el mismo navegador y origen con la clave `axbyz-racer-top10-v1`. El récord
  previo de `axbyz-racer-distance-best` también se lee y actualiza. Para
  cambiar de equipo o limpiar el navegador, descarga una copia JSON y usa
  Restaurar copia. Se combinan las diez mejores sin duplicar las partidas.
- Pausa automática al perder foco u ocultar la página.
- Seis elevaciones suaves. A partir de 162 km/h puede despegar en las crestas;
  el salto depende de la curvatura y de la velocidad, con gravedad y aterrizaje.
  La sombra permanece en la pista. Con suficiente altura puedes pasar sobre autos.

## Sprites

Lámina aportada por el usuario: Ferrari F40 de Turbo OutRun (Mega Drive / Genesis),
sprites Tiertex, rip de Yawackhary. Se editó el fondo con la herramienta integrada
ImageGen y se guardó el PNG con alfa en `assets/images/f40-transparent.png`. El original permanece
intacto en los adjuntos. Especificación/prompt de edición en
`assets/images/f40-edit-prompt.txt`.

`car-sprites.js` recorta las vistas traseras y de giro, alinea los neumáticos y
aplica la paleta al cargar: negro exclusivo para todas las vistas del jugador;
rojo, amarillo, azul, verde, violeta, naranja, blanco y cian para el tráfico.
Se conservan transparencias, pasajeros, neumáticos, parabrisas y cromados.

## Geometría

El canvas ajusta su resolución al espacio disponible y amplía cada píxel con
un factor entero de píxeles físicos. La carretera se rasteriza por filas y las
imágenes usan muestreo sin suavizado. `scenery.js` dibuja el atardecer, montañas,
árboles y terreno. `arcade-view.js` incluye dos siluetas dibujadas a mano para
conservar las luces del tráfico lejano. `instruments.js` contiene los iconos,
la fuente de píxeles, los indicadores, las recogidas y los avisos.

`roadAt(z)` devuelve el centro, la tangente y la curvatura de una carretera con
rectas y siete giros con entrada/salida cosenoidal. La proyección resta el centro
y la tangente en la posición del jugador; esto evita el desplazamiento lateral
erróneo después de los giros. Jugador, rivales y proyectiles comparten coordenadas
relativas al mismo camino. La conducción asistida acompaña las curvas y el
jugador controla el carril. El sprite de giro usa la curvatura real y la dirección
pulsada. Los disparos siguen el carril, comprueban el tramo recorrido contra el
movimiento de cada auto e impactan únicamente en el primer objetivo.

`elevationAt(z)` usa seis lomos seno a la cuarta potencia, con altura, pendiente
y curvatura continuas al entrar/salir. La proyección utiliza esa misma elevación.
La visibilidad se calcula desde cerca hacia el horizonte; las cimas ocultan
carretera y objetos lejanos. El jugador despega cuando la aceleración descendente
que exige la cresta supera la gravedad y aterriza al volver a tocar el terreno.

## Módulos activos y verificación

`config.js`, `road.js`, `canvas-view.js`, `race-model.js`, `arcade-view.js`,
`scenery.js`, `instruments.js`, `arcade-controls.js`, `car-sprites.js` y `main.js`. `controls.js` permanece como referencia histórica
sin importarse. Los recursos se cargan desde `/retro-racer/`.

Desde la raíz de AxByZ OS: `node tools/test-retro-racer.mjs` y `npm run build`.
Las pruebas cubren continuidad y dirección de curvas, alineación de carriles,
aceleración, tráfico, impactos, recarga, pausa, reinicio, seis elevaciones a tres
velocidades, ambos finales y una carrera de 10 km. `tools/check-retro-racer-render.mjs` comprueba
alfa, paletas y renderiza el juego con Canvas (requiere `@napi-rs/canvas` y `pngjs`;
admite como argumento la ruta de sus node_modules).

## Créditos

El jugador utiliza el sprite 3 de la fila superior como vista normal, sin alternar
carrocerías al acelerar. El 2 muestra el giro leve a la izquierda y el 1 el fuerte;
sus reflejos horizontales sirven para la derecha. Durante el salto se usa el 7.
No se usan los demás sprites. Todas las vistas mantienen un lienzo común y base
de neumáticos; la dirección se suaviza en el paso de simulación.

- Juego base: simondiep / Retro Racer (paquete original declarado MIT).
- Sprites activos: Ferrari F40, Turbo OutRun / Tiertex, rip Yawackhary; lámina aportada por el usuario.
- Idea original: Jake Gordon, https://codeincomplete.com/posts/javascript-racer/
- Música: Josh Penn-Pierson, https://github.com/OpenSourceMusic/The-Chip-Life
- Integración, curvas, tráfico, combate y controles táctiles: AxByZ OS.
