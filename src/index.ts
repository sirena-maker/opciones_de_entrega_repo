import "dotenv/config";
import express, { Request, Response } from "express";
import { getDeliveryOptions } from "./shippingService";
import { FenicioOrder, FenicioResponse } from "./types";

const app = express();

// Middleware para parsear JSON
app.use(express.json());

// Logging middleware simple
app.use((req, res, next) => {
  const requestId = req.headers["x-request-id"] || "unknown";
  console.log(
    `[${new Date().toISOString()}] Request ${requestId}: ${req.method} ${req.path}`
  );
  next();
});

// Endpoint principal: GET /opcionesentrega
// Handler unificado para opciones de entrega
const deliveryOptionsHandler = async (req: Request, res: Response) => {
  try {
    // Fenicio envía el body en el request GET (según la documentación), 
    // pero soportamos POST por compatibilidad estándar.
    const order = req.body as FenicioOrder;

    // Validación básica
    if (!order || !order.lineas || !Array.isArray(order.lineas)) {
      const errorResponse: FenicioResponse = {
        status: "ERROR",
        mensaje: "El body de la request debe contener un objeto orden válido con lineas",
        data: null,
      };
      return res.status(400).json(errorResponse);
    }

    // Obtener opciones de entrega
    const opcionesEntrega = await getDeliveryOptions(order);

    // Construir respuesta exitosa
    const successResponse: FenicioResponse = {
      status: "OK",
      mensaje: null,
      data: {
        opcionesEntrega,
      },
    };

    res.json(successResponse);
  } catch (error) {
    console.error("Error al procesar solicitud de opciones de entrega:", error);

    const errorResponse: FenicioResponse = {
      status: "ERROR",
      mensaje:
        error instanceof Error
          ? error.message
          : "Error interno del servidor al procesar la solicitud",
      data: null,
    };

    res.status(500).json(errorResponse);
  }
};

// Endpoint principal: GET y POST /opcionesentrega
app.get("/opcionesentrega", deliveryOptionsHandler);
app.post("/opcionesentrega", deliveryOptionsHandler);

// Health check endpoint (útil para Render.com)
app.get("/health", (req: Request, res: Response) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// Manejo de rutas no encontradas
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: "ERROR",
    mensaje: "Endpoint no encontrado",
    data: null,
  });
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor iniciado en puerto ${PORT}`);
  console.log(`Endpoint disponible: http://localhost:${PORT}/opcionesentrega`);
});

