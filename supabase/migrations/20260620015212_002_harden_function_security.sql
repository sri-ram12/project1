/*
# Harden function security

1. set_updated_at: mutable search_path
   - `public.set_updated_at` was declared without an explicit search_path, so a
     caller could shadow its resolution. Recreate it with `SET search_path = public`
     (the function only references `now()`, which is safe; the explicit path still
     removes the mutable-search_path finding) and re-attach the existing trigger.

2. place_order: SECURITY DEFINER reachable by anon/authenticated
   - Previously `GRANT EXECUTE ... TO authenticated`. The `anon` role inherits
     EXECUTE through PUBLIC-style grants and could invoke the function over the
     REST RPC endpoint. The function begins with `IF auth.uid() IS NULL THEN
     RAISE`, so anon calls would error out at runtime, but we should not rely on
     runtime checks alone — revoke EXECUTE from PUBLIC and anon explicitly, and
     keep it granted only to `authenticated` (the intended caller) while
     retaining SECURITY DEFINER so the RPC can insert order_items and decrement
     stock on behalf of the signed-in customer.

   Note: a SECURITY DEFINER function callable by `authenticated` is intentional
   here — it is the only way for a customer to atomically create an order + items
   and decrement stock despite RLS on order_items. The function re-validates
   `auth.uid()` at the top of its body.
*/

-- 1. Recreate set_updated_at with a fixed search_path.
DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
DROP FUNCTION IF EXISTS public.set_updated_at();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Lock down place_order EXECUTE privilege.
REVOKE ALL ON FUNCTION public.place_order(text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.place_order(text, jsonb) FROM anon;
GRANT EXECUTE ON FUNCTION public.place_order(text, jsonb) TO authenticated;
