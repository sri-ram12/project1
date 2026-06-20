/*
# Tighten SECURITY DEFINER function exposure

## Context
`public.place_order` must remain SECURITY DEFINER because it inserts into
`order_items` and atomically decrements product stock — both of which are
admin-only under RLS. The previous setup granted EXECUTE to `authenticated`,
which the security scanner flags as "Signed-In Users Can Execute SECURITY
DEFINER Function". Order placement is now routed through an edge function
that verifies the caller's JWT and invokes the RPC as the `service_role`, so
the RPC no longer needs to be directly callable by anon/authenticated.

## Changes
1. Recreate `place_order(p_user_id uuid, p_shipping_address text, p_items jsonb)`:
   - Adds an explicit `p_user_id` parameter. The edge function extracts the user
     id from a verified JWT and passes it; the function no longer relies on
     `auth.uid()` (which is null when called as service_role).
   - Still SECURITY DEFINER + SET search_path = public.
   - Validates `p_user_id IS NOT NULL` (defense in depth — the edge function
     always supplies it, but the function guards itself too).
   - All RLS-bypassing behavior is confined to this one audited function.

2. Revoke EXECUTE from PUBLIC, anon, AND authenticated. Grant only to
   service_role. The edge function (running with the service role key) is the
     sole caller.

3. `set_updated_at`: confirm a fixed, immutable search_path. Already recreated
   in migration 002 with SET search_path = public; this migration re-asserts it
   to be safe against any out-of-order replay.

## Notes
- No data is dropped or renamed. Existing orders/order_items are untouched.
- The frontend no longer calls supabase.rpc('place_order') directly; it calls
  the place-order edge function instead.
*/

-- 1. Recompile set_updated_at with an immutable search_path (idempotent).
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

-- 2. Recreate place_order with an explicit user-id parameter.
DROP FUNCTION IF EXISTS public.place_order(text, jsonb);
DROP FUNCTION IF EXISTS public.place_order(uuid, text, jsonb);

CREATE OR REPLACE FUNCTION public.place_order(
  p_user_id uuid,
  p_shipping_address text,
  p_items jsonb
) RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id bigint;
  v_item jsonb;
  v_product products%ROWTYPE;
  v_total numeric(12,2) := 0;
  v_qty int;
  v_pid bigint;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  INSERT INTO orders (user_id, status, total, shipping_address)
  VALUES (p_user_id, 'paid', 0, p_shipping_address)
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT jsonb_array_elements(p_items)
  LOOP
    v_pid := (v_item->>'product_id')::bigint;
    v_qty := (v_item->>'quantity')::int;

    SELECT * INTO v_product FROM products WHERE id = v_pid AND is_active = true FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found or inactive', v_pid;
    END IF;
    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (available %, requested %)',
        v_product.name, v_product.stock, v_qty;
    END IF;

    UPDATE products SET stock = stock - v_qty WHERE id = v_pid;

    INSERT INTO order_items (order_id, product_id, name, price, quantity)
    VALUES (v_order_id, v_pid, v_product.name, v_product.price, v_qty);

    v_total := v_total + (v_product.price * v_qty);
  END LOOP;

  UPDATE orders SET total = v_total WHERE id = v_order_id;

  RETURN v_order_id;
END;
$$;

-- 3. Lock EXECUTE to service_role only.
REVOKE ALL ON FUNCTION public.place_order(uuid, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.place_order(uuid, text, jsonb) FROM anon;
REVOKE ALL ON FUNCTION public.place_order(uuid, text, jsonb) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(uuid, text, jsonb) TO service_role;
