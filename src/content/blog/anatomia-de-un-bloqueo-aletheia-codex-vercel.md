---
title: 'Anatomía de un bloqueo: Aletheia Codex y el límite de Vercel'
description: 'Qué pasó cuando el lector expuso 23.184 variantes, cómo se agotó la memoria de Vercel y qué aprendimos.'
pubDate: 2026-12-04
tags: ['infraestructura', 'vercel', 'aletheia', 'seguridad', 'teología']
draft: false
showCitation: true
---

*Un informe en primera persona: qué sabemos, qué inferimos y qué no podemos probar. Los datos se verificaron el 4 de diciembre de 2026; el estado de la cuenta puede cambiar.*

El 26 de noviembre de 2026, a las 06:01 de la mañana en Chile, Vercel bloqueó todo el equipo `jhngtrrzs-projects`. No fue una caída, ni un cobro, ni un error de despliegue. Fue el límite de uso justo del plan Hobby: `FAIR_USE_LIMITS_EXCEEDED`, con `fluidDuration` como causa inmediata. En pocas horas, siete sitios que funcionaban —Codex, Arcs, Studio, Timeline, Chat, Gateway y Reader— comenzaron a responder `402 Payment Required`. La página que antes leía hebreo, griego y latín se convirtió en un mensaje de texto plano: `DEPLOYMENT_DISABLED`.

Ese contraste —la riqueza del texto frente a la pobreza del error— es el origen de este artículo. No escribo para acusar a nadie. Escribo para reconstruir lo que pasó, separar lo que puedo probar de lo que solo puedo inferir y dejar un registro útil para quien administre un proyecto pequeño con presupuesto pequeño. La pregunta de fondo no es solo técnica: ¿cómo se sirve una Palabra que no cabe en un plan gratuito?

## Nota metodológica

A lo largo del texto distingo tres niveles de evidencia:

- **Confirmado:** datos que obtuve de la API de Vercel, del código del repositorio, de Git o de las cabeceras HTTP.
- **Secundario:** cifras que provienen de los análisis previos del 26 de noviembre. No pude contrastarlas todas con la API, pero las conservo porque son parte del expediente.
- **Inferido:** reconstrucciones probabilísticas. Las marco como tales y explico qué evidencia las sostendría o las refutaría.

Esta distinción no es un gesto académico. Es la diferencia entre un informe forense y una teoría de conspiración.

## Resumen

1. Vercel bloqueó el equipo completo, no un proyecto, por superar el límite de memoria aprovisionada de Fluid Compute. La reactivación automática está prevista para el 26 de diciembre a la misma hora, pero no está garantizada.
2. Aletheia Codex concentró el consumo: entre el 24 y el 26 de noviembre generó el **98,0%** de las GB-h de ejecución del equipo, el **97,6%** de las invocaciones y el **88,1%** de los *cache misses*.
3. La causa inmediata, según los análisis previos y el patrón de uso, fue un rastreador que recorrió las variantes de lectura. La causa de fondo fue de diseño: **1.449 capítulos × 16 estados = 23.184 URLs**, cada una con una renderización completa desde un contenedor SSR que se mantiene aprovisionado mientras dura la petición.
4. El `robots.txt` y el bloqueo de variantes llegaron **seis horas después** del bloqueo y con `[skip vercel]`, así que nunca se desplegaron en el proyecto pausado.
5. No puedo afirmar que haya sido un ataque dirigido. Tampoco puedo descartarlo. El patrón es compatible con un crawler legítimo que siguió enlaces; sin logs de IP/ASN, la intención es invisible.

## 1. Los hechos confirmados

La siguiente tabla resume el expediente. Las fuentes primarias son la API de Vercel, el repositorio `bibleol-astro` y las respuestas HTTP del 3 de diciembre.

