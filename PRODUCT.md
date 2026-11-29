# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro 7 + Tailwind CSS 4 (`@tailwindcss/vite`), sitio estático, zero-JS por defecto. Elegido por el dueño del proyecto.

## Users

Hogares y oficinas pequeñas de Graneros y comunas cercanas (Región de O'Higgins) que consumen agua en bidones de 20 L y necesitan reponerla sin salir de casa. Entran casi siempre desde el celular (búsqueda local, enlace compartido por WhatsApp) con una pregunta concreta: ¿cuánto cuesta, llegan a mi comuna, cuándo llega y cómo pido?

## Product Purpose

AquaLife es una planta purificadora de agua con reparto a domicilio. La web existe para que el visitante haga su pedido por WhatsApp. El éxito es un chat iniciado con el pedido ya escrito (producto, cantidad, comuna, dirección).

## Positioning

Planta propia en Graneros, Chile: el bidón del cliente se revisa, se lava por dentro y por fuera, se sanitiza, se llena con agua purificada y se sella antes de salir. Se puede ir a la planta a recargar o pedir reparto el mismo día (pedidos antes de la hora de corte).

## Operating Context

- Pedido 100 % por WhatsApp (`wa.me` con mensaje prellenado); no hay carrito, pagos en línea ni backend.
- Pago al recibir: efectivo, transferencia o tarjeta.
- Reparto en una lista cerrada de comunas, con "otra comuna, consultar".
- En la planta: el cliente trae su bidón vacío y se lo devuelven lleno.

## Capabilities and Constraints

- Productos: recarga de bidón 20 L, bidón nuevo 20 L, bidón con manilla 6 L, pack 12 × 500 ml, dispensador de piso (a consultar).
- Todos los datos del negocio viven en `src/data/` (tipados).
- **Todos los datos actuales son de ejemplo**: número de WhatsApp, teléfono, correo, dirección (sin número a propósito), precios, comunas, horario, hora de corte y etapas de purificación. Deben confirmarse con el dueño antes de publicar.
- Dominio previsto: `https://www.aqualife.cl` (por confirmar).

## Brand Commitments

- Nombre: AquaLife (junto, sin espacio, también en los mensajes de WhatsApp).
- Voz: español de Chile, directo y concreto, tuteo ("Pide tu agua", "te lo llevamos"). Sin promesas vacías.
- Dirección visual elegida por el dueño: «Etiqueta de planta» (ver la dirección del sitio en el plan aprobado).

## Evidence on Hand

- Fotos temporales de Unsplash en `src/assets/images/` (créditos en `src/assets/images/CREDITOS.md`); no son de la planta real.
- No hay testimonios, certificaciones, resolución sanitaria, cifras de clientes ni años de trayectoria confirmados: **no se inventan**.

## Product Principles

1. Cada pantalla deja a un toque de WhatsApp.
2. Precio, comuna y plazo visibles sin buscar.
3. La confianza se demuestra con el proceso real (lavado, sanitizado, sellado), no con adjetivos.
4. Liviana en el celular: carga rápida con datos móviles.

## Accessibility & Inclusion

WCAG 2.2 AA: contraste AA en todo texto, objetivos táctiles de 48 px, navegación por teclado, `prefers-reduced-motion` respetado, contenido visible sin JavaScript.
