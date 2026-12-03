const precioBase = 150.0;
const recargoExceso = 50.0;
const limiteEquipaje = 23.0;
const storeKeyCarrito = "flyCarrito";
const storeKeyAsientos = "flyAsientos";
const sessionKeyUltimaReserva = "flyUltimaReserva"
const storeKeyReservas = "flyReservas"
const asientosInicial = [
  { id: 1, nombre: "asiento 1", precio: 150, ocupado: false },
  { id: 2, nombre: "asiento 2", precio: 150, ocupado: false },
  { id: 3, nombre: "asiento 3", precio: 150, ocupado: false },
  { id: 4, nombre: "asiento 4", precio: 150, ocupado: false },
  { id: 5, nombre: "asiento 5", precio: 150, ocupado: false },
  { id: 6, nombre: "asiento 6", precio: 150, ocupado: false },
  { id: 7, nombre: "asiento 7", precio: 150, ocupado: false },
  { id: 8, nombre: "asiento 8", precio: 150, ocupado: false },
]

function cargarDesdeStorage(clave, valorPorDefecto) {
  try {
    return JSON.parse(localStorage.getItem(clave)) || valorPorDefecto;
  } catch {
    return valorPorDefecto;
  }
}

function guardarEnStorage(clave, datos) {
  localStorage.setItem(clave, JSON.stringify(datos))
}

function sincronizarEstado() {
  guardarEnStorage(storeKeyCarrito, carrito)
  guardarEnStorage(storeKeyAsientos, asientos)
  guardarEnStorage(storeKeyReservas, reservas)
}


let reservas = cargarDesdeStorage(storeKeyReservas, [])  
let asientos = []
let carrito = cargarDesdeStorage(storeKeyCarrito, [])
let asientoSeleccionado = null
let timerFeedback = {}
const contenedorAsientos = document.getElementById("pasajeros-container")
const formPasajero = document.getElementById("form-pasajero")
const inputPrecio = document.getElementById("precio")
const labelAsiento = document.getElementById("label-asiento-seleccionado")
const listaCarrito = document.getElementById("carrito-lista")
const spanTotal = document.getElementById("carrito-total")
const botonAgregar = document.getElementById("AgregarCarro")
const inputPesoEquipaje = document.getElementById("peso-equipaje")
const inputExcesoEquipaje = document.getElementById("exceso-equipaje")
const botonConfirmar = document.getElementById("confirmar-reserva")
const selectCuotas = document.getElementById("cuotas")
const mensajeForm = document.getElementById("edicion-pasajeros")
const feedbackCarrito = document.getElementById("feedback-carrito")
const botonReiniciar = document.getElementById("reiniciar-sistema")
const avisoInfo = document.getElementById("aviso-info")
const estadoCarga = document.getElementById("estado-carga")
const estadoPago = document.getElementById("estado-pago")
const contadorLibres = document.getElementById("contador-libres")


// Hacemos de cuenta de pedir los asientos a un servidor
function obtenerAsientos() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const datos = cargarDesdeStorage(storeKeyAsientos, asientosInicial)
      Array.isArray(datos) ? resolve(datos) : reject(new Error("Error en la generacion de asientos"))
    }, 1500)
  })
}

// Genera el procesamiento del pago, con una falla de 50% de las veces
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

async function iniciarSimulador() {
  mostrarEstado("⏳ Cargando asientos...", "exito")
  try {
    asientos = await obtenerAsientos()
    renderizarAsientos(asientos)
    renderizarCarrito()
    const libres = asientos.filter((a) => !a.ocupado).length
    mostrarFeedback(estadoCarga, `✔️ ${asientos.length} asientos cargados (${libres} disponibles)`, "exito")
  } catch (error) {
    console.error(error)
    asientos = asientosInicial.map((a) => ({ ...a }))
    renderizarAsientos(asientos)
    renderizarCarrito()
    mostrarFeedback(estadoCarga, "⚠️ No se pudieron cargar los asientos, se restauró el estado inicial", "error")
  } finally {
    mostrarFeedback(estadoCarga,"Carga de asientos finalizada")
  }
}

setTimeout(() => {avisoInfo.innerHTML = `<p class="feedback-exito">🔔 Equipaje hasta ${limiteEquipaje} kg sin recargo. Si lo superás, se suma un recargo de $${recargoExceso}.</p>`}, 3000)

function mostrarEstado(texto, tipo = "exito") {
  estadoCarga.innerHTML = `<p class="feedback-${tipo}">${texto}</p>`
}

function sumarMontos(...numeros) {
  return numeros.reduce((acum, n) => acum + n, 0)
}

