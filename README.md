# Sistema Interactivo de Reserva de Vuelos

**Tema:** Asincronismo y Promesas — Entrega N° 9
(continuación de la Entrega N° 8: Sincronización de estado entre DOM y Storage)

## Descripción del problema

Una aerolínea necesita un sistema simple, que funcione desde el navegador,
para que un operador registre reservas de vuelo de manera interactiva.
El sistema muestra los asientos disponibles, calcula el costo de cada pasaje
según el peso del equipaje, arma un carrito con los pasajes cargados y calcula
el valor de las cuotas al confirmar la reserva.

Toda la interacción se hace **mediante el DOM**: los datos se ingresan en un
formulario, la información se dibuja en pantalla y cada acción del operador recibe
un mensaje visual. El estado de la aplicación **se guarda en el navegador
(Web Storage)**, por lo que no se pierde al recargar la página.

**Novedad de esta entrega:** el simulador ahora simula operaciones que tardan
(carga de asientos y procesamiento del pago) usando **`setTimeout`, Promesas,
`async/await` y `try/catch/finally`**, sin bloquear la interfaz.

## Estructura del proyecto

```
/
├── index.html
├── css/
│   └── style.css
└── js/
    └── main.js
```

## Funcionamiento

La pantalla se divide en tres columnas:

### Columna 1 - Asientos disponibles
- El título muestra un **contador en vivo** de asientos libres.
- Al ingresar, aparece "⏳ Cargando asientos..." mientras una promesa simula
  pedir los datos a un servidor (1,5 s). Luego se muestran las 8 tarjetas.
- Cada tarjeta tiene un botón **Seleccionar**. El asiento elegido se resalta.
- Los asientos agregados al carrito o ya reservados se marcan como **Ocupado**
  y su botón queda deshabilitado.

### Columna 2 - Datos del pasajero
1. Se elige un asiento (se muestra como "Asiento seleccionado").
2. Se completan nombre y apellido, DNI / pasaporte, correo electrónico y peso del equipaje.
3. El campo **Exceso de equipaje** se calcula solo al escribir el peso:
   - **Precio base:** $150 (precio del asiento).
   - **Recargo:** +$50 si el equipaje supera los 23 kg.
4. Al presionar **Sumar al carro** se validan los datos:
   - Debe haber un asiento seleccionado.
   - Nombre y DNI no pueden quedar vacíos.
   - El correo debe contener `@`.
   - El peso del equipaje debe ser mayor a 0.
   - No puede repetirse el DNI dentro del carrito.
5. Si todo es correcto, el pasaje se agrega al carrito, el asiento pasa a ocupado
   y el formulario se limpia. Si hay un error, se informa en pantalla sin recargar la página.

### Columna 3 - Carrito de compras
- Lista cada pasaje con asiento, pasajero, total y, si corresponde, el recargo incluido.
- Cada ítem tiene un botón **Quitar**: lo elimina del carrito y libera el asiento.
- Muestra el **total acumulado**, que también completa el campo de precio a financiar.
- Se elige la cantidad de cuotas (6 o 12) y se presiona **Confirmar reserva**.
  El pago se procesa de forma asincrónica (2 s); **si es aprobado**, se informan
  los asientos, el total y el valor de cada cuota, los pasajes pasan a `reservas`
  y el carrito se vacía. **Si es rechazado**, el carrito queda intacto para reintentar.
- Debajo del título del carrito aparece el estado del pago
  ("⏳ Procesando pago...", "✔️ Pago aprobado" o "❌ Pago no procesado"),
  que desaparece solo a los 4 segundos.
- El precio a financiar se puede editar a mano; si queda vacío se usa el total del carrito.
- El botón **Reiniciar sistema** borra los datos guardados y libera todos los asientos
  (pide confirmación con `confirm()` para evitar borrados accidentales).

## Asincronismo (Entrega N° 9)

### 1. Temporizador con `setTimeout()`

Tres segundos después de ingresar al simulador, y sin bloquear la interfaz, aparece
un aviso informativo en la parte superior:

> 🔔 Equipaje hasta 23 kg sin recargo. Si lo superás, se suma un recargo de $50.

```javascript
setTimeout(() => {
  avisoInfo.innerHTML = `<p class="feedback-exito">🔔 Equipaje hasta ${limiteEquipaje} kg sin recargo. Si lo superás, se suma un recargo de $${recargoExceso}.</p>`
}, 3000)
```

Los valores salen de las constantes `limiteEquipaje` y `recargoExceso`, así el
aviso nunca se desfasa del cálculo real.

`setTimeout` también se usa dentro de `mostrarFeedback` para borrar cada mensaje
a los 4 segundos. Se guarda el identificador de cada temporizador en el objeto
`timerFeedback` (uno por contenedor) y se cancela con `clearTimeout` antes de crear
uno nuevo, para que un mensaje nuevo nunca sea borrado por el temporizador del anterior.

### 2. Promesas

Dos funciones devuelven una `Promise` resuelta (o rechazada) con `setTimeout`:

| Función | Simula | Demora | Resultado |
|---|---|---|---|
| `obtenerAsientos()` | pedir los asientos a un servidor (lee `flyAsientos`) | 1,5 s | `resolve` con el array de asientos; `reject` si el dato guardado no es un array |
| `procesarPago(total)` | el cobro del banco | 2 s | **50 %** `resolve({ aprobado: true, monto })`, **50 %** `reject(new Error("Pago rechazado por el banco"))` |

```javascript
function procesarPago(total) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < 0.5) {
        reject(new Error("Pago rechazado por el banco"))
      } else {
        resolve({ aprobado: true, monto: total })
      }
    }, 2000)
  })
}
```

`Math.random()` devuelve un decimal entre 0 y 1, por lo que comparar con `0.5`
reparte el resultado en partes iguales entre error y éxito.

### 3. `async/await` con `try/catch/finally`

Ambas promesas se consumen con `await` dentro de un `try/catch/finally`.
`await` pausa **solo esa función** hasta que la promesa se resuelve; el resto de la
página sigue respondiendo.

**Carga inicial: `iniciarSimulador()`**

| Bloque | Qué hace |
|---|---|
| Antes del `try` | Muestra "⏳ Cargando asientos..." |
| `try` | `await obtenerAsientos()`, dibuja asientos y carrito, muestra "✔️ 8 asientos cargados (N disponibles)" |
| `catch` | Registra el error con `console.error`, restaura los asientos iniciales, dibuja la interfaz y muestra "⚠️ No se pudieron cargar los asientos, se restauró el estado inicial" |
| `finally` | Se ejecuta siempre al terminar la carga |

**Confirmación de la reserva: `confirmarReserva()`**

| Bloque | Qué hace |
|---|---|
| Antes del `try` | Deshabilita el botón (evita doble clic) y muestra "⏳ Procesando pago..." |
| `try` | `await procesarPago(totalFinal)`. Solo si se aprueba: guarda el comprobante en `sessionStorage`, pasa el carrito a `reservas`, vacía el carrito, sincroniza el storage y muestra "✔️ Pago aprobado" |
| `catch` | Registra el error y muestra "⚠️ No se pudo procesar la operación, intentá de nuevo" y "❌ Pago no procesado". El carrito **no se pierde** |
| `finally` | Rehabilita el botón siempre, haya salido bien o mal |

### Línea de tiempo de la reserva

| Momento | Qué pasa |
|---|---|
| 0 s | Se bloquea el botón y aparece "Procesando pago..." |
| 0 a 2 s | La función espera en el `await`; la página sigue usable |
| 2 s (aprobado) | Reserva confirmada, carrito vacío |
| 2 s (rechazado) | Mensaje de error, carrito intacto |
| Siempre al final | El botón se rehabilita |

### Cómo probar cada camino

- **Pago aprobado / rechazado:** presionar "Confirmar reserva" varias veces; al ser 50 %
  aleatorio, se verán ambos resultados.