| Hecho | Dato | Fuente | Nivel |
|---|---|---|---|
| Bloqueo del equipo | `FAIR_USE_LIMITS_EXCEEDED`, `fluidDuration` | API de Vercel (`softBlock`) | Confirmado |
| Fecha del bloqueo | 2026-11-26 09:01:19 UTC / 06:01:19 Chile | API de Vercel | Confirmado |
| Reactivación prevista | 2026-12-26 09:01:19 UTC / 06:01:19 Chile | API de Vercel | Confirmado |
| Estado del proyecto | `aletheia-codex` con `paused: true` | API de Vercel | Confirmado |
| Deployment deshabilitado | `402 DEPLOYMENT_DISABLED` | `curl` al deployment | Confirmado |
| Consumo de Codex | 3,72 GB-h de 3,80 del equipo (98,0%) | API de uso, 24–26 nov | Confirmado |
| Invocaciones de Codex | 22.089 de 22.639 (97,6%) | API de uso | Confirmado |
| *Cache misses* de Codex | 22.427 de 25.469 (88,1%) | API de uso | Confirmado |
| Pico diario | 10.787 invocaciones el 24 nov; 9.260 el 25 | API de uso | Confirmado |
| Línea base | 19 peticiones el 21 nov | API de uso | Confirmado |
| Capítulos | 1.449 (929 + 260 + 260) | `data/metadata/corpora.json` | Confirmado |
| Variantes | 4 booleanos → 16 estados por capítulo | Código de la página de lectura | Confirmado |
| URLs | 1.449 × 16 = 23.184 | Aritmética | Confirmado |
| `robots.txt` | Añadido el 26 nov 12:16 -03, tras el bloqueo | Git `593c97e` | Confirmado |
| `maxDuration` | 60 s, añadido en el mismo commit | Git `593c97e` | Confirmado |
| Enlaces a variantes | Ya no se emiten en el HTML; formularios GET con botones | Git `d8d975b7` | Confirmado |
| Variantes sin JavaScript | El formulario sigue funcionando en el SSR | Git `d8d975b7` | Confirmado |
| Caché de lectura | `s-maxage=86400`, SWR de 7 días | Git `d8d975b7` | Confirmado |
| Variantes indexables | `X-Robots-Tag: noindex, nofollow` | Git `953f140` | Confirmado |
| Bots de IA en `/read/` | `403` en todas las rutas, no solo en variantes | Git `e5529643` | Confirmado |
| Bots de IA en el borde | `403` para ClaudeBot y GPTBot en `/read/*`; en la raíz, otra capa | Cloudflare | Confirmado |
| Límite en el borde | 10 peticiones cada 10 s por IP en `codex.johan.cl/read/*`; `429` al superar | Cloudflare | Confirmado |
| Memoria aprovisionada | 631,8 GB-h frente a 360 incluidas | Análisis previo | Secundario |
| CPU activa | 5 h 38 min frente a 4 h | Análisis previo | Secundario |
| *User-agent* | 98% ClaudeBot | Análisis previo | Secundario |
| Peticiones en 6 h | 1.358 | Análisis previo | Secundario |
| Contenedor | 2 GB, timeout de 300 s | Análisis previo | Secundario |

Una advertencia sobre las métricas: el campo `function_execution_successful_gb_hours` de la API suma **4,97 GB-h** para Codex en el ciclo del 26 de octubre al 26 de noviembre, un valor cercano a las **5 h 38 min** de CPU activa del análisis previo. Es consistente con que ese campo mida CPU activa, aunque la API no lo nombre así. La memoria aprovisionada —los 631,8 GB-h— no se expone en el mismo endpoint. Por eso no mezclo ambas cifras: la primera es verificable, la segunda es un dato del análisis previo que no pude reproducir.

## 2. Cronología