function mostrarFeedback(contenedor, texto, tipo = "error") {
  contenedor.innerHTML = `<p class="feedback-${tipo}">${texto}</p>`
  clearTimeout(timerFeedback[contenedor.id])
  timerFeedback[contenedor.id] =setTimeout(() => {contenedor.innerHTML = ""}, 4000)
}

function renderizarAsientos(listaAsientos) {
  contadorLibres.textContent = listaAsientos.filter((a) => !a.ocupado).length
  contenedorAsientos.innerHTML = ""

  listaAsientos.forEach((asiento) => {
    const { id, nombre, precio, ocupado } = asiento

    const tarjeta = document.createElement("div")
    tarjeta.classList.add("tarjeta-asiento")
    tarjeta.dataset.id = id;

    const titulo = document.createElement("h3")
    titulo.textContent = nombre

    const precioTexto = document.createElement("p")
    precioTexto.textContent = `Precio: $${precio}`

    const botonSeleccionar = document.createElement("button")
    botonSeleccionar.type = "button"
    
    botonSeleccionar.textContent = ocupado ? "Ocupado" : "Seleccionar"
    botonSeleccionar.disabled = ocupado

    if (ocupado) {
      tarjeta.classList.add("asiento-comprado")
    } else {
      botonSeleccionar.addEventListener("click", () => seleccionarAsiento(asiento))
      if (asientoSeleccionado && asientoSeleccionado.id === asiento.id) {
        tarjeta.classList.add("asiento-seleccionado")
      }
    }
    tarjeta.append(titulo, precioTexto, botonSeleccionar)
    contenedorAsientos.append(tarjeta)
  })
}

function seleccionarAsiento(asiento) {
  asientoSeleccionado = asiento
  const { id, nombre, precio } = asiento
  labelAsiento.textContent = `Asiento seleccionado: N° ${asiento.id} (${asiento.nombre}) - $${asiento.precio}`
  labelAsiento.style.fontWeight = "bold"
  labelAsiento.style.color = "#1d4ed8"

  inputPrecio.value = precio
  renderizarAsientos(asientos)
}

const excedePeso = (peso, limite) => peso > limite

const calcularRecargo = (pesoMaleta) => excedePeso(pesoMaleta, limiteEquipaje) ? recargoExceso : 0

function actualizarExcesoEquipaje() {
  const peso = Number(inputPesoEquipaje.value) || 0
  inputExcesoEquipaje.value = calcularRecargo(peso)
}

inputPesoEquipaje.addEventListener("input", actualizarExcesoEquipaje)

function datosFormularioValidos(nombre, dni, email, peso) {
  if (!asientoSeleccionado) {
    mostrarFeedback(mensajeForm, "Primero seleccioná un asiento", "error")
    return false
  }
  if (nombre === "" || dni === "") {
    mostrarFeedback(mensajeForm, "Completá nombre y DNI", "error")
    return false
  }
  if (!email.includes("@")) {
    mostrarFeedback(mensajeForm, "Ingresá un correo electrónico válido", "error")
    return false
  }
  if (isNaN(peso) || peso <= 0) {
    mostrarFeedback(mensajeForm, "El peso del equipaje debe ser mayor a 0", "error")
    return false
  }
  if (carrito.some((item) => item.dni === dni)) {
    mostrarFeedback(mensajeForm, "Ya existe un pasaje cargado con ese DNI", "error")
    return false
  }
  return true
}

function agregarAlCarrito() {
  const nombre = document.getElementById("nombre-pasajero").value.trim().toUpperCase()
  const dni = document.getElementById("dni-pasajero").value.trim()
  const email = document.getElementById("email-pasajero").value.trim()
  const peso = Number(document.getElementById("peso-equipaje").value)

  if (!datosFormularioValidos(nombre, dni, email, peso)) {
    return
  }

  const {
    id: asientoId,
    nombre: asientoNombre,
    precio: precioAsiento,
  } = asientoSeleccionado

  const recargo = Number(inputExcesoEquipaje.value) || calcularRecargo(peso)
  const totalPasaje = sumarMontos(precioAsiento, recargo)
  const item = {
    asientoId,
    asiento: asientoNombre,
    pasajero: nombre,
    dni,
    email,
    pesoEquipaje: peso,
    recargo ,
    total: totalPasaje ,
  }

  carrito = [...carrito, item]
  
  asientos = asientos.map((a) => a.id === asientoId ? { ...a, ocupado: true } : a)
  
  sincronizarEstado();
    
  mostrarFeedback(mensajeForm, `Pasaje para ${item.pasajero} agregado al carrito.`, "exito")
  console.log("Pasaje agregado:", item)

  limpiarFormulario()
  renderizarAsientos(asientos)
  renderizarCarrito()
}