- **Falla en la carga de asientos:** en la consola del navegador ejecutar
  `localStorage.setItem("flyAsientos", '{"roto": true}')` y recargar la página.
  La promesa se rechaza y el `catch` restaura el estado inicial.
- **Temporizador:** esperar 3 segundos al ingresar para ver el aviso de equipaje.

## Feedback visual

Cada acción muestra un mensaje en pantalla durante 4 segundos
(función `mostrarFeedback`):

| Situación | Mensaje | Dónde | Estilo |
|---|---|---|---|
| Carga de asientos | "Cargando asientos..." y "N asientos cargados" | columna de asientos | verde |
| Falla la carga | "No se pudieron cargar los asientos..." | columna de asientos | rojo |
| Pasaje agregado | "Pasaje para ... agregado al carrito." | formulario | verde |
| Pasaje quitado | "Se quitó el asiento N° ... del carrito." | carrito | rojo |
| Datos inválidos | Mensaje según el error | formulario | rojo |
| Procesando pago | "Procesando pago..." | bajo el título del carrito | verde |
| Pago aprobado | "Pago aprobado" + detalle de la reserva | carrito | verde |
| Pago rechazado | "Pago no procesado" + "No se pudo procesar la operación..." | carrito | rojo |
| Carrito vacío al confirmar | "El carrito está vacío" | carrito | rojo |
| Sistema reiniciado | "Sistema reiniciado." | carrito | verde |

## Estructura de datos

El estado de la aplicación vive en tres arrays de objetos:

**Asientos** (`asientos`): se define al inicio (`asientosInicial`) y llega a través de
la promesa `obtenerAsientos()`. Solo guarda el estado del asiento, no los datos del pasajero.

```javascript
{ id: 1, nombre: "asiento 1", precio: 150, ocupado: false }
```

**Carrito** (`carrito`): comienza vacío (`[]`). Cada pasaje agregado es un objeto:

```javascript
{
  asientoId: 1,
  asiento: "asiento 1",
  pasajero: "ANA GÓMEZ",
  dni: "23841290",
  email: "ana@gmail.com",
  pesoEquipaje: 25,
  recargo: 50,
  total: 200
}
```

**Reservas** (`reservas`): registro de los pasajes vendidos. Al aprobarse el pago,
los objetos del carrito se copian acá antes de vaciarlo, con la misma forma que el
objeto anterior.

| Acción | `carrito` | `reservas` | `asientos` |
|---|---|---|---|
| Agregar al carrito | + pasaje | sin cambios | `ocupado: true` |
| Quitar del carrito | − pasaje | sin cambios | `ocupado: false` |
| Confirmar reserva (pago aprobado) | se vacía | + pasajes del carrito | siguen `ocupado: true` |
| Confirmar reserva (pago rechazado) | sin cambios | sin cambios | sin cambios |
| Reiniciar sistema | se vacía | se vacía | todos `ocupado: false` |

## Web Storage

La aplicación usa Web Storage para que el estado sobreviva a recargas de página.
Como el storage solo guarda **strings**, los arrays se convierten con `JSON.stringify()`
al guardar y con `JSON.parse()` al leer.

| Storage | Clave | Contenido | Duración |
|---|---|---|---|
| `localStorage` | `flyAsientos` | array `asientos` | permanente |
| `localStorage` | `flyCarrito` | array `carrito` | permanente |
| `localStorage` | `flyReservas` | array `reservas` | permanente |
| `sessionStorage` | `flyUltimaReserva` | comprobante de la última reserva (asientos, total, cuotas, valor de cuota) | solo mientras la pestaña esté abierta |

Funciones de sincronización:

- `cargarDesdeStorage(clave, valorPorDefecto)`: lee y deserializa con `JSON.parse`.
  Usa `try/catch` y el operador `||` para devolver un valor por defecto si la clave no existe
  o el contenido es inválido.
- `guardarEnStorage(clave, datos)`: serializa con `JSON.stringify` y guarda con `setItem`.
- `sincronizarEstado()`: guarda `carrito`, `asientos` y `reservas` juntos, para que el
  storage siempre refleje lo que se ve en el DOM.
