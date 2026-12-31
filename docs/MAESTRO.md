# Suite personal de apps: documento maestro

Dec 14, 2026 @Santiago

## Intención y metas

Son cinco apps pequeñas de uso diario para una sola persona, sin costo, sin cuentas y con todos los datos en su propio dispositivo. Se construyen como una sola aplicación web instalable para que compartan diseño, temas y respaldo. Sirven para el día a día y también para jugar con el diseño y las funcionalidades, y de paso quedan como pieza de portafolio.

**Metas**

- Cada app resuelve una necesidad diaria concreta en tres toques o menos.
- Todo funciona sin internet después de la primera carga.
- Un solo selector de temas cambia el aspecto de las cinco apps.
- Un respaldo en un archivo guarda y restaura todo.
- Costo mensual de cero pesos.

**No metas**

- Sin cuentas, sin sincronizar entre dispositivos, sin servidor, sin pagos, sin anuncios, sin analítica.
- Sin notificaciones push. Los avisos aparecen al abrir la app.
- No es un producto para otras personas: no hace falta multiusuario ni traducción.

**Fracaso aunque funcione**

- Una app bonita que se deja de usar porque pide demasiado mantenimiento.
- Una función que dependa de un servicio externo que pueda cobrar o desaparecer.
- Perder datos al borrar el historial del navegador sin tener un respaldo reciente.

**Cómo se sabe que la suite quedó bien**

- Se instala en el celular y abre sin internet.
- Exportar el respaldo e importarlo en un navegador limpio recupera todo, fotos incluidas.
- Cambiar de tema no recarga la página ni deja texto ilegible.
- Lighthouse de accesibilidad de 90 o más en la pantalla principal de cada app.

## Base técnica compartida

Un solo proyecto Vite con React y TypeScript, datos en IndexedDB y publicación gratuita en GitHub Pages como PWA. Las decisiones de esta sección son de quien supervisa y las herramientas de construcción las siguen tal cual.

### Herramientas

| Pieza | Elección | Por qué |
| --- | --- | --- |
| Empaquetado | Vite + React + TypeScript | Arranque rápido y sale a archivos estáticos que GitHub Pages sirve gratis |
| Rutas | react-router con HashRouter | GitHub Pages no reescribe rutas, el hash evita errores 404 al recargar |
| Datos | Dexie (IndexedDB) | Guarda fotos y datos estructurados, localStorage no alcanza para las fotos |
| PWA | vite-plugin-pwa | Instalable y con caché para abrir sin internet |
| Estilos | CSS con variables y CSS Modules, sin Tailwind | Los temas son solo cambiar variables |
| Fuentes | Paquetes @fontsource dentro del proyecto | Sin pedir fuentes a internet, funciona offline |
| Sonido | Web Audio API nativa | Sin librerías ni archivos de audio |
| Fechas | Intl y Date nativos | Una dependencia menos |

No se agrega ninguna otra dependencia sin avisar. Ninguna llamada de red en tiempo de ejecución: ni CDNs, ni analytics, ni APIs.

### Estructura de carpetas

```
suite/
  docs/MAESTRO.md          este documento exportado
  src/
    shell/                 pantalla de inicio, menú, ajustes
    core/
      db.ts                esquema Dexie y migraciones
      backup.ts            exportar e importar respaldo
      theme/               tokens y temas
      ui/                  botones, tarjetas, hojas, diálogos
    apps/
      armario/
      enfoque/
      prestamos/
      radar/
      ambiente/
```

Cada app vive solo en su carpeta y usa lo de `core`. Ninguna app importa código de otra app.

### Datos

Una sola base de datos llamada `suite`, con versión de esquema y migraciones desde el día uno. La tabla `personas` es compartida entre préstamos y radar de amigos, así una persona se crea una sola vez.