function quitarDelCarrito(asientoId) {
  carrito = carrito.filter((item) => item.asientoId !== asientoId)
  asientos = asientos.map((a) => a.id === asientoId ? { ...a, ocupado: false } : a)

  sincronizarEstado()
  mostrarFeedback(feedbackCarrito, `Se quitó el asiento N° ${asientoId} del carrito.`, "error")

  renderizarAsientos(asientos)
  renderizarCarrito()
}

function renderizarCarrito() {
  listaCarrito.innerHTML = ""

  carrito.forEach(({ asientoId, pasajero, total, recargo }) => {
    const detalleRecargo = recargo > 0 ? ` (incluye recargo $${recargo})` : ""

    listaCarrito.innerHTML += `
      <li class="item-carrito">
        <span>
          Asiento N° ${asientoId} | ${pasajero} | $${total}${detalleRecargo}
        </span>
        <button type="button" class="btn-quitar" data-id="${asientoId}">
          Quitar
        </button>
      </li>`
  })
  const preciosCarrito = carrito.map((item) => item.total)
  const totalCarrito = sumarMontos(...preciosCarrito)

  spanTotal.textContent = totalCarrito
  inputPrecio.value = totalCarrito > 0 ? totalCarrito : ""
}

listaCarrito.addEventListener("click", (e) => {const boton = e.target.closest(".btn-quitar")
  boton && quitarDelCarrito(Number(boton.dataset.id))
})

function limpiarFormulario() {
  formPasajero.reset()
  asientoSeleccionado = null
  inputExcesoEquipaje.value = 0
  labelAsiento.textContent = "Asiento seleccionado: Ninguno"
  labelAsiento.style.fontWeight = "normal"
  labelAsiento.style.color = "inherit"
}

async function confirmarReserva() {
  if (carrito.length === 0) {
    mostrarFeedback(feedbackCarrito, "El carrito está vacío", "error")
    return
  }

  const totalIngresado = Number(inputPrecio.value)
  const totalCarrito = sumarMontos(...carrito.map((item) => item.total))
  const totalFinal = totalIngresado > 0 ? totalIngresado : totalCarrito
  const numerosAsientos = carrito.map(({ asientoId }) => `N° ${asientoId}`)
  const cantidadCuotas = Number(selectCuotas.value)
  const valorCuota = (totalFinal / cantidadCuotas).toFixed(2)

  botonConfirmar.disabled = true
  mostrarFeedback(estadoPago, "⏳ Procesando pago...", "exito")

  try {
    await procesarPago(totalFinal)

    sessionStorage.setItem(
      sessionKeyUltimaReserva,
      JSON.stringify({ asientos: numerosAsientos, total: totalFinal, cuotas: cantidadCuotas, valorCuota })
    )

    reservas = [...reservas, ...carrito]
    carrito = []
    sincronizarEstado()

    renderizarAsientos(asientos)
    renderizarCarrito()
    mostrarFeedback(
      feedbackCarrito,
      `¡Reserva confirmada! Asientos: ${numerosAsientos.join(", ")} | Total: $${totalFinal} (${cantidadCuotas} cuotas de $${valorCuota})`,
      "exito"
    )
    mostrarFeedback(estadoPago, "✔️ Pago aprobado", "exito")
  } catch (error) {
    console.error(error)
    mostrarFeedback(feedbackCarrito, "⚠️ No se pudo procesar la operación, intentá de nuevo", "error")
    mostrarFeedback(estadoPago, "❌ Pago no procesado", "error")
  } finally {
    botonConfirmar.disabled = false   // siempre se rehabilita el botón
  }
}


function reiniciarSistema() {
  const confirmado = confirm("Se borrarán el carrito, las reservas y se liberarán todos los asientos. ¿Continuar?")
  if (!confirmado) return

  // 1. Borrar del storage solo las claves de esta app
  localStorage.removeItem(storeKeyCarrito)
  localStorage.removeItem(storeKeyAsientos)
  localStorage.removeItem(storeKeyReservas)
  sessionStorage.removeItem(sessionKeyUltimaReserva)

  // 2. Restaurar el estado en memoria
  asientos = asientosInicial.map((a) => ({ ...a }))
  carrito = []
  reservas = []

  // 3. Restaurar la interfaz
  limpiarFormulario()
  renderizarAsientos(asientos)
  renderizarCarrito()
  mostrarFeedback(feedbackCarrito, "Sistema reiniciado.", "exito")
}


botonConfirmar.addEventListener("click", confirmarReserva)
botonAgregar.addEventListener("click", agregarAlCarrito)
botonReiniciar.addEventListener("click", reiniciarSistema)

iniciarSimulador()
