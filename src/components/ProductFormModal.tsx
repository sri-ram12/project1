import { useEffect, useState, type FormEvent } from 'react';
import { supabase, type Product } from '../lib/supabase';
import { Modal } from './Modal';
import { Spinner } from './ui';

interface Props {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  name: string;
  description: string;
  price: string;
  image_url: string;
  category: string;
  stock: string;
  is_active: boolean;
}

const EMPTY: FormState = {
  name: '',
  description: '',
  price: '',
  image_url: '',
  category: '',
  stock: '',
  is_active: true,
};

export function ProductFormModal({ open, product, onClose, onSaved }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (product) {
      setForm({
        name: product.name,
        description: product.description ?? '',
        price: String(product.price),
        image_url: product.image_url ?? '',
        category: product.category ?? '',
        stock: String(product.stock),
        is_active: product.is_active,
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, product]);

  const update = (key: keyof FormState, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const price = parseFloat(form.price);
    const stock = parseInt(form.stock || '0', 10);
    if (!form.name.trim()) {
      setError('Name is required.');
      setSaving(false);
      return;
    }
    if (isNaN(price) || price < 0) {
      setError('Price must be a non-negative number.');
      setSaving(false);
      return;
    }
    if (isNaN(stock) || stock < 0) {
      setError('Stock must be a non-negative integer.');
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      image_url: form.image_url.trim() || null,
      category: form.category.trim() || null,
      stock,
      is_active: form.is_active,
    };

    const { error: dbError } = product
      ? await supabase.from('products').update(payload).eq('id', product.id)
      : await supabase.from('products').insert(payload);

    setSaving(false);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    onSaved();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? 'Edit product' : 'Add product'}
      description={product ? `Editing "${product.name}"` : 'Create a new catalog entry.'}
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" required>
          <input
            className="input"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            required
          />
        </Field>

        <Field label="Description">
          <textarea
            className="input resize-none"
            rows={3}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Price (USD)" required>
            <input
              className="input"
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={(e) => update('price', e.target.value)}
              required
            />
          </Field>
          <Field label="Stock" required>
            <input
              className="input"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={(e) => update('stock', e.target.value)}
              required
            />
          </Field>
        </div>

        <Field label="Image URL">
          <input
            className="input"
            type="url"
            placeholder="https://images.pexels.com/…"
            value={form.image_url}
            onChange={(e) => update('image_url', e.target.value)}
          />
        </Field>

        <Field label="Category">
          <input
            className="input"
            placeholder="Audio, Home, Apparel…"
            value={form.category}
            onChange={(e) => update('category', e.target.value)}
          />
        </Field>

        <label className="flex items-center gap-3 cursor-pointer select-none">
          <button
            type="button"
            onClick={() => update('is_active', !form.is_active)}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              form.is_active ? 'bg-neutral-900' : 'bg-neutral-200'
            }`}
            role="switch"
            aria-checked={form.is_active}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                form.is_active ? 'translate-x-5' : ''
              }`}
            />
          </button>
          <span className="text-sm text-neutral-700">
            {form.is_active ? 'Visible in store' : 'Hidden from store'}
          </span>
        </label>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex gap-3 justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving && <Spinner className="h-4 w-4" />}
            {product ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-neutral-700 mb-1.5">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  );
}
