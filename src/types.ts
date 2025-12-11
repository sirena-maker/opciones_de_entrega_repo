// Tipos para la request de Fenicio (objeto orden)
export type FenicioOrder = {
  tipoEntrega?: "ENVIO" | "RETIRO";
  moneda: string;
  direccionEnvio?: {
    codigoPostal?: string;
    pais?: string;
  };
  lineas: Array<{
    sku: string;
    cantidad: number;
    precio: number;
  }>;
  // Campos adicionales que pueden venir en la orden
  [key: string]: any;
};

// Tipos para las tablas de Supabase
export type ShippingZone = {
  id: number;
  name: string;
  country_code: string;
  postal_code_from: string | null;
  postal_code_to: string | null;
};

export type ShippingMethod = {
  id: number;
  code: string;
  name: string;
  delivery_type: "ENVIO" | "RETIRO";
};

export type ShippingRule = {
  id: number;
  zone_id: number;
  method_id: number;
  min_cart_total: number | null;
  max_cart_total: number | null;
  min_weight: number | null;
  max_weight: number | null;
  price: number | null;
  is_immediate: boolean | null;
};

// Tipo para el join de shipping_rules con shipping_methods
export type ShippingRuleWithMethod = ShippingRule & {
  shipping_methods: ShippingMethod;
};

// Tipo de respuesta de opción de entrega
export type OpcionEntrega = {
  tipoEntrega: "ENVIO" | "RETIRO";
  codigo: string | null;
  disponible: boolean;
  precioEntrega: number | null;
  entregaInmediata?: boolean;
};

// Tipo de respuesta estándar de Fenicio
export type FenicioResponse =
  | {
      status: "OK";
      mensaje: string | null;
      data: {
        opcionesEntrega: OpcionEntrega[];
      };
    }
  | {
      status: "ERROR";
      mensaje: string;
      data: null;
    };

