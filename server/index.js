const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const FIREBASE_BASE_URL = process.env.FIREBASE_BASE_URL || 'https://eccomer-2d8d2-default-rtdb.firebaseio.com';

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  'https://mcdhnxkzsbcifsaijieu.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1jZGhueGt6c2JjaWZzYWlqaWV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc4ODEwOTAsImV4cCI6MjA3MzQ1NzA5MH0.njdhv1MANZ0K1EFTsfAl61F38aVxspkgtbNo2GGZUYY';

const supabaseAnon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const firebaseUrl = (path) => `${FIREBASE_BASE_URL}${path}`;

async function forwardToFirebase(req, res, { method, path, body }) {
  try {
    const response = await fetch(firebaseUrl(path), {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (e) {
      data = text;
    }

    if (!response.ok) {
      return res.status(response.status).json({ error: data || 'Firebase request failed' });
    }

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
}

function getBearerToken(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  if (type !== 'Bearer' || !token) return null;
  return token;
}

async function requireUser(req, res) {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Missing Authorization Bearer token' });
    return null;
  }

  const { data, error } = await supabaseAnon.auth.getUser(token);
  if (error || !data || !data.user) {
    res.status(401).json({ error: 'Invalid token' });
    return null;
  }

  return { token, user: data.user };
}

function supabaseAuthed(token) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

function mapProfileToUser(profileData, fallbackAuthUser) {
  if (!profileData) {
    return {
      id: fallbackAuthUser.id,
      email: fallbackAuthUser.email || '',
      name: (fallbackAuthUser.user_metadata && fallbackAuthUser.user_metadata.name) || 'Пользователь',
      phone: fallbackAuthUser.user_metadata && fallbackAuthUser.user_metadata.phone,
      createdAt: fallbackAuthUser.created_at || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    id: profileData.id,
    email: profileData.email,
    name: profileData.name,
    phone: profileData.phone,
    address: profileData.address,
    dateOfBirth: profileData.date_of_birth,
    gender: profileData.gender,
    profileImage: profileData.profile_image,
    createdAt: profileData.created_at,
    updatedAt: profileData.updated_at,
    preferences: {
      newsletter: profileData.newsletter_subscription,
      notifications: profileData.notifications_enabled,
    },
  };
}

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password });
    if (error || !data || !data.user || !data.session) {
      return res.status(401).json({ error: (error && error.message) || 'Login failed' });
    }

    const authed = supabaseAuthed(data.session.access_token);
    const { data: profileData } = await authed
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    const user = mapProfileToUser(profileData, data.user);

    return res.json({
      user,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const credentials = req.body || {};
    const email = String(credentials.email || '').trim().toLowerCase();
    const password = String(credentials.password || '').trim();
    const confirmPassword = String(credentials.confirmPassword || '').trim();
    const name = String(credentials.name || '').trim();

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Пароли не совпадают' });
    }
    if (!credentials.agreeToTerms) {
      return res.status(400).json({ error: 'Необходимо согласиться с условиями использования' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Введите корректный email' });
    }

    const { data: authData, error: authError } = await supabaseAnon.auth.signUp({
      email,
      password,
    });

    if (authError || !authData || !authData.user) {
      return res.status(400).json({ error: (authError && authError.message) || 'Ошибка регистрации пользователя' });
    }

    if (authData.session && authData.session.access_token) {
      const authed = supabaseAuthed(authData.session.access_token);
      try {
        await authed.rpc('create_or_update_profile', {
          p_id: authData.user.id,
          p_email: email,
          p_name: name || 'Пользователь',
          p_phone: credentials.phone || null,
        });
      } catch (_) {
        // non-blocking
      }
    }

    const user = {
      id: authData.user.id,
      email,
      name,
      phone: credentials.phone || '',
      createdAt: authData.user.created_at || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return res.json({
      user,
      access_token: authData.session ? authData.session.access_token : null,
      refresh_token: authData.session ? authData.session.refresh_token : null,
      expires_at: authData.session ? authData.session.expires_at : null,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.get('/api/me', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { data: profileData } = await authed
      .from('profiles')
      .select('*')
      .eq('id', auth.user.id)
      .single();

    const user = mapProfileToUser(profileData, auth.user);
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.get('/api/cart', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { data, error } = await authed
      .from('cart_items')
      .select('*')
      .eq('user_id', auth.user.id);

    if (error) return res.status(400).json({ error: error.message });
    return res.json({ items: data || [] });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/cart', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const { productId, quantity } = req.body || {};
    const qty = Number(quantity || 1);
    if (!productId || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Invalid cart item' });
    }

    const authed = supabaseAuthed(auth.token);
    const { data: existing, error: selectError } = await authed
      .from('cart_items')
      .select('*')
      .eq('user_id', auth.user.id)
      .eq('product_id', productId);

    if (selectError) return res.status(400).json({ error: selectError.message });

    if (existing && existing.length > 0) {
      const { error: updateError } = await authed
        .from('cart_items')
        .update({
          quantity: existing[0].quantity + qty,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing[0].id);

      if (updateError) return res.status(400).json({ error: updateError.message });
    } else {
      const { error: insertError } = await authed
        .from('cart_items')
        .insert([
          {
            user_id: auth.user.id,
            product_id: productId,
            quantity: qty,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]);

      if (insertError) return res.status(400).json({ error: insertError.message });
    }

    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.patch('/api/cart/:productId', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const productId = req.params.productId;
    const quantity = Number((req.body || {}).quantity);

    const authed = supabaseAuthed(auth.token);
    if (!Number.isFinite(quantity)) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }

    if (quantity <= 0) {
      const { error } = await authed
        .from('cart_items')
        .delete()
        .eq('user_id', auth.user.id)
        .eq('product_id', productId);
      if (error) return res.status(400).json({ error: error.message });
      return res.json({ ok: true });
    }

    const { error } = await authed
      .from('cart_items')
      .update({ quantity, updated_at: new Date().toISOString() })
      .eq('user_id', auth.user.id)
      .eq('product_id', productId);
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.delete('/api/cart/:productId', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { error } = await authed
      .from('cart_items')
      .delete()
      .eq('user_id', auth.user.id)
      .eq('product_id', req.params.productId);
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.delete('/api/cart', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { error } = await authed
      .from('cart_items')
      .delete()
      .eq('user_id', auth.user.id);
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.get('/api/wishlist', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { data, error } = await authed
      .from('wishlist_items')
      .select('product_id')
      .eq('user_id', auth.user.id);
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ items: (data || []).map((x) => x.product_id) });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/wishlist/toggle', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const { productId } = req.body || {};
    if (!productId) return res.status(400).json({ error: 'Missing productId' });

    const authed = supabaseAuthed(auth.token);
    const { data: existing, error: selectError } = await authed
      .from('wishlist_items')
      .select('*')
      .eq('user_id', auth.user.id)
      .eq('product_id', productId);
    if (selectError) return res.status(400).json({ error: selectError.message });

    if (existing && existing.length > 0) {
      const { error: deleteError } = await authed
        .from('wishlist_items')
        .delete()
        .eq('id', existing[0].id);
      if (deleteError) return res.status(400).json({ error: deleteError.message });
      return res.json({ isAdded: false });
    }

    const { error: insertError } = await authed
      .from('wishlist_items')
      .insert([
        {
          user_id: auth.user.id,
          product_id: productId,
          created_at: new Date().toISOString(),
        },
      ]);
    if (insertError) return res.status(400).json({ error: insertError.message });
    return res.json({ isAdded: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { data, error } = await authed
      .from('orders')
      .select('*')
      .eq('user_id', auth.user.id)
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ orders: data || [] });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const orderData = req.body || {};
    const items = Array.isArray(orderData.items) ? orderData.items : [];
    const totalAmount = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);

    const authed = supabaseAuthed(auth.token);
    const { data: order, error: orderError } = await authed
      .from('orders')
      .insert([
        {
          user_id: auth.user.id,
          total_amount: totalAmount,
          shipping_address: orderData.shipping_address,
          shipping_method: orderData.shipping_method,
          payment_method: orderData.payment_method,
          notes: orderData.notes,
        },
      ])
      .select()
      .single();
    if (orderError) return res.status(400).json({ error: orderError.message });

    const orderItems = items.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      product_name: item.product_name,
      product_image: item.product_image,
      quantity: item.quantity,
      price: item.price,
      total: Number(item.price || 0) * Number(item.quantity || 0),
    }));

    if (orderItems.length > 0) {
      const { error: itemsError } = await authed.from('order_items').insert(orderItems);
      if (itemsError) return res.status(400).json({ error: itemsError.message });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.get('/api/progression', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { data, error } = await authed
      .from('user_progression')
      .select('*')
      .eq('user_id', auth.user.id)
      .single();

    if (error) {
      return res.json({ progression: null });
    }

    return res.json({ progression: data });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/progression/init', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { data, error } = await authed
      .from('user_progression')
      .insert({
        user_id: auth.user.id,
        level: 1,
        experience: 0,
        max_experience: 1000,
        coins: 0,
      })
      .select()
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ progression: data });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/progression/experience', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const gain = Number((req.body || {}).amount || 0);
    const authed = supabaseAuthed(auth.token);

    const { data: currentData, error: fetchError } = await authed
      .from('user_progression')
      .select('*')
      .eq('user_id', auth.user.id)
      .single();
    if (fetchError || !currentData) return res.status(400).json({ error: 'Progression not found' });

    const { data, error } = await authed
      .from('user_progression')
      .update({
        experience: currentData.experience + gain,
        last_xp_gain: new Date().toISOString(),
      })
      .eq('user_id', auth.user.id)
      .select()
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ progression: data });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/progression/coins', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const change = Number((req.body || {}).amount || 0);
    const authed = supabaseAuthed(auth.token);

    const { data: currentData, error: fetchError } = await authed
      .from('user_progression')
      .select('*')
      .eq('user_id', auth.user.id)
      .single();
    if (fetchError || !currentData) return res.status(400).json({ error: 'Progression not found' });

    const { data, error } = await authed
      .from('user_progression')
      .update({ coins: currentData.coins + change })
      .eq('user_id', auth.user.id)
      .select()
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ progression: data });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/progression/level-up', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const authed = supabaseAuthed(auth.token);
    const { data, error } = await authed.rpc('level_up_user', { p_user_id: auth.user.id });
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ result: data });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.get('/api/coupons', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const onlyUnused = String(req.query.onlyUnused || '').toLowerCase() === 'true';
    const authed = supabaseAuthed(auth.token);
    let query = authed
      .from('user_coupons')
      .select('*')
      .eq('user_id', auth.user.id)
      .order('purchased_at', { ascending: false });

    if (onlyUnused) {
      query = query.eq('is_used', false);
    }

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ coupons: data || [] });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/coupons/purchase', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const { couponId, couponName, discountPercent, cost, rarity } = req.body || {};
    const numericCost = Number(cost);
    const numericDiscount = Number(discountPercent);
    if (!couponId || !couponName || !Number.isFinite(numericCost) || !Number.isFinite(numericDiscount)) {
      return res.status(400).json({ error: 'Invalid coupon payload' });
    }

    const authed = supabaseAuthed(auth.token);
    const { data: progression, error: progressionError } = await authed
      .from('user_progression')
      .select('coins')
      .eq('user_id', auth.user.id)
      .single();

    if (progressionError || !progression) {
      return res.status(400).json({ error: 'Progression not found' });
    }

    if (progression.coins < numericCost) {
      return res.status(400).json({ error: 'Not enough coins' });
    }

    const { error: coinsError } = await authed
      .from('user_progression')
      .update({ coins: progression.coins - numericCost })
      .eq('user_id', auth.user.id);
    if (coinsError) return res.status(400).json({ error: coinsError.message });

    const { error: couponError } = await authed
      .from('user_coupons')
      .insert({
        user_id: auth.user.id,
        coupon_id: couponId,
        coupon_name: couponName,
        discount_percent: numericDiscount,
        cost: numericCost,
        rarity: rarity,
      });

    if (couponError) {
      await authed
        .from('user_progression')
        .update({ coins: progression.coins })
        .eq('user_id', auth.user.id);
      return res.status(400).json({ error: couponError.message });
    }

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.post('/api/coupons/use', async (req, res) => {
  try {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const { couponRowId } = req.body || {};
    if (!couponRowId) return res.status(400).json({ error: 'Missing couponRowId' });

    const authed = supabaseAuthed(auth.token);
    const { error } = await authed
      .from('user_coupons')
      .update({ is_used: true, used_at: new Date().toISOString() })
      .eq('user_id', auth.user.id)
      .eq('id', couponRowId)
      .eq('is_used', false);

    if (error) return res.status(400).json({ error: error.message });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', details: String(err) });
  }
});

app.get('/api/products', (req, res) =>
  forwardToFirebase(req, res, { method: 'GET', path: '/products.json' })
);
app.post('/api/products', (req, res) =>
  forwardToFirebase(req, res, { method: 'POST', path: '/products.json', body: req.body })
);
app.patch('/api/products/:id', (req, res) =>
  forwardToFirebase(req, res, { method: 'PATCH', path: `/products/${req.params.id}.json`, body: req.body })
);
app.delete('/api/products/:id', (req, res) =>
  forwardToFirebase(req, res, { method: 'DELETE', path: `/products/${req.params.id}.json` })
);

app.get('/api/brands', (req, res) =>
  forwardToFirebase(req, res, { method: 'GET', path: '/brands.json' })
);
app.post('/api/brands', (req, res) =>
  forwardToFirebase(req, res, { method: 'POST', path: '/brands.json', body: req.body })
);
app.patch('/api/brands/:id', (req, res) =>
  forwardToFirebase(req, res, { method: 'PATCH', path: `/brands/${req.params.id}.json`, body: req.body })
);
app.delete('/api/brands/:id', (req, res) =>
  forwardToFirebase(req, res, { method: 'DELETE', path: `/brands/${req.params.id}.json` })
);

app.get('/api/categories', (req, res) =>
  forwardToFirebase(req, res, { method: 'GET', path: '/categories.json' })
);
app.post('/api/categories', (req, res) =>
  forwardToFirebase(req, res, { method: 'POST', path: '/categories.json', body: req.body })
);
app.patch('/api/categories/:id', (req, res) =>
  forwardToFirebase(req, res, { method: 'PATCH', path: `/categories/${req.params.id}.json`, body: req.body })
);
app.delete('/api/categories/:id', (req, res) =>
  forwardToFirebase(req, res, { method: 'DELETE', path: `/categories/${req.params.id}.json` })
);

app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT || 5000);
app.listen(PORT, () => {
  process.stdout.write(`API server listening on http://localhost:${PORT}\n`);
});