- **23 de noviembre, 22:22–23:06 (Chile).** Se renombra BibleOL a Aletheia Codex y se añaden el canonical absoluto y los metadatos sociales. El último despliegue antes del incidente sale del commit `13e5b815`, deployment `dpl_DJsoZmsgVqr4i3nPmsxRcPbzhHge`, creado el 24 de noviembre a las 02:06 UTC.
- **24 de noviembre.** Codex registra 10.787 invocaciones, 1,597 GB-h, 184 *hits* y 10.787 *misses*.
- **25 de noviembre.** 9.260 invocaciones, 1,599 GB-h, 46 *hits* y 9.260 *misses*.
- **26 de noviembre, 06:01:19 (Chile).** Vercel bloquea el equipo por `FAIR_USE_LIMITS_EXCEEDED` (`fluidDuration`). Los siete dominios responden `402`; las copias en caché se agotan y los títulos visibles desaparecen.
- **26 de noviembre, 12:16 (Chile).** Commit `593c97e`: `robots.txt`, bloqueo de variantes para bots de IA y `maxDuration: 60`. Lleva `[skip vercel]`.
- **26 de noviembre, 12:44 (Chile).** Análisis previo del incidente: 631,8 GB-h de memoria aprovisionada, 5 h 38 min de CPU activa, 1.358 peticiones en las seis horas previas y 98% ClaudeBot.
- **1–4 de diciembre.** Espejo estático en GitHub Pages, PWA, avisos de limitación y redirecciones `302` desde los subdominios.
- **3 de diciembre.** Commits `953f140`, `d8d975b7` y `e5529643`, ya empujados a `main`: los enlaces del lector dejan de incluir variantes; las variantes pasan a formularios GET con botones, sin enlaces rastreables y con funcionamiento sin JavaScript. Se añaden `301` para crawlers, `403` para bots de IA en todo `/read/`, límite de 40 variantes por minuto, caché de 24 h con SWR de 7 días y `noindex` para variantes. No se despliega porque el proyecto sigue pausado.
- **4 de diciembre.** Cloudflare: límite de 10 peticiones cada 10 s por IP en `codex.johan.cl/read/*` y bloqueo de bots de IA en el borde. Verificado con `429` en la petición 11 y `403` para ClaudeBot y GPTBot.
- **26 de diciembre, 06:01 (Chile).** Reactivación prevista. Vercel documenta que una cuenta Hobby pausada no siempre se reactiva sola; la fecha es un mínimo, no una garantía.

La cronología deja una pregunta incómoda: el pico empezó **después** del renombrado y del cambio de canonical. ¿Fue una coincidencia, una consecuencia de la nueva superficie indexable o una señal de intención? La respuesta honesta es que no lo sabemos. Lo que sí sabemos es que el cambio de nombre no fue la causa del costo; solo pudo facilitar el descubrimiento de las URLs.

## 3. Qué es Codex y por qué era caro

Aletheia Codex es un lector y analizador morfológico de la Biblia en hebreo, griego y latín. No es un blog estático: es una aplicación Astro con renderizado en servidor que consulta un corpus Emdros de **229 MB** y ofrece, para cada capítulo, el texto original, la transliteración, la gramática, las glosas y un panel de análisis con IA.

La arquitectura explica el costo:

- **Contenedor SSR de 2 GB.** El análisis previo indica que el contenedor corre con 2 GB y un timeout de 300 s; el `Dockerfile` copia el corpus completo a la imagen y ejecuta `node apps/web/dist/server/entry.mjs`. Cada petición puede despertar o mantener vivo un contenedor que pesa cientos de megabytes.
- **1.449 capítulos.** 929 de ETCBC4 (hebreo), 260 de Nestle 1904 (griego) y 260 de la Vulgata (latín). Cada capítulo es una ruta dinámica.
- **Cuatro variantes booleanas.** `?translit=1`, `?grammar=1`, `?gloss=1` y `?ai=1`. Los enlaces de los interruptores conservaban los demás parámetros, de modo que el visitante —o el rastreador— podía recorrer las 16 combinaciones de la página, incluida la limpia.
- **Un formulario de rango.** Los parámetros `from` y `to` añaden más combinaciones, aunque los crawlers no suelen enviar formularios.
- **Un panel de IA.** La ruta `/explain` se sirve con `Cache-Control: no-store` y puede llamar a un proveedor externo. Es la parte más cara y la menos cacheable.

En el momento del incidente, la página de lectura declaraba `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`. En teoría, una hora de caché compartida debería absorber un crawler. En la práctica, los números dicen otra cosa: el 24 de noviembre Codex tuvo **184 hits y 10.787 misses**; el 25, **46 hits y 9.260 misses**. La caché no fue la red de seguridad que el código sugería.

¿Por qué? Hay tres explicaciones plausibles y no excluyentes. Primera: la clave de caché incluye el *query string*, así que cada variante es un objeto distinto. Segunda: el contenedor puede estar sirviendo HTML con cookies de sesión o cabeceras que impiden el cacheo compartido. Tercera: el rastreador llegó con parámetros únicos o con combinaciones que nunca se repitieron. Sin los logs de `x-vercel-cache` por petición, no puedo elegir una. Lo que sí puedo afirmar es que la caché no absorbió el tráfico y que el diseño dependía de que lo hiciera.

## 4. La aritmética del rastreador