| Tabla | Dueña | Qué guarda |
| --- | --- | --- |
| ajustes | shell | tema elegido, última fecha de respaldo, preferencias |
| personas | compartida | nombre, apodo, foto opcional, cumpleaños opcional |
| prendas, outfits | armario | piezas con foto y combinaciones guardadas |
| proyectos, sesiones, sesionActiva | enfoque | proyectos, sesiones terminadas y la sesión en curso |
| prestamos | prestamos | préstamos de cosas y de dinero con sus abonos |
| amigos, contactos | radar | frecuencia deseada por persona y registro de contactos |
| mezclas | ambiente | mezclas guardadas con nombre |

Todo registro lleva `id` (uuid), `creadoEn` y `actualizadoEn` como marcas de tiempo en milisegundos.

### Respaldo

- El botón Exportar genera un archivo `suite-respaldo-AAAA-MM-DD.json` con todas las tablas y las fotos como data URL.
- El botón Importar valida la versión de esquema, muestra cuántos registros trae cada tabla y pide confirmación antes de reemplazar lo existente.
- Las fotos se reducen al subirlas: por pasos de la mitad, para no alterar la textura de la tela, y se guardan a 800×1000 px. La foto sin recorte de fondo se guarda como JPEG con calidad inicial 0.92; si quitar el fondo genera transparencia, se guarda como WebP y, si el navegador no puede generarlo, como PNG reducido. La prenda recortada se centra en el encuadre 4:5. En todos los casos el data URL guardado no supera 300 KB; si hace falta, baja primero la calidad y después el tamaño.
- Al arrancar se pide almacenamiento persistente con `navigator.storage.persist()`.
- Si pasaron más de 14 días desde el último respaldo, la pantalla de inicio lo recuerda con un aviso discreto.

### Publicación

GitHub Actions compila y publica en GitHub Pages en cada push a `main`. El repositorio puede ser privado si la cuenta lo permite, y si no, público: no contiene datos personales porque todos viven en el dispositivo.

## Sistema de diseño

Todo el aspecto sale de variables CSS, así que cambiar de tema es cambiar el atributo `data-tema` de la raíz y nada más. Ningún componente escribe un color, una fuente o una sombra a mano.

### Tokens

| Token | Uso |
| --- | --- |
| --bg | Fondo de la pantalla |
| --superficie | Tarjetas, hojas y diálogos |
| --hundido | Fondos secundarios: círculos, pistas y campos |
| --texto, --texto-suave | Texto principal y secundario |
| --accion, --accion-texto | Botón principal y su texto |
| --acento | Enlaces y foco |
| --borde, --grosor | Color y ancho de las líneas (2 px en Retro) |
| --bloque, --bloque-texto, --bloque-suave | Bloque de contraste, como la tarjeta de Ambiente |
| --lienzo, --lienzo-texto | Superficie clara detrás de la ropa, para que una prenda negra se vea en los temas oscuros |
| --proyecto-coral, -ambar, -verde, -turquesa, -azul, -violeta, -rosa, -grafito | Colores de proyecto en Enfoque; se aclaran en oscuro y retro |
| --radio-tarjeta, --radio-boton, --radio-pill | Esquinas de tarjetas, botones y píldoras |
| --sombra | Elevación de menú, hojas y diálogos |
| --fuente-titulo, --fuente-cuerpo | Tipografías |
| --app-armario a --app-ambiente | Color de cada app, solo en ilustraciones y detalles pequeños |
| --espacio-1 a --espacio-6 | 4, 8, 12, 16, 24 y 32 px |
| --texto-xs a --texto-m, --titulo-s a --titulo-xl | Tamaños de letra |
| --toque, --riel | 44 px de área táctil y 80 px de menú lateral |
| --rapido, --normal, --curva | 150 ms, 300 ms y la curva de las transiciones |
| --velo | Fondo oscuro detrás de hojas y diálogos |

Cada tema define todos los tokens que cambian con él. Los valores están en `src/core/theme/tokens.css`.

### Temas

Los valores son punto de partida. Se ajustan si algún par no llega a contraste 4.5:1 en texto de cuerpo.

