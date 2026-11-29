import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Auth Store ───────────────────────────────────────────────────────────────
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: (user, accessToken, refreshToken) => {
        const prevUser = get().user;
        // Clear cart if switching accounts or logging in as non-buyer
        if ((prevUser && prevUser.id !== user?.id) || (user && user.role !== 'BUYER')) {
          useCartStore.getState().clearCart();
        }
        localStorage.setItem('accessToken', accessToken);
        if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
        set({ user, accessToken, refreshToken, isAuthenticated: true });
      },

      logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        useCartStore.getState().clearCart();
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      updateUser: (userData) => set((state) => ({ user: { ...state.user, ...userData } })),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);

// ─── Cart Store ───────────────────────────────────────────────────────────────
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [], // [{ productId, name, priceInCents, quantity, images, vendorId, vendorName, variantInfo? }]

      addItem: (product, quantity = 1, variantInfo = null) => {
        const { items } = get();
        const key = variantInfo ? `${product.id}-${JSON.stringify(variantInfo)}` : product.id;
        const existing = items.find((i) =>
          variantInfo
            ? i.productId === product.id && JSON.stringify(i.variantInfo) === JSON.stringify(variantInfo)
            : i.productId === product.id && !i.variantInfo
        );

        if (existing) {
          set({
            items: items.map((i) =>
              i === existing ? { ...i, quantity: i.quantity + quantity } : i
            ),
          });
        } else {
          set({
            items: [
              ...items,
              {
                productId: product.id,
                name: product.name,
                priceInCents: product.priceInCents,
                quantity,
                images: product.images || [],
                vendorId: product.vendor?.id || product.vendorId,
                vendorName: product.vendor?.businessName || product.vendorName || 'Vendor',
                variantInfo,
              },
            ],
          });
        }
      },

      removeItem: (productId, variantInfo = null) => {
        set({
          items: get().items.filter((i) =>
            variantInfo
              ? !(i.productId === productId && JSON.stringify(i.variantInfo) === JSON.stringify(variantInfo))
              : !(i.productId === productId && !i.variantInfo)
          ),
        });
      },

      updateQuantity: (productId, quantity, variantInfo = null) => {
        if (quantity <= 0) {
          get().removeItem(productId, variantInfo);
          return;
        }
        set({
          items: get().items.map((i) =>
            (variantInfo
              ? i.productId === productId && JSON.stringify(i.variantInfo) === JSON.stringify(variantInfo)
              : i.productId === productId && !i.variantInfo)
              ? { ...i, quantity }
              : i
          ),
        });
      },

      clearCart: () => set({ items: [] }),

      get totalItems() {
        return get().items.reduce((sum, i) => sum + i.quantity, 0);
      },

      get totalInCents() {
        return get().items.reduce((sum, i) => sum + i.priceInCents * i.quantity, 0);
      },

      get groupedByVendor() {
        const groups = {};
        for (const item of get().items) {
          if (!groups[item.vendorId]) {
            groups[item.vendorId] = { vendorId: item.vendorId, vendorName: item.vendorName, items: [] };
          }
          groups[item.vendorId].items.push(item);
        }
        return Object.values(groups);
      },
    }),
    {
      name: 'cart-storage',
    }
  )
);