El análisis previo dice que ClaudeBot pedía «15 veces la misma página». Leída literalmente, la frase sugiere una obsesión. Leída con el código en la mano, describe otra cosa: la página exponía cuatro interruptores y cada uno conservaba los demás parámetros al generar su enlace. Lo más probable es que el rastreador no pidiera 15 veces la misma URL, sino que recorriera las **15 combinaciones no vacías** de un conjunto de cuatro. Es la diferencia entre un martillo y una llave maestra.

La cuenta es sencilla:

```text
4 interruptores booleanos          → 2^4 = 16 estados
1.449 capítulos × 16 estados       → 23.184 URLs
```

Cada URL es una renderización completa. Cada renderización mantiene un contenedor de 2 GB mientras consulta el corpus, arma la página y responde. El costo no está en el número de peticiones, sino en el tiempo que cada petición mantiene viva la memoria.

Un cálculo de orden de magnitud ayuda a verlo. A 2 GB por contenedor, cada segundo de duración media añade:

```text
23.184 URLs × 2 GB / 3.600 s = 12,88 GB-h por segundo de duración media
```

Si cada renderización mantiene el contenedor unos **12 segundos**, una pasada completa cuesta unas **155 GB-h**. El análisis previo estima «del orden de 150 GB-h» por pasada, así que la aritmética cierra. Con 631,8 GB-h, eso equivale a unas **cuatro pasadas**. Si, en cambio, la duración media fuera de **50 segundos**, una sola pasada costaría unas **644 GB-h** y explicaría casi todo el consumo. La cifra exacta depende de un dato que no tengo: la duración media por invocación. Lo que no depende de ese dato es la conclusión: **un crawler modesto puede arruinar un plan gratuito si cada petición es lo bastante lenta.**

Y hay un detalle que agrava el problema: la memoria aprovisionada no se cobra solo por CPU activa. Se cobra por el tiempo durante el cual la instancia está aprovisionada para atender una petición: incluye el arranque en frío y las esperas de entrada/salida, no solo los milisegundos de CPU. Un contenedor de 2 GB que tarda 50 segundos en servir una página acumula 0,028 GB-h por petición. Multiplícalo por 23.000 y obtienes el bloqueo.

## 5. ¿Ataque dirigido o crawler legítimo?

Esta es la pregunta que más me han hecho, y la que exige más disciplina. La hipótesis del ataque dirigido no es descabellada:

- El pico comenzó pocas horas después del renombrado y del cambio de canonical.
- Se concentró en el proyecto más caro del equipo.
- Según el análisis previo, el 98% de las peticiones se atribuyó a un solo *user-agent*.
- El patrón que describe el análisis previo —15 peticiones por capítulo— se parece a una enumeración deliberada.

Pero ninguna de esas señales prueba intención. Un crawler legítimo que sigue los enlaces de variantes produce exactamente el mismo patrón. La diferencia entre una visita y un ataque no está en el volumen ni en el *user-agent*: está en la intención, y la intención no se lee en un log de doce horas.

| Hipótesis | A favor | En contra | Qué la confirmaría |
|---|---|---|---|
| **ClaudeBot legítimo** | *User-agent* consistente; rutas públicas; ritmo modesto (1.358 peticiones en 6 h ≈ 3,8/min); el patrón de 15 variantes explica la repetición | No verificamos IP/ASN; el crawler pudo ignorar el canonical | Logs de IP dentro de los rangos publicados por Anthropic; *headers* coherentes; ausencia de rutas privadas |
| **Crawler que ignora `robots.txt`** | Muchos bots de IA ignoran reglas; el `robots.txt` llegó tarde y no se desplegó | No hubo `robots.txt` antes del bloqueo, así que no podemos saber si lo habría respetado | Repetir el despliegue con `robots.txt` y observar el tráfico |
| **Ataque con UA falsificado** | Timing sospechoso; concentración en Codex; repetición de variantes | 1.358 peticiones en 6 h no es un ataque volumétrico; no hay intentos de explotación ni rutas de administración; un atacante eficiente habría usado `/explain`, que es más caro | IP/ASN fuera de los rangos de Anthropic; JA3/TLS anómalo; el mismo actor golpeando otros sitios |