| Tema | Carácter | Fondo | Texto | Acción | Acento | Título | Radio de tarjeta | Borde |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Claro | Limpio y neutro | #F6F5F1 | #1B1B1B | #1B1B1B | #2F5BEA | Bricolage Grotesque | 24 px | 1 px |
| Oscuro | Sobrio, para la noche | #101114 | #ECECEC | #F2B84B | #F2B84B | Bricolage Grotesque | 24 px | 1 px |
| Papel | Cálido, tipo imprenta | #F3EBDD | #2B2118 | #A83F29 | #A83F29 | Fraunces | 3 px | 1 px |
| Retro | Terminal verde, esquinas rectas | #0E1A12 | #CFF5D8 | #5CFF8A | #5CFF8A | Space Mono | 0 px | 2 px |

El tema por defecto sigue `prefers-color-scheme` entre Claro y Oscuro. La elección manual se guarda en `ajustes`.

### Reglas visuales

- Se diseña primero para 360 px de ancho. En escritorio el contenido se limita a una columna de 720 px.
- Áreas táctiles de 44 px como mínimo.
- Una acción principal por pantalla, siempre en la misma zona, abajo a la derecha.
- Las transiciones usan los tokens de duración. Con `prefers-reduced-motion` no hay movimiento, solo cambios de opacidad.
- Los estados vacíos llevan una ilustración propia de la app (sin cuadro "+") y una frase que invite a empezar.
- La navegación es una barra flotante en móvil y un riel lateral de 80 px con etiquetas en escritorio (desde 900 px), con iconos SVG de trazo consistente y nombre accesible.
- Encabezado: marca monograma "Suite personal" que lleva a inicio, sin enlace subrayado.
- Selector de tema: miniaturas con `data-tema` que muestran la paleta real, grupo de radio nativo accesible por teclado.
- Aviso de respaldo: línea discreta bajo el saludo, solo si hay datos en las apps.
- Temas con carácter: Papel (bordes finos, aire imprenta), Retro (borde 2px, esquinas rectas, terminal), Oscuro (capas con profundidad), Claro (casi blanco, negro, mucho aire).
- Movimiento: entrada escalonada < 500 ms, no se repite al volver; `prefers-reduced-motion` solo opacidad.

### Pantalla de inicio

Saludo dinámico según hora (Buenos días / Buenas tardes / Buenas noches) + fecha de hoy + marca monograma.

Composición asimétrica de tarjetas. A 360×740 se ven las cinco apps sin desplazarse.

- **Armario**: ancho completo, chaqueta grande recortada en el borde y dos círculos con pantalón y zapato.
- **Las otras cuatro**: dos filas de anchos distintos, cada una con su ilustración. Ambiente usa el bloque de contraste.

| App | Ilustración | Frase sin datos |
| --- | --- | --- |
| Armario | Chaqueta en gancho, pantalón y zapato; con prendas, el outfit de hoy | Añade tu primera prenda |
| Enfoque | Anillo de tiempo | Empieza una sesión |
| Préstamos | Dos pesos en una balanza | Anota el primero |
| Radar | Órbitas con puntos | Suma a alguien |
| Ambiente | Ondas superpuestas | Crea tu primera mezcla |

El aviso de respaldo dice "Aún no tienes un respaldo." o "Tu respaldo tiene más de 14 días.", con un enlace a ajustes.

## Armario digital

Sirve para decidir qué ponerse en menos de un minuto y para ver qué ropa no se está usando. Es la primera app que se construye después de la base.

### Pantallas