- `reiniciarSistema()`: borra con `removeItem` solo las claves de esta aplicación.
  No se usa `localStorage.clear()` porque eliminaría también datos de otras aplicaciones
  del mismo dominio.

**Flujo de sincronización:** al iniciar se carga el estado desde el storage (de forma
asincrónica, mediante la promesa), se dibuja en el DOM, y cada acción del usuario
(agregar, quitar, confirmar, reiniciar) modifica los arrays, los guarda en el storage
y vuelve a renderizar la vista.

## Renderizado dinámico

Cada vez que cambia un array se vuelve a dibujar la vista:

- `renderizarAsientos(lista)`: actualiza el contador de asientos libres, recorre el array
  con `forEach` y arma cada tarjeta con `createElement`, `classList`, `dataset` y `append`.
- `renderizarCarrito()`: dibuja los pasajes del carrito con template literals (backticks)
  e `innerHTML`, y recalcula el total.

## Operadores y sintaxis moderna aplicados

### Operador ternario (`condición ? caso1 : caso2`)

```javascript
botonSeleccionar.textContent = ocupado ? "Ocupado" : "Seleccionar"
const calcularRecargo = (pesoMaleta) => excedePeso(pesoMaleta, limiteEquipaje) ? recargoExceso : 0
const detalleRecargo = recargo > 0 ? ` (incluye recargo $${recargo})` : ""
inputPrecio.value = totalCarrito > 0 ? totalCarrito : ""
Array.isArray(datos) ? resolve(datos) : reject(new Error("Error en la generacion de asientos"))
```

### Operadores lógicos (`||` y `&&`) con return implícito

```javascript
// OR: valor por defecto si lo anterior es falsy
return JSON.parse(localStorage.getItem(clave)) || valorPorDefecto
const peso = Number(inputPesoEquipaje.value) || 0

// AND: ejecuta la acción solo si la condición se cumple
boton && quitarDelCarrito(Number(boton.dataset.id))
```

### Spread (`...`)

- **Spread de arrays** para agregar sin mutar (en lugar de `push`):
  ```javascript
  carrito = [...carrito, item]
  reservas = [...reservas, ...carrito]
  ```
- **Spread de objetos** para copiar un objeto y modificar solo una propiedad:
  ```javascript
  asientos = asientos.map((a) => a.id === asientoId ? { ...a, ocupado: true } : a)
  asientos = asientosInicial.map((a) => ({ ...a }))   // copia independiente de la plantilla
  ```
- **Spread en llamadas a funciones:**
  ```javascript
  const totalCarrito = sumarMontos(...preciosCarrito)
  ```

### Rest parameters

La función `sumarMontos` recibe una cantidad indeterminada de números, los agrupa en un
array y los suma con `reduce`:

```javascript
function sumarMontos(...numeros) {
  return numeros.reduce((acum, n) => acum + n, 0)
}
```

### Desestructuración

- **De objetos:**
  ```javascript
  const { id, nombre, precio, ocupado } = asiento
  ```
- **Con alias**, para dar nombres más descriptivos y evitar choques de nombres:
  ```javascript
  const {
    id: asientoId,
    nombre: asientoNombre,
    precio: precioAsiento,
  } = asientoSeleccionado
  ```
- **En parámetros de funciones:**
  ```javascript
  carrito.forEach(({ asientoId, pasajero, total, recargo }) => { ... })
  const numerosAsientos = carrito.map(({ asientoId }) => `N° ${asientoId}`)
  ```

## Métodos de arrays utilizados

- **forEach():** recorre `asientos` y `carrito` para dibujarlos en pantalla.
- **map():** actualiza el estado de un asiento sin mutar el array original, y arma la lista
  de asientos reservados y los totales del carrito.
- **filter():** `quitarDelCarrito` deja todos los pasajes menos el quitado; también
  cuenta los asientos libres.