Mi lectura provisional: el escenario más simple —un crawler que siguió enlaces y encontró un laberinto de variantes— explica mejor los datos que la hipótesis de un ataque dirigido. Pero «más simple» no significa «probado». Si alguien quería agotar la cuota, eligió un vector extrañamente ineficiente: 3,8 peticiones por minuto durante seis horas. Un atacante con intención habría hecho mucho más daño con menos esfuerzo.

Lo que falta es exactamente lo que el plan Hobby no conserva: **IP, ASN, *user-agent* completo y rutas por petición**. Los logs de CDN anteriores a 12 horas requieren Observability Plus; los *runtime logs* de Hobby no retienen el 26 de noviembre. Sin esos datos, la pregunta «¿fue un ataque?» queda abierta. Y una pregunta abierta no se cierra con una acusación.

## 6. La respuesta

Lo primero que hice fue comprobar el alcance. El bloqueo era de toda la cuenta: los siete deployments respondían `402 DEPLOYMENT_DISABLED`, incluso los sitios estáticos. Cuando escribo esto, los dominios personalizados siguen funcionando porque un Worker de Cloudflare los redirige a GitHub Pages. Las copias en caché de los títulos engañaban: parecía que algunos sitios seguían vivos, pero al pedir las URLs con un parámetro anti-caché todos respondían pausados.

La respuesta tuvo tres frentes.

**Continuidad.** Publicamos espejos estáticos en GitHub Pages para Codex, Bridge, Teolingo, Timeline, Arcs, Studio, Chat, Reader y Gateway. El Worker `gateway-redirect` redirige cada subdominio al espejo correspondiente con `302`, conservando ruta y *query string*. Timeline tiene un caso especial: la raíz redirige a `/aletheia-timeline/es/`. Los espejos conservan PWA, SEO, español por defecto y funcionamiento offline. Codex se publicó como snapshot de lectura con 93 libros y 1.449 capítulos, más un aviso honesto: «Versión estática de consulta; la IA, las cuentas y el historial requieren el servidor SSR, temporalmente en pausa».

**Corrección.** El commit `593c97e` añadió un `robots.txt` que bloquea a ClaudeBot, GPTBot, CCBot, Bytespider, Amazonbot, Applebot-Extended y meta-externalagent, y que además desautoriza las URLs con *query string* (`Disallow: /*?*`). El middleware devuelve `403` a los bots de IA cuando piden variantes y añade `X-Robots-Tag: noindex, nofollow`. El mismo commit limita `maxDuration` a 60 segundos. La corrección es razonable, pero llegó tarde y con `[skip vercel]`: no se desplegó en el proyecto pausado.

Después del incidente añadí una segunda capa en el código, los commits `953f140`, `d8d975b7` y `e5529643`, ya empujados a `main`. Lo más importante es que **los enlaces del lector ya no llevan variantes**: `?translit`, `?grammar`, `?gloss` y `?ai` se activan con formularios GET y botones. Un crawler que solo sigue `href` ya no encuentra el laberinto de 16 estados; un lector humano conserva los interruptores, y el capítulo no necesita ningún `<script>` para funcionar. Además, los crawlers conocidos que piden variantes reciben un `301` a la URL limpia, los bots de IA reciben `403` en todo `/read/` (no solo en las variantes), un límite de 40 variantes por minuto por IP corta las ráfagas, las variantes llevan `X-Robots-Tag: noindex, nofollow` y la lectura se cachea 24 horas con `stale-while-revalidate` de siete días mediante `Cache-Control`, `CDN-Cache-Control` y `Vercel-CDN-Cache-Control`. Son parches útiles, pero no una garantía: el `robots.txt` es advisory, el *user-agent* se puede falsificar, el límite en memoria no se comparte entre instancias si falta Upstash y el borde solo cacheará si respeta las cabeceras.

**Defensa en el borde.** Con acceso a Cloudflare, añadí dos reglas sobre `codex.johan.cl`: un límite de 10 peticiones cada 10 segundos por IP para `/read/*` y un bloqueo de los bots de IA que ya figuran en el `robots.txt`. El plan Free solo permite ventanas de 10 segundos y bloqueos de 10 segundos, así que la regla es un freno, no una muralla. En la prueba, la petición 11 recibió `429` y se liberó a los 10 segundos; ClaudeBot y GPTBot recibieron `403` en `/read/*`. En la raíz ya los bloqueaba otra capa de Cloudflare, ajena a esta regla. El contenido sigue accesible directamente en GitHub Pages y el límite es por colocación, no global; aun así, cierra la puerta del dominio de marca y deja el comportamiento documentado.