1. Armario: grilla de prendas con filtros por tipo, color, ocasión y clima.
2. Nueva prenda: foto desde cámara o galería, y campos de tipo, color, ocasión, clima, formalidad y nota. Con los mismos campos se edita una prenda guardada, sin perder su historial de uso.
3. Outfit de hoy: propone una combinación, con botón para pedir otra y candado para fijar una prenda y cambiar el resto. Desde aquí se llega a Armar a mano y a la Maleta.
4. Outfits guardados: combinaciones con fecha, ocasión y nota, y las armadas a mano para después. Cualquiera se puede volver a usar hoy.
5. Uso: cuántas veces se puso cada prenda, cuáles llevan más de 60 días sin salir y el costo por uso de las que tienen precio.
6. Armar a mano: se elige una prenda por tipo y se usa hoy o se guarda.
7. Maleta: según días, climas y planes propone un outfit por día y una lista para ir marcando lo empacado.

8. Maniquí: el outfit de Hoy, Armar a mano y Guardados se puede ver puesto sobre una silueta 2D, y cada prenda se ajusta con el dedo.

### Datos

| Registro | Campos |
| --- | --- |
| prenda | foto, nombre, tipo (superior, inferior, calzado, capa, accesorio), color principal, ocasiones, clima (cálido, templado, frío), formalidad de 1 a 5, veces usada, último uso, nota, precio en pesos enteros (opcional), en lavado, ajuste en el maniquí (posición, tamaño y lugar) |
| outfit | ids de prendas, fecha (vacía si se armó a mano y no se ha usado), ocasión, clima, nota |

El outfit de hoy (fecha, filtros, prendas, candados y uso) se guarda en `armarioHoy`, un campo del registro único de `ajustes`. La maleta actual va igual, en `armarioMaleta`; hay una a la vez. La vista elegida (collage o maniquí) y la silueta van en `armarioManiqui`. No se crea otro registro en esa tabla.

### Reglas

- La sugerencia filtra por la ocasión y el clima que se elijan en pantalla. El clima se elige a mano, sin consultar ninguna API.
- Un outfit lleva una prenda superior, una inferior y calzado. La capa y el accesorio son opcionales.
- No repite prendas usadas hoy ni en los 3 días anteriores, contados con la fecha local. Una prenda con candado sí puede repetirse.
- La sugerencia se mantiene todo el día, hasta pedir otra o cambiar los filtros. Con clima frío prefiere incluir capa.
- Los colores neutros (negro, blanco, gris, beige, azul marino) combinan con todo. No más de dos colores no neutros por outfit.
- Las formalidades de las piezas de un mismo outfit no se separan más de un punto.
- El botón Me lo puse suma una vez de uso a cada prenda y guarda el outfit con la fecha. El outfit sigue en pantalla ese día y se puede deshacer.

- La ropa en lavado no sale en las sugerencias ni se puede elegir para hoy. Se marca al terminar el día o desde el detalle, y se limpia toda junta en Prendas.
- Armar a mano no bloquea por reglas de color o formalidad, solo aconseja. Guardar un armado no suma uso.
- Costo por uso es el precio dividido entre las veces usada. Sin usos se muestra como sin estrenar.
- La maleta cumple las mismas reglas de color y formalidad cada día. Cambia de prenda superior mientras haya, repite cada inferior hasta dos veces y repite calzado y capa. No tiene en cuenta los días de descanso.

- El maniquí solo viste prendas con el fondo quitado; las demás se listan con un enlace para quitárselo.
- Cada prenda se acomoda sola según su contorno. El ajuste a mano se guarda en la prenda y se borra si cambia la foto.
- El maniquí se dibuja en el dispositivo, sin internet ni IA. La ropa no se amolda al cuerpo.

### Para jugar con el diseño

- La grilla puede verse como catálogo, como perchero horizontal o como lista compacta.
- El outfit se arma como un collage fijo: superior arriba, inferior en medio, calzado abajo.
- Al pedir otro outfit las piezas cambian con un giro de tarjeta.
- En el tema Papel toda la app se ve como un lookbook impreso.

### Listo cuando

- Se cargan 30 prendas con foto en menos de 10 minutos.
- Se llega a un outfit sugerido en dos toques desde la pantalla de inicio.
- Una foto pesada de 6 MB queda guardada en menos de 300 KB.
- Marcar Me lo puse actualiza el uso y el outfit aparece en Guardados.
- Todo funciona sin internet y entra en el respaldo.