- **reduce():** acumula los montos dentro de `sumarMontos`.
- **some():** controla que el DNI no esté repetido en el carrito.

## Eventos utilizados

| Evento | Elemento | Acción |
|---|---|---|
| `click` | botones "Seleccionar" (uno por tarjeta, creados al renderizar) | elige el asiento |
| `click` | botón "Sumar al carro" | valida y agrega el pasaje |
| `click` | botones "Quitar" (delegado en la lista del carrito) | quita el pasaje |
| `click` | botón "Confirmar reserva" | procesa el pago (async) y confirma |
| `click` | botón "Reiniciar sistema" | borra el storage y restaura el estado |
| `input` | peso de equipaje | calcula el exceso |

Los botones "Quitar" se generan dinámicamente, por lo que se usa **delegación de
eventos**: un único listener en la lista detecta el botón presionado con `closest`.

## Tipos de funciones aplicadas

- **Funciones flecha:** `excedePeso` y `calcularRecargo`.
- **Funciones con rest parameters:** `sumarMontos`.
- **Funciones que devuelven promesas:** `obtenerAsientos`, `procesarPago`.
- **Funciones `async`:** `iniciarSimulador`, `confirmarReserva`.
- **Funciones de storage:** `cargarDesdeStorage`, `guardarEnStorage`, `sincronizarEstado`.
- **Funciones de validación:** `datosFormularioValidos`.
- **Funciones de renderizado:** `renderizarAsientos`, `renderizarCarrito`.
- **Funciones de interacción:** `seleccionarAsiento`, `agregarAlCarrito`,
  `quitarDelCarrito`, `limpiarFormulario`, `confirmarReserva`, `reiniciarSistema`.
- **Funciones de feedback:** `mostrarFeedback` (mensaje temporal) y `mostrarEstado`
  (mensaje que permanece hasta ser reemplazado).

## Ámbito de las variables (Scope)

- **Variables globales:** las constantes (`recargoExceso`, `limiteEquipaje`, las claves del
  storage), los arrays `asientos`, `carrito` y `reservas`, `asientoSeleccionado`,
  `timerFeedback` y las referencias a los elementos del DOM. Mantienen el estado de la aplicación.
- **Variables locales:** las declaradas dentro de las funciones (`nombre`, `dni`,
  `email`, `peso`, `recargo`, `item`, `totalCarrito`, `valorCuota`, `libres`, etc.).
  Por ejemplo, `libres` vive solo dentro del `try` de `iniciarSimulador`.

## Datos iniciales

| Variable | Valor |
|---|---|
| Asientos disponibles | 8 |
| Precio por asiento | $150 |
| Recargo por exceso | $50 |
| Límite de equipaje | 23 kg |
| Cuotas disponibles | 6 o 12 |
| Demora simulada de carga de asientos | 1,5 s |
| Demora simulada del pago | 2 s |
| Probabilidad de rechazo del pago | 50 % |
| Aviso informativo con `setTimeout` | a los 3 s |
| Duración de los mensajes de feedback | 4 s |

## Consideraciones de seguridad

Web Storage **no es una caja fuerte**: cualquier script o persona con acceso al navegador
puede leer los datos. Por eso esta aplicación no guarda contraseñas ni datos de tarjetas.
Los datos de pasajeros (nombre, DNI, correo) se guardan en `localStorage` únicamente con
fines educativos; en una aplicación real deberían almacenarse en un servidor.

El pago y la carga de asientos son **simulaciones**: no hay servidor ni banco real,
solo promesas resueltas con `setTimeout` para practicar asincronismo.

El almacenamiento también es limitado (aproximadamente entre 5 MB y 10 MB), más que
suficiente para los arrays de texto de este proyecto.

## Ejecución

Abrir `index.html` en un navegador (con `css/style.css` y `js/main.js` en sus
carpetas), preferentemente con la extensión Live Server de VS Code, y operar desde la pantalla.
No requiere instalación.

Para ver el contenido guardado: **F12 → pestaña Application → Local Storage / Session Storage**.