**Comunicación.** Actualicé `johan.cl` para distinguir «en vivo», «vista previa» y «limitada». Bridge figura como vivo; Teolingo, como vista previa estática; Codex, como versión limitada con enlace al espejo. La nota de Codex no dice «todo funciona»: dice qué funciona y qué no. Esa honestidad es parte del diseño.

## 7. Aprendizajes

1. **El canonical no es un firewall.** Consolida el SEO, no impide el rastreo. Un crawler puede descargar 16 variantes aunque el canonical apunte a una sola.
2. **Los *query strings* multiplican el costo.** Cuatro booleanos producen 16 renderizaciones; cada una es una clave de caché distinta. Y si el HTML ofrece un enlace por cada combinación, el crawler tiene una invitación a recorrerlas todas. La combinación explota sin que nadie escriba una línea de código nueva.
3. **La memoria aprovisionada se cobra por tiempo, no por CPU.** Un contenedor de 2 GB retenido 50 segundos cuesta 0,028 GB-h; 23.000 peticiones así cuestan cientos de GB-h. La CPU puede estar casi idle mientras la factura sube.
4. **El plan Hobby es para prototipos.** 4 horas de CPU y 360 GB-h de memoria son generosas para un blog y diminutas para una Biblia SSR pública con un corpus de 229 MB.
5. **`robots.txt` llega tarde si el crawler ya está dentro.** Y `[skip vercel]` significa que la corrección nunca se despliega. Un commit no es un arreglo hasta que está en producción.
6. **Los logs son parte de la arquitectura.** Sin IP/ASN/*user-agent*, no se puede distinguir un bot legítimo de un atacante. La retención de 12 horas de Hobby convierte cada incidente en un misterio.
7. **Un proyecto pesado arrastra a todos.** El bloqueo es de equipo: Codex cayó y los seis sitios estáticos cayeron con él. La separación de proyectos y de cuentas no es paranoia; es resiliencia.
8. **La caché no es automática.** `s-maxage` ayuda solo si la petición golpea la misma clave y la plataforma la respeta. Hay que verificar `x-vercel-cache` en producción, no confiar en la cabecera del código.
9. **Los espejos estáticos son resiliencia, no un extra.** GitHub Pages + Cloudflare Worker mantuvieron el contenido disponible cuando el SSR cayó. El plan B funcionó, pero lo construimos después del bloqueo: la próxima vez debería existir antes.
10. **La marca y la URL no son la misión.** El contenido sobrevivió a la plataforma. Esa es la lección más importante y la más difícil de aceptar.

## 8. Plan de acción

Lo que sigue es el plan que estoy aplicando. No es una receta universal; es lo que este incidente me enseñó sobre un proyecto pequeño, con un corpus grande y un presupuesto Hobby.

**Inmediato (0–7 días).**

- [x] Retirar las variantes de los enlaces HTML y moverlas a formularios con botones (commit `d8d975b7`).
- [x] Añadir `301` para crawlers, `403` para bots de IA, límite de variantes y `noindex` para variantes.
- [x] Revisar el `robots.txt` y el `X-Robots-Tag` del espejo.
- [ ] Desplegar `main` (código hasta `70a39a4c`; después solo documentación) cuando Vercel reactive el proyecto y verificar las respuestas en producción.
- [ ] Mantener los espejos estáticos y verificar que cada subdominio redirija con `302` conservando ruta y *query string*.
- [ ] Solicitar la reactivación en `vercel.com/help`; no esperar pasivamente al 26 de diciembre.
- [ ] Conservar el expediente: análisis previos, consultas de API, commits y cabeceras HTTP.
- [ ] Vigilar el tráfico del espejo por si el rastreador lo sigue.

**Corto plazo (1–4 semanas).**

- [x] Convertir las variantes de lectura en formularios con botones, sin enlaces rastreables en el HTML y sin romper el SSR sin JavaScript.
- [ ] Llevar el interruptor al DOM (CSS/JS) para que activar una variante no requiera otra renderización del servidor.
- [ ] Pre-renderizar los 1.449 capítulos base y cachearlos en el *edge*.
- [x] Bloquear bots de IA en Cloudflare (WAF) para `codex.johan.cl/read/*` (4 de diciembre).
- [x] Añadir *rate limiting* por IP en Cloudflare para `codex.johan.cl/read/*`; el plan Free limita la ventana a 10 s (4 de diciembre).
- [ ] Añadir *rate limiting* por ASN y un límite de concurrencia, si el tráfico lo justifica.
- [ ] Verificar `x-vercel-cache` en producción; si los HTML salen `MISS`, corregir `Vary`, cookies y claves de caché.
- [ ] Configurar alertas de uso al 80% y al 100%, y un presupuesto de equipo.
- [ ] Separar Codex del resto de proyectos; idealmente, en una cuenta o un equipo distinto.

**Mediano plazo (1–3 meses).**

- [ ] Migrar Codex a una arquitectura estática-first: capítulos pre-renderizados y SQLite/WASM en el cliente, como Bridge.
- [ ] Mover la IA a una cola con límites por usuario y presupuesto; no renderizar `/explain` en el camino crítico.
- [ ] Comprimir el corpus (ETCBC4 pesa 204 MB) y cargar solo el libro o el capítulo necesario.
- [ ] Evaluar un plan Pro o un *host* con egreso predecible si el SSR sigue siendo imprescindible.
- [ ] Documentar la arquitectura y los límites en el `README`.

**Largo plazo (continuo).**

- [ ] Diseñar para el estudiante con datos limitados: ligero, estático, offline.
- [ ] Medir el costo por visita, no solo el *uptime*.
- [ ] Tener un plan B probado —espejo + redirección— antes del incidente.
- [ ] Revisar la dependencia de un solo proveedor.

## 9. Una lectura teológica y pastoral

Hay una tentación en los días de caída: convertir el incidente en una teología. Si el servidor se cae, pensamos, es que Dios quiere decir algo. Si el crawler llega, es que el enemigo está atacando. Esa lectura puede ser cierta en algunos casos, pero también puede ser una forma de darle a la infraestructura un peso que no tiene. La Escritura no promete servidores disponibles; promete una Palabra que no pasa.

«No tenemos aquí ciudad permanente, sino que buscamos la que ha de venir» (Hebreos 13:14). Un subdominio no es una ciudad. Un contenedor no es una iglesia. La comunidad no se reúne alrededor de un `200 OK`, sino alrededor del Cristo que se dio a sí mismo por ella. Cuando el servidor se apaga, la iglesia sigue siendo iglesia; cuando el *deployment* se deshabilita, la Palabra sigue siendo Palabra.

También hay una lección de administración. El plan Hobby nos dio 360 GB-h de memoria y 4 horas de CPU. Gastarlas en cuatro pasadas de un crawler no es un pecado, pero sí es un recordatorio de que los recursos son finitos y de que administrarlos es un acto de amor al prójimo. El estudiante que abre Codex desde un teléfono con datos limitados, el misionero que lo usa sin fibra óptica, el profesor que lo proyecta en una sala sin internet: ellos son la razón por la que conviene diseñar sitios ligeros, estáticos y cacheables. La eficiencia no es solo una virtud técnica; también es una forma de hospitalidad.

¿Y si fue un ataque? Entonces la respuesta sigue siendo la misma: no devolver mal por mal, no atribuir intenciones sin pruebas, no convertir la sospecha en identidad. Pablo escribe: «No os venguéis vosotros mismos, amados míos, sino dejad lugar a la ira de Dios» (Romanos 12:19). En un incidente técnico, «dejar lugar» significa no acusar sin logs, no incendiar las redes, no hacer del sospechoso el enemigo. Significa poner límites, cerrar puertas, proteger a los usuarios y seguir sirviendo.

El 26 de diciembre, si Vercel reactiva el equipo, celebraremos un `200`. Si no, seguiremos con el espejo estático. La herramienta puede cambiar; la vocación no. «Si el Señor quiere, viviremos y haremos esto o aquello» (Santiago 4:15). Esa es la gramática de un proyecto que se sabe creatura.

Que este paréntesis sirva para descansar, revisar y volver con un diseño más humilde. No hemos perdido la Palabra. Hemos perdido, por un tiempo, una forma de servirla. Y eso, aunque duela, no es el fin de la historia.

> Señor, tú que escuchas también cuando el servidor se apaga, enséñanos a administrar lo que nos das, a reconocer nuestros límites y a no confundir la herramienta con el mensaje. Que la caída no nos vuelva soberbios ni miedosos; que nos vuelva sobrios, agradecidos y disponibles. Amén.

## 10. Conclusión

El bloqueo no fue un misterio: fue una factura que no vimos venir. La diferencia entre ambas cosas es la observabilidad. Teníamos el código y el corpus; nos faltaban la señal de alarma, la memoria de los logs y un espejo listo.

Si tuviera que resumir el incidente en una frase, elegiría esta: **no fue un crawler el que tumbó Codex; fue un diseño que convertía cada visita en una renderización completa y cada renderización en decenas de segundos de memoria aprovisionada.** El crawler solo encontró la puerta abierta.

La respuesta correcta no es odiar a Vercel ni declarar la guerra a ClaudeBot. Es diseñar para los límites: estático por defecto, dinámico por excepción; variantes en el cliente; caché verificada; alertas de uso; proyectos separados; espejos listos. Y, sobre todo, recordar que el contenido es más importante que la plataforma que lo sirve.

## Anexo: cómo reproducir la evidencia

Las consultas a la API se hicieron el 3 de diciembre de 2026 con el CLI de Vercel autenticado. El token no se incluye.

```bash
# Estado del proyecto y bloqueo
curl -s -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v9/projects/prj_LWPQs0uFOxeu1KJfI8tEN3U640Zr?teamId=team_qzr5COzDo4K1lqZHfeZJuMYm"

# Uso diario del equipo y de Codex (24–26 nov)
curl -s -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v2/usage?teamId=team_qzr5COzDo4K1lqZHfeZJuMYm&type=requests&from=2026-11-24T00:00:00.000Z&to=2026-11-27T00:00:00.000Z&projectId=prj_LWPQs0uFOxeu1KJfI8tEN3U640Zr"
```

Archivos y commits citados:

- `bibleol-astro/apps/web/src/middleware.ts`: bloqueo de variantes para bots de IA y cabeceras `X-Robots-Tag`.
- `bibleol-astro/apps/web/src/pages/read/[corpus]/[book]/[chapter].astro`: variantes `?translit`, `?grammar`, `?gloss`, `?ai` y `Cache-Control` de la lectura.
- `bibleol-astro/apps/web/public/robots.txt`: reglas añadidas después del bloqueo.
- `bibleol-astro/vercel.json`: `framework: container`, región `gru1`, `maxDuration: 60`.
- `bibleol-astro/Dockerfile`: imagen SSR con el corpus Emdros.
- Commit `593c97e`: corrección del 26 de noviembre, con `[skip vercel]`.
- Commit `953f140`: `301` para crawlers, `403` para bots de IA, límite de 40/min, `Vercel-CDN-Cache-Control` de 1 h y `noindex` para variantes (3 de diciembre).
- Commit `d8d975b7`: variantes fuera de los enlaces, formularios GET con botones, caché de 24 h con SWR de 7 días en las tres cabeceras y mejora progresiva sin JavaScript (3 de diciembre).
- Commit `e5529643`: `403` para bots de IA en todo `/read/`, no solo en variantes (3 de diciembre).
- Commit `24b2fa9f`: base `/aletheia-codex` fija al exportar y guarda en `publish:pages` (3 de diciembre).
- Commit `70a39a4c`: pruebas e2e de los formularios y retirada del script inline del capítulo (3 de diciembre).
- Commit `280d9d21`: documentación de la publicación en Pages y del borde de Cloudflare (4 de diciembre).
- Cloudflare, zona `johan.cl`: ruleset de límite `97736474f841443b9aaeeaf2672cf539` y ruleset WAF `8e3d582e351e43549401ecb616048ef9` (4 de diciembre).
- Commit `13e5b81`: último despliegue antes del bloqueo.
- Análisis previo del incidente, 26 de noviembre de 2026, 12:44 (Chile).

Lo que no pude verificar:

- La IP, el ASN y el *user-agent* completo de las peticiones del 26 de noviembre.
- La duración media por invocación y el desglose exacto de la memoria aprovisionada.
- Si el crawler respetó o ignoró el `robots.txt`, porque el `robots.txt` no estaba desplegado.
- Si la reactivación del 26 de diciembre será automática.

Eso es todo lo que sé. Lo demás es interpretación, y la interpretación se revisa.
