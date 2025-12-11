import supabase from "./supabaseClient";
import {
  FenicioOrder,
  OpcionEntrega,
  ShippingZone,
  ShippingRuleWithMethod,
} from "./types";

/**
 * Calcula el total del carrito excluyendo líneas de envío (sku que empieza con "ENVIO_")
 */
export function calculateCartTotal(lineas: FenicioOrder["lineas"]): number {
  return lineas
    .filter((linea) => !linea.sku.startsWith("ENVIO_"))
    .reduce((total, linea) => total + linea.precio * linea.cantidad, 0);
}

/**
 * Resuelve la zona de envío basada en country_code y postal_code
 */
export async function resolveShippingZone(
  countryCode: string,
  postalCode: string
): Promise<ShippingZone | null> {
  try {
    // Buscar zonas que coincidan con el país
    const { data: zones, error } = await supabase
      .from("shipping_zones")
      .select("*")
      .eq("country_code", countryCode);

    if (error) {
      console.error("Error al buscar zonas de envío:", error);
      return null;
    }

    if (!zones || zones.length === 0) {
      return null;
    }

    // Buscar la zona donde el código postal esté en el rango
    // Asumimos formato consistente de código postal para comparación simple
    const matchingZone = zones.find((zone) => {
      const from = zone.postal_code_from;
      const to = zone.postal_code_to;

      // Helper for robust postal code comparison
      const compareCodes = (code: string, limit: string, op: ">=" | "<=") => {
        // Try numeric comparison first if both look like numbers
        const codeNum = parseFloat(code);
        const limitNum = parseFloat(limit);

        if (!isNaN(codeNum) && !isNaN(limitNum)) {
          return op === ">=" ? codeNum >= limitNum : codeNum <= limitNum;
        }

        // Fallback to string comparison
        return op === ">=" ? code >= limit : code <= limit;
      };

      // Si ambos límites son null, la zona aplica a todo el país
      if (from === null && to === null) {
        return true;
      }

      // Si solo from es null, verificar que postalCode <= to
      if (from === null && to !== null) {
        return compareCodes(postalCode, to, "<=");
      }

      // Si solo to es null, verificar que postalCode >= from
      if (from !== null && to === null) {
        return compareCodes(postalCode, from, ">=");
      }

      // Si ambos existen, verificar que esté en el rango
      if (from !== null && to !== null) {
        return compareCodes(postalCode, from, ">=") && compareCodes(postalCode, to, "<=");
      }

      return false;
    });

    return matchingZone || null;
  } catch (error) {
    console.error("Error al resolver zona de envío:", error);
    return null;
  }
}

/**
 * Obtiene las reglas de envío aplicables para una zona y total de carrito
 */
export async function getShippingRules(
  zoneId: number,
  cartTotal: number
): Promise<ShippingRuleWithMethod[]> {
  try {
    // Obtener todas las reglas de la zona
    const { data: rules, error } = await supabase
      .from("shipping_rules")
      .select(
        `
        *,
        shipping_methods (
          id,
          code,
          name,
          delivery_type
        )
      `
      )
      .eq("zone_id", zoneId);

    if (error) {
      console.error("Error al buscar reglas de envío:", error);
      return [];
    }

    if (!rules || rules.length === 0) {
      return [];
    }

    // Filtrar reglas que cumplan los límites de cartTotal
    const applicableRules = rules.filter((rule) => {
      // Verificar min_cart_total
      if (rule.min_cart_total !== null && cartTotal < rule.min_cart_total) {
        return false;
      }

      // Verificar max_cart_total
      if (rule.max_cart_total !== null && cartTotal > rule.max_cart_total) {
        return false;
      }

      // TODO: Verificar min_weight y max_weight cuando se implemente
      // if (rule.min_weight !== null && totalWeight < rule.min_weight) {
      //   return false;
      // }
      // if (rule.max_weight !== null && totalWeight > rule.max_weight) {
      //   return false;
      // }

      return true;
    }) as ShippingRuleWithMethod[];

    return applicableRules;
  } catch (error) {
    console.error("Error al obtener reglas de envío:", error);
    return [];
  }
}

/**
 * Construye el array de opciones de entrega a partir de las reglas aplicables
 */
export function buildDeliveryOptions(
  rules: ShippingRuleWithMethod[],
  tipoEntrega: "ENVIO" | "RETIRO"
): OpcionEntrega[] {
  // Filtrar solo las reglas cuyo delivery_type coincida con tipoEntrega
  const filteredRules = rules.filter(
    (rule) => rule.shipping_methods?.delivery_type === tipoEntrega
  );

  return filteredRules.map((rule) => ({
    tipoEntrega: rule.shipping_methods.delivery_type,
    codigo: rule.shipping_methods.code || null,
    disponible: true,
    precioEntrega: rule.price,
    entregaInmediata: rule.is_immediate === true ? true : undefined,
  }));
}

/**
 * Función principal que obtiene las opciones de entrega para una orden
 */
export async function getDeliveryOptions(
  order: FenicioOrder
): Promise<OpcionEntrega[]> {
  // 1. Mapear datos de la orden
  const tipoEntrega = order.tipoEntrega || "ENVIO";
  const countryCode = order.direccionEnvio?.pais || "UY";
  const postalCode = order.direccionEnvio?.codigoPostal || "";

  // 2. Calcular total del carrito
  const cartTotal = calculateCartTotal(order.lineas);

  // 3. Resolver zona de envío
  const zone = await resolveShippingZone(countryCode, postalCode);

  if (!zone) {
    // Si no se encuentra zona, retornar array vacío
    // El handler decidirá si es un error o simplemente no hay opciones
    return [];
  }

  // 4. Obtener reglas aplicables
  const rules = await getShippingRules(zone.id, cartTotal);

  // 5. Construir opciones de entrega
  const opcionesEntrega = buildDeliveryOptions(rules, tipoEntrega);

  return opcionesEntrega;
}