### Ideas pendientes

- Chat con IA. Falta que Santi vea opciones y costos, porque hoy la suite no usa red ni servicios externos.

## Temporizador de enfoque

Sirve para ver a dónde se va realmente el tiempo de estudio y trabajo, repartido por proyecto. Se construye después del armario.

### Pantallas

1. Hoy: temporizador grande, selector de proyecto, modo pomodoro (25 min de enfoque y 5 de descanso) o modo libre, y botones de pausa y terminar.
2. Proyectos: crear, renombrar y colorear proyectos, con una meta semanal de horas opcional.
3. Historial: gráfica de la semana con barras por proyecto, total de horas y lista de sesiones que se pueden editar o borrar.
4. Sesión manual: para registrar un rato que se olvidó iniciar.

### Datos

| Registro | Campos |
| --- | --- |
| proyecto | nombre, color, meta semanal en horas (opcional), archivado |
| sesión | proyecto (o ninguno), inicio, fin, milisegundos en pausa, tipo (enfoque o descanso), nota |
| sesionActiva | proyecto, hora de inicio, modo, lista de pausas (hora de pausa y de reanudación) |

### Reglas

- El tiempo transcurrido se calcula como la hora actual menos la hora de inicio y las pausas. Nunca con un contador que sume segundos, porque se atrasa cuando la pestaña queda en segundo plano.
- La sesión activa se guarda al iniciar. Si se cierra la app y se vuelve a abrir, sigue contando bien.
- Un bloque de pomodoro se cierra en el minuto exacto en que se cumple, aunque la app estuviera cerrada.
- Una sesión cuenta completa en el día en que empezó. Los descansos se guardan, pero no suman en los totales.
- El último proyecto, el modo y el último bloque terminado van en `enfoque`, un campo del registro único de `ajustes`.
- Las sesiones de menos de 1 minuto se descartan al terminar.
- Al acabar un bloque suena un tono generado con Web Audio y vibra el celular si el navegador lo permite. Con la pantalla bloqueada el navegador puede no sonar; el modo pantalla completa la mantiene encendida.
- La semana empieza el lunes. Las horas se muestran en la zona horaria del dispositivo.
- Editar una sesión recalcula los totales del día y de la semana.

### Para jugar con el diseño

- El temporizador puede ser un anillo que se vacía, un reloj de arena o una barra de energía.
- El color del proyecto activo tiñe toda la pantalla mientras corre la sesión.
- La gráfica de la semana puede ser barras apiladas o un calendario de calor tipo contribuciones.
- Un modo pantalla completa muestra solo el tiempo, para dejar el celular apoyado en la mesa.

### Listo cuando

- Iniciar una sesión toma dos toques desde la pantalla de inicio.
- Cerrar la app durante 10 minutos con una sesión activa y reabrirla muestra 10 minutos más.
- El total de cada día coincide con la suma de sus sesiones.
- Una sesión editada a mano cambia la gráfica al instante.
- Todo entra en el respaldo.

## Libro de préstamos

Sirve para no perder de vista qué cosas y cuánta plata se prestaron, a quién y desde cuándo, y también lo que a uno le prestaron. Se construye tercero y es el primero en usar la tabla de personas, que después comparte con el radar de amigos.

### Pantallas

1. Lista: dos pestañas, Me deben y Debo. Los pendientes van primero y los vencidos arriba.
2. Nuevo préstamo: dirección (presté o me prestaron), tipo (cosa o dinero), persona, descripción o monto, fecha, fecha de devolución opcional y foto opcional.
3. Detalle: abonos para los préstamos de dinero, botón de marcar devuelto, historial y un botón que copia un recordatorio amable para pegar en WhatsApp.
4. Por persona: saldo neto con cada persona y todos sus préstamos.

### Datos

