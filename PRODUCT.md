# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro 7 + Tailwind CSS 4 (`@tailwindcss/vite`), sitio estático, zero-JS por defecto. Elegido por el dueño del proyecto.

## Users

Hogares y oficinas pequeñas de Graneros y comunas cercanas (Región de O'Higgins) que consumen agua en bidones de 20 L y necesitan reponerla sin salir de casa. Un segundo público son las **empresas** (oficinas, comercios, colegios) que buscan un convenio con precio por volumen y reparto programado. Entran casi siempre desde el celular (búsqueda local, enlace compartido por WhatsApp) con una pregunta concreta: ¿cuánto cuesta, llegan a mi comuna, cuándo llega y cómo pido?

## Product Purpose

AquaLife es una planta purificadora de agua con reparto a domicilio. La web existe para que el visitante haga su pedido por WhatsApp. El éxito es un chat iniciado con el pedido ya escrito (producto, cantidad, comuna, dirección). Para empresas, el éxito es una solicitud de convenio por WhatsApp desde `/empresas/` (empresa, rubro, comuna, bidones al mes, contacto).

## Positioning

Planta propia en Graneros, Chile: el bidón del cliente se revisa, se lava por dentro y por fuera, se sanitiza, se llena con agua purificada y se sella antes de salir. Se puede ir a la planta a recargar o pedir reparto el mismo día (pedidos antes de la hora de corte).

## Operating Context

- Pedido 100 % por WhatsApp (`wa.me` con mensaje prellenado); no hay carrito, pagos en línea ni backend.
- Pago al recibir: efectivo, transferencia o tarjeta.
- Reparto en una lista cerrada de comunas, con "otra comuna, consultar".
- En la planta: el cliente trae su bidón vacío y se lo devuelven lleno.

## Capabilities and Constraints

- Productos (ajustados a las fotos reales de AquaLife): recarga de bidón 20 L, bidón nuevo 20 L, bidón desechable 10 L con manilla («nuevo formato»), Eco Agua Box 10 L con llave, dispensador de mesa y dispensador eléctrico (ambos a consultar). Precios de ejemplo ⚠️ por confirmar.
- Empresas: página `/empresas/` con formulario «Solicitar convenio». Beneficios de ejemplo ⚠️ (precio por volumen, reparto programado, dispensadores) en `src/data/companies.ts`, por confirmar.
- Todos los datos del negocio viven en `src/data/` (tipados).
- **Todos los datos actuales son de ejemplo**: número de WhatsApp, teléfono, correo, dirección (sin número a propósito), precios, comunas, horario, hora de corte y etapas de purificación. Deben confirmarse con el dueño antes de publicar.
- Dominio previsto: `https://www.aqualife.cl` (por confirmar).

## Brand Commitments

- Nombre: AquaLife (junto, sin espacio, también en los mensajes de WhatsApp). Ojo: la etiqueta real escribe «AQUA LIFE»; falta confirmar con el dueño.
- Logo: vectorización fiel del logo oficial (`GRANEROS · AQUA LIFE · PLANTA PURIFICADORA` con la «Q» de ola), en `src/assets/brand/` y `src/icons/`.
- Voz: español de Chile, directo y concreto, tuteo ("Pide tu agua", "te lo llevamos"). Sin promesas vacías.
- Dirección visual elegida por el dueño: «Etiqueta de planta» (detalle en `DESIGN.md`).

## Evidence on Hand

- Fotos reales de AquaLife (bidones de 20 y 10 L, Eco Agua Box, dispensadores y bidones en planta) en `src/assets/images/originales/`, mejoradas en alta nitidez y encuadre limpio para el catálogo y «Quiénes somos». Proceso, planta y reparto siguen con imágenes referenciales (IA de Google y Unsplash; ver `src/assets/images/CREDITOS.md`).
- No hay testimonios, certificaciones, resolución sanitaria, cifras de clientes ni años de trayectoria confirmados: **no se inventan**.

## Product Principles

1. Cada pantalla deja a un toque de WhatsApp.
2. Precio, comuna y plazo visibles sin buscar.
3. La confianza se demuestra con el proceso real (lavado, sanitizado, sellado), no con adjetivos.
4. Liviana en el celular: carga rápida con datos móviles.

## Accessibility & Inclusion

WCAG 2.2 AA: contraste AA en todo texto, objetivos táctiles de 48 px, navegación por teclado, `prefers-reduced-motion` respetado, contenido visible sin JavaScript.
