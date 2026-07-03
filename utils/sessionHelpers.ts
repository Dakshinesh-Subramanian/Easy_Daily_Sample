/**
 * Normalize stored delivery/session payloads — Flutter sometimes persists inner `response`
 * or a `{ response: { ... } }` envelope depending on save-site.
 */
export function normalizeStoredUserSession(raw: Record<string, any> | null): Record<string, any> | null {
  if (!raw || typeof raw !== 'object') return null;
  const inner = (raw as any).response;
  if (inner && typeof inner === 'object' && !Array.isArray(inner)) {
    return inner as Record<string, any>;
  }
  return raw;
}

/** Mirrors Flutter `_isSessionComplete` essentials (deliveryType, deliveryMode, locationId). */
export function isSessionComplete(session: Record<string, any> | null): boolean {
  if (!session) return false;
  const dt = session.deliveryType;
  const dm = session.deliveryMode;
  const loc = session.locationId;
  const okDt = dt != null && String(dt).trim().length > 0;
  const okDm = dm != null && String(dm).trim().length > 0;
  const okLoc = loc != null && String(loc).trim().length > 0;
  return okDt && okDm && okLoc;
}

/**
 * Chooses product-list endpoint family like Flutter `ProductListBloc.callProductListAPI`:
 * Insta → *_order_date; Single-like → *_order_date; else schedule/multi → product_based_on_category.
 */
export function classifyDeliveryForProductList(deliveryType: string): 'insta' | 'single' | 'schedule' {
  const d = (deliveryType || '').trim().toLowerCase();
  if (d.includes('insta')) return 'insta';
  if (d.includes('single')) return 'single';
  return 'schedule';
}

export function extractProductList(responseEnvelope: any): any[] {
  const list =
    responseEnvelope?.response?.productList ??
    responseEnvelope?.response?.product_list ??
    responseEnvelope?.productList ??
    [];
  return Array.isArray(list) ? list : [];
}

export function extractProductMainCategories(model: any): any[] {
  const list =
    model?.response?.productMainCategoryList ??
    model?.response?.product_main_category_list ??
    [];
  return Array.isArray(list) ? list : [];
}

export function extractProductSubCategories(model: any): any[] {
  const list =
    model?.response?.productSubCategoryList ??
    model?.response?.product_sub_category_list ??
    [];
  return Array.isArray(list) ? list : [];
}