| Registro | Campos |
| --- | --- |
| préstamo | dirección, persona, tipo, descripción, monto, fecha, fecha límite, estado, abonos (fecha y monto), fecha de devolución, foto |
| persona | tabla compartida con el radar: nombre, apodo, foto, cumpleaños |

### Reglas

- El saldo de un préstamo de dinero es el monto menos la suma de los abonos. Cuando llega a cero el préstamo pasa solo a devuelto.
- Los montos se guardan como enteros en pesos y se muestran con separador de miles, sin decimales.
- Un préstamo con fecha límite pasada se marca vencido con un color suave, no con alarma.
- Al abrir la app se muestra un resumen: cuánto te deben y cuánto debes en total.
- El mensaje de recordatorio se arma con el nombre y lo prestado. La app solo lo copia, no envía nada.
- Crear una persona nueva desde aquí la deja disponible en el radar de amigos.

### Para jugar con el diseño

- Cada préstamo puede verse como un pagaré o recibo con borde de papel.
- Al marcar devuelto aparece un sello DEVUELTO con una animación corta.
- Un indicador tipo termómetro muestra cuánto falta por cobrar de cada deuda.
- El resumen puede ser dos cifras grandes enfrentadas, lo que te deben y lo que debes.

### Listo cuando

- Registrar un préstamo de dinero toma tres campos: persona, monto y dirección.
- Cada abono cambia el saldo y los totales de inmediato, y el último abono lo marca devuelto.
- El total del resumen coincide con la suma de los saldos pendientes.
- Una persona creada aquí aparece en el radar sin duplicarse.
- Todo entra en el respaldo.

## Radar de amigos

Sirve para que ninguna amistad se enfríe por descuido: cada persona tiene una frecuencia de contacto deseada y la app muestra a quién ya le toca escribir. Se construye cuarto y reutiliza la tabla de personas.

### Pantallas

1. Radar: tú al centro y cada persona como un punto. Entre más tiempo sin hablar respecto a su frecuencia, más lejos del centro y más apagado el color.
2. Lista: las mismas personas ordenadas por a quién le toca primero.
3. Persona: frecuencia deseada, último contacto, cumpleaños, notas, temas pendientes para hablar e historial de contactos.
4. Registrar contacto: un toque en Hablamos hoy, con fecha editable y nota opcional.

### Datos

| Registro | Campos |
| --- | --- |
| amigo | persona (tabla compartida), frecuencia deseada en días (7, 15, 30, 60 o 90), notas, temas pendientes |
| contacto | amigo, fecha, medio (llamada, chat, en persona), nota |

### Reglas

- El estado de cada amigo es el cociente entre los días desde el último contacto y su frecuencia deseada.
- Menos de 0.7 es al día, entre 0.7 y 1 es pronto, y más de 1 es toca escribirle.
- Un amigo sin ningún contacto registrado cuenta desde la fecha en que se agregó.
- Los cumpleaños de los próximos 14 días suben al inicio de la lista, sin importar el estado.
- La app no avisa fuera de ella. La pantalla de inicio muestra los tres primeros de la lista al abrir.
- Registrar un contacto mueve el punto de esa persona hacia el centro al instante.

### Para jugar con el diseño

- El radar puede ser un sistema solar con órbitas, un radar de sonar con barrido o un jardín donde cada amigo es una flor.
- Un pulso suave marca a quienes ya les toca. Con movimiento reducido el pulso se cambia por un borde.
- Al registrar un contacto, el punto vuelve al centro con una animación corta.
- La vista de lista puede mostrar tarjetas con foto grande para reconocer a la gente de un vistazo.

### Listo cuando

- Registrar un contacto toma un toque.
- Cambiar la frecuencia de una persona reordena la lista y el radar sin recargar.
- Un cumpleaños a 10 días aparece arriba.
- Una persona creada en el libro de préstamos puede agregarse al radar sin duplicarse.
- Todo entra en el respaldo.

## Mezclador de ambiente

