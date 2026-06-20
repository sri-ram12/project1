import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

interface PlaceOrderBody {
  shipping_address: string;
  items: { product_id: number; quantity: number }[];
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) {
      return json({ error: 'Authentication required' }, 401);
    }

    // Verify the caller's JWT locally so we trust neither client-supplied ids
    // nor the service-role client to identify the user.
    const userClient = createClient(supabaseUrl, serviceRoleKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) {
      return json({ error: 'Invalid or expired session' }, 401);
    }
    const userId = userData.user.id;

    const body = await req.json().catch(() => null) as PlaceOrderBody | null;
    if (!body || typeof body.shipping_address !== 'string' || !Array.isArray(body.items)) {
      return json({ error: 'Invalid request body' }, 400);
    }
    const shippingAddress = body.shipping_address.trim();
    if (shippingAddress.length < 8) {
      return json({ error: 'A complete shipping address is required' }, 400);
    }
    const items = body.items.filter(
      (i) =>
        i &&
        typeof i.product_id === 'number' &&
        Number.isInteger(i.product_id) &&
        typeof i.quantity === 'number' &&
        Number.isInteger(i.quantity) &&
        i.quantity > 0,
    );
    if (items.length === 0) {
      return json({ error: 'Cart is empty' }, 400);
    }

    // Execute as the service role (bypasses RLS). The RPC is granted EXECUTE
    // only to service_role, so it cannot be invoked directly by anon or
    // authenticated clients over the REST API. Ownership is enforced inside the
    // function via the verified p_user_id, which the edge function extracts from
    // the caller's JWT — the client cannot spoof it.
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data, error } = await adminClient.rpc('place_order', {
      p_user_id: userId,
      p_shipping_address: shippingAddress,
      p_items: items,
    });

    if (error) {
      return json({ error: error.message }, 400);
    }

    return json({ order_id: data, user_id: userId });
  } catch (err) {
    return json({ error: (err as Error)?.message ?? 'Unexpected error' }, 500);
  }
});
