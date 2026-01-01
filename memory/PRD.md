# HENU Cafetería - PRD

## Problem Statement
Crear una app para la cafetería HENU donde los clientes pueden ver el menú, hacer pedidos para recoger o delivery, con pagos en efectivo y en línea (Stripe). Panel de administración para gestionar productos y pedidos.

## User Personas
1. **Cliente**: Usuario que quiere ordenar bebidas y comida de HENU
2. **Administrador**: Dueño/empleado que gestiona productos y pedidos

## Core Requirements
- Ver menú por categorías (Frappes, Smoothies, Batidos, Hamburguesas, Hot Dogs)
- Carrito de compras con control de cantidades
- Sistema de pedidos con opción de pickup o delivery
- Pagos en efectivo y con tarjeta (Stripe)
- Registro y autenticación de usuarios
- Historial de pedidos para clientes
- Panel de administración para CRUD de productos
- Panel de administración para gestión de pedidos

## Precios Definidos (MXN)
- Frappes: $55
- Smoothies: $55
- Batidos: $50
- Hamburguesas: $80
- Hot Dogs: $40

## What's Been Implemented ✅
- **Frontend**: React con Tailwind CSS, diseño Neo-Brutalist vibrante
- **Backend**: FastAPI con MongoDB
- **Auth**: JWT con registro/login de usuarios
- **Menú**: Vista de productos por categorías con búsqueda
- **Carrito**: Agregar, modificar y eliminar items
- **Checkout**: Selección de delivery type y método de pago
- **Stripe**: Integración de pagos en línea (test mode)
- **Admin Panel**: CRUD de productos y gestión de pedidos
- **UI**: Logo de HENU integrado, diseño colorido y mobile-first

## Tech Stack
- Frontend: React, Tailwind CSS, Shadcn/UI, React Router
- Backend: FastAPI, Motor (async MongoDB)
- Database: MongoDB
- Payments: Stripe (test key)
- Auth: JWT, bcrypt

## Credenciales de Prueba
- Admin: admin@henu.com / admin123

## Next Action Items
1. Agregar notificaciones en tiempo real para nuevos pedidos
2. Implementar sistema de seguimiento de pedidos para clientes
3. Agregar imágenes personalizadas de productos
4. Implementar promociones y descuentos
5. Dashboard de analytics para el admin