Sirve para armar un fondo sonoro propio para estudiar, trabajar o dormir, sin anuncios ni suscripción. Es la última app y la más libre en diseño. Todos los sonidos se generan con Web Audio, así que no hay archivos de audio que descargar ni licencias que revisar.

### Pantallas

1. Mezcla: un deslizador por sonido, volumen general y botón de reproducir o pausar.
2. Guardadas: mezclas con nombre que se cargan con un toque.
3. Apagado: temporizador de 15, 30 o 60 minutos que baja el volumen poco a poco hasta cero.

### Sonidos de la primera versión

| Sonido | Cómo se genera |
| --- | --- |
| Lluvia | Ruido blanco filtrado con paso alto suave |
| Viento | Ruido con filtro cuya frecuencia se mueve despacio con un oscilador lento |
| Olas | Ruido con el volumen subiendo y bajando en ciclos de 8 a 12 segundos |
| Ruido marrón | Ruido de graves, tipo motor lejano |
| Ruido rosa | Ruido equilibrado, más suave que el blanco |
| Fogata | Chasquidos cortos en momentos aleatorios sobre un fondo grave |

### Datos

| Registro | Campos |
| --- | --- |
| mezcla | nombre, nivel de 0 a 1 por cada sonido, volumen general |
| ajustes | última mezcla usada y su estado |

### Reglas

- El audio empieza solo después de un toque del usuario, porque los navegadores bloquean el sonido automático.
- Cada sonido es un buffer de ruido de unos 10 segundos que se repite en bucle. El corte debe ser imperceptible.
- Al reproducir y al pausar el volumen sube y baja en 1.5 segundos para evitar chasquidos.
- Los controles del reproductor aparecen en la pantalla de bloqueo con Media Session.
- Limitación conocida: en iPhone el sistema puede pausar el audio de una PWA con la pantalla apagada. Se prueba en el dispositivo real y se anota el resultado.
- Con todos los niveles en cero no hay procesamiento de audio activo.

### Para jugar con el diseño

- Cada deslizador puede ser una escena: gotas que caen más rápido con la lluvia, llama que crece con la fogata, ondas que suben con las olas.
- El fondo de la app cambia de color y movimiento según la mezcla activa.
- Un modo noche baja el brillo y deja solo el temporizador de apagado.
- Las mezclas guardadas pueden tener una miniatura generada con los colores de sus sonidos.

### Listo cuando

- Tres sonidos mezclados suenan 30 minutos sin cortes ni chasquidos.
- Guardar una mezcla y cargarla después restablece cada nivel.
- El temporizador de apagado baja el volumen de forma gradual y detiene el audio.
- Con la app cerrada y reabierta, la última mezcla queda lista para reproducir.
- Todo entra en el respaldo.

## Orden de construcción y revisión

Se construye en seis pasos, uno a la vez, y no se empieza el siguiente hasta que el anterior cumple su lista de Listo cuando.

1. Base: pantalla de inicio, base de datos con todas las tablas, los cuatro temas, respaldo y publicación. Listo cuando los temas cambian en vivo, el respaldo exporta e importa sin errores y la PWA se instala desde GitHub Pages.
2. Armario digital.
3. Temporizador de enfoque.
4. Libro de préstamos, que es el primero en usar la tabla de personas.
5. Radar de amigos, que reutiliza esas personas.
6. Mezclador de ambiente.

### Qué trae cada entrega

- Los archivos cambiados o el diff, y una captura de la app en dos temas distintos.
- La lista de Listo cuando de esa ficha, con cada punto marcado como cumple o no cumple y la forma en que se probó.
- Cualquier dependencia nueva o decisión que se haya cambiado respecto a este documento, con la razón.

### Cómo se revisa

Se contrasta la entrega con la ficha y con la base. Los hallazgos se clasifican en tres:

