# Microservicio de Opciones de Entrega - Fenicio eCommerce

Microservicio backend en Node.js con TypeScript y Express que implementa el servicio de "Opciones de entrega" de Fenicio eCommerce, diseñado para desplegarse en Render.com como Web Service.

## Descripción

Este microservicio expone un endpoint GET `/opcionesentrega` que recibe una orden de Fenicio en el body y devuelve las opciones de entrega disponibles según las reglas configuradas en Supabase (PostgreSQL).

## Requisitos Previos

- Node.js >= 18.0.0
- npm o yarn
- Cuenta de Supabase con las tablas configuradas

## Instalación de Dependencias

```bash
npm install
```

## Configuración de Variables de Entorno

Crear un archivo `.env` en la raíz del proyecto con las siguientes variables:

```
SUPABASE_URL=tu_url_de_supabase
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key_de_supabase
PORT=3000
```

**Nota:** Para producción en Render.com, configurar estas variables en el panel de configuración de Render, no usar archivo `.env`.

## Estructura de Base de Datos

El servicio espera las siguientes tablas en Supabase:

### shipping_zones
- id (number)
- name (string)
- country_code (string)
- postal_code_from (string | null)
- postal_code_to (string | null)

### shipping_methods
- id (number)
- code (string)
- name (string)
- delivery_type (string) - valores: "ENVIO" o "RETIRO"

### shipping_rules
- id (number)
- zone_id (number) - FK a shipping_zones.id
- method_id (number) - FK a shipping_methods.id
- min_cart_total (number | null)
- max_cart_total (number | null)
- min_weight (number | null)
- max_weight (number | null)
- price (number | null)
- is_immediate (boolean | null)

## Ejecución en Desarrollo

```bash
npm run dev
```

El servidor se iniciará en `http://localhost:3000` con hot-reload habilitado.

## Compilación y Ejecución en Producción

### Compilar TypeScript a JavaScript:

```bash
npm run build
```

Esto generará los archivos JavaScript en la carpeta `dist/`.

### Ejecutar la aplicación compilada:

```bash
npm start
```

## Despliegue en Render.com

1. Conectar tu repositorio Git a Render.com
2. Configurar como "Web Service"
3. Configurar las variables de entorno:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `PORT` (opcional, Render lo asigna automáticamente)
4. Configurar el comando de build: `npm run build`
5. Configurar el comando de start: `npm start`
6. Render automáticamente detectará Node.js y usará el `package.json`

## Endpoints

### GET /opcionesentrega

Recibe en el body un objeto orden de Fenicio y devuelve las opciones de entrega disponibles.

**Request Body (ejemplo):**
```json
{
  "tipoEntrega": "ENVIO",
  "moneda": "UYU",
  "direccionEnvio": {
    "codigoPostal": "11000",
    "pais": "UY"
  },
  "lineas": [
    {
      "sku": "PROD001",
      "cantidad": 2,
      "precio": 1000
    }
  ]
}
```

**Response (éxito):**
```json
{
  "status": "OK",
  "mensaje": null,
  "data": {
    "opcionesEntrega": [
      {
        "tipoEntrega": "ENVIO",
        "codigo": "ENVIO01",
        "disponible": true,
        "precioEntrega": 500
      }
    ]
  }
}
```

**Response (error):**
```json
{
  "status": "ERROR",
  "mensaje": "Descripción del error",
  "data": null
}
```

### GET /health

Endpoint de health check para monitoreo.

## Lógica de Negocio

1. Calcula el total del carrito excluyendo líneas cuyo SKU empiece con "ENVIO_"
2. Resuelve la zona de envío basada en país y código postal
3. Busca reglas de envío aplicables según:
   - Zona encontrada
   - Límites de monto mínimo/máximo del carrito
   - Tipo de entrega (ENVIO o RETIRO)
4. Construye y devuelve el array de opciones de entrega

## Estructura del Proyecto

```
.
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts              # Entrypoint del servidor Express
│   ├── supabaseClient.ts     # Cliente de Supabase
│   ├── types.ts              # Tipos TypeScript
│   └── shippingService.ts    # Lógica de negocio
└── README.md
```

## Notas

- El servicio filtra automáticamente las líneas de envío (SKU que empieza con "ENVIO_") al calcular el total del carrito
- Si no se encuentra una zona de envío, se retorna un array vacío de opciones
- El manejo de peso (min_weight/max_weight) está preparado en el código pero no implementado completamente
- Los logs se muestran en consola para facilitar el debugging