| Tipo | Qué significa | Qué pasa |
| --- | --- | --- |
| Bloquea | No cumple un Listo cuando, pierde datos o necesita internet | Se corrige antes de seguir |
| Ajustar | Funciona pero rompe una regla del diseño o de la estructura, por ejemplo un color escrito a mano | Se corrige antes de la siguiente app |
| Nota | Mejora opcional | Queda anotada para después |

Si una herramienta propone cambiar algo de este documento, como otra librería o otra estructura de datos, se trae a la conversación antes de aceptarlo.

Para que la revisión lea el repositorio directo, se conecta la carpeta del proyecto en la app de escritorio. Si no, se pegan los archivos o se suben en la conversación.

## Prompts para opencode y antigravity

Primero se exporta este documento a Markdown y se guarda en el repositorio como `docs/MAESTRO.md`. Cada prompt va precedido del bloque común y se pega en una sesión nueva por tarea.

### Bloque común

```text
Trabajas en el repositorio de una suite personal de apps web. Lee docs/MAESTRO.md completo antes de escribir código.
Reglas fijas:
- No leas ni abras archivos .env.
- No agregues dependencias que el documento no mencione sin avisarme antes.
- Ninguna llamada de red en tiempo de ejecución.
- Colores, fuentes, espacios y sombras salen solo de los tokens del sistema de diseño.
- Cada app vive en su carpeta de src/apps y no importa código de otra app.
- Implementa solo la tarea de abajo. No adelantes otras apps.
Al terminar: corre el build y los linters, y responde con (1) archivos creados o cambiados, (2) cada punto de Listo cuando marcado como cumple o no cumple, con la forma en que lo probaste, (3) cualquier decisión que difiera del documento y por qué.
```

### Paso 1: Base

```text
Tarea: la base de la suite. Implementa las secciones Base técnica compartida y Sistema de diseño.
Crea el proyecto Vite con React y TypeScript, HashRouter, Dexie con todas las tablas y la migración de la versión 1, la pantalla de inicio con navegación inferior y una pantalla vacía por cada app, los cuatro temas con selector, la exportación e importación del respaldo con validación de versión, la PWA y el workflow de GitHub Actions para publicar en GitHub Pages.
Escribe pruebas para el respaldo: exportar, vaciar, importar y comprobar que los datos son iguales.
```

### Paso 2: Armario digital

```text
Tarea: la app Armario digital, solo la sección Armario digital del documento, en src/apps/armario.
Las fotos se reducen con canvas a 1000 px de lado mayor y JPEG 0.8 antes de guardarse.
La lógica de sugerencia de outfits va en funciones puras separadas de la interfaz y con pruebas unitarias para cada regla de combinación.
```

### Paso 3: Temporizador de enfoque

```text
Tarea: la app Temporizador de enfoque, solo esa sección, en src/apps/enfoque.
El tiempo se calcula con la hora actual y no con un contador. El cálculo del tiempo transcurrido con pausas va en una función pura con pruebas, incluido el caso de cerrar y reabrir la app con una sesión activa.
```

### Paso 4: Libro de préstamos

```text
Tarea: la app Libro de préstamos, solo esa sección, en src/apps/prestamos.
Usa la tabla compartida de personas. La lógica de saldo, abonos y paso automático a devuelto va en funciones puras con pruebas, incluidos abonos que suman exactamente el monto y abonos que lo superan.
```

### Paso 5: Radar de amigos

```text
Tarea: la app Radar de amigos, solo esa sección, en src/apps/radar.
Reutiliza la tabla compartida de personas sin duplicar registros. El cálculo del estado (al día, pronto, toca) y la prioridad de cumpleaños van en funciones puras con pruebas.
```

### Paso 6: Mezclador de ambiente

```text
Tarea: la app Mezclador de ambiente, solo esa sección, en src/apps/ambiente.
Todos los sonidos se generan con Web Audio, sin archivos de audio. Los generadores de buffers de ruido van en funciones separadas de la interfaz. Indica explícitamente en la respuesta qué no pudiste probar sin oído humano, como la ausencia de cortes en el bucle, para que se pruebe a mano.
```
