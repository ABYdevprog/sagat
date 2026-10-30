import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Watch } from '../../shared/types';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';

export interface WishlistContextType {
  wishlistIds: Set<string>;
  wishlistWatches: Watch[];
  items: Watch[];
  wishlistCount: number;
  count: number;
  isLoading: boolean;
  isInWishlist: (watchId: string) => boolean;
  toggleWishlist: (watchOrId: Watch | string) => Promise<void>;
  addToWishlist: (watchOrId: Watch | string) => Promise<void>;
  removeFromWishlist: (watchId: string) => Promise<void>;
  moveToCart: (watch: Watch) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [wishlistWatches, setWishlistWatches] = useState<Watch[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load guest wishlist from localStorage
  const getGuestWishlist = (): string[] => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem('sagat_guest_wishlist');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  };

  const saveGuestWishlist = (ids: string[]) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sagat_guest_wishlist', JSON.stringify(ids));
    }
  };

  const refreshWishlist = useCallback(async () => {
    setIsLoading(true);
    if (!isAuthenticated) {
      // Guest mode
      const guestIds = getGuestWishlist();
      setWishlistIds(new Set(guestIds));

      // Attempt to load watch details for guest items if we have IDs
      if (guestIds.length > 0) {
        try {
          const res = await api.get<any>('/watches', { limit: 100 });
          const allWatches: Watch[] = res.watches || res.items || [];
          const matched = allWatches.filter((w) => guestIds.includes(w.id));
          setWishlistWatches(matched);
        } catch {
          setWishlistWatches([]);
        }
      } else {
        setWishlistWatches([]);
      }
      setIsLoading(false);
      return;
    }

    // Authenticated mode: Sync guest items first if any exist
    const guestIds = getGuestWishlist();
    if (guestIds.length > 0) {
      try {
        await api.post('/wishlist/sync', { watchIds: guestIds });
        localStorage.removeItem('sagat_guest_wishlist');
      } catch (err) {
        console.error('Failed to sync guest wishlist on login', err);
      }
    }

    try {
      const res = await api.get<any>('/wishlist');
      const items: Watch[] = res.items || res.watches || [];
      setWishlistWatches(items);
      setWishlistIds(new Set(items.map((w) => w.id)));
    } catch (err) {
      console.error('Failed to fetch wishlist', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist, user?.id]);

  const isInWishlist = useCallback(
    (watchId: string): boolean => {
      return wishlistIds.has(watchId);
    },
    [wishlistIds]
  );

  const addToWishlist = async (watchOrId: Watch | string): Promise<void> => {
    const watchId = typeof watchOrId === 'string' ? watchOrId : watchOrId.id;
    if (wishlistIds.has(watchId)) return;

    // Optimistic update
    setWishlistIds((prev) => new Set([...prev, watchId]));
    if (typeof watchOrId !== 'string') {
      setWishlistWatches((prev) => [...prev.filter((w) => w.id !== watchId), watchOrId]);
    }

    if (!isAuthenticated) {
      const guest = getGuestWishlist();
      if (!guest.includes(watchId)) {
        saveGuestWishlist([...guest, watchId]);
      }
      return;
    }

    try {
      await api.post('/wishlist', { watchId });
    } catch (err) {
      console.error('Failed to add to wishlist:', err);
      // Rollback
      setWishlistIds((prev) => {
        const next = new Set(prev);
        next.delete(watchId);
        return next;
      });
      setWishlistWatches((prev) => prev.filter((w) => w.id !== watchId));
    }
  };

  const removeFromWishlist = async (watchId: string): Promise<void> => {
    // Optimistic update
    setWishlistIds((prev) => {
      const next = new Set(prev);
      next.delete(watchId);
      return next;
    });
    setWishlistWatches((prev) => prev.filter((w) => w.id !== watchId));

    if (!isAuthenticated) {
      const guest = getGuestWishlist().filter((id) => id !== watchId);
      saveGuestWishlist(guest);
      return;
    }

    try {
      await api.delete(`/wishlist/${watchId}`);
    } catch (err) {
      console.error('Failed to remove from wishlist:', err);
      await refreshWishlist();
    }
  };

  const toggleWishlist = async (watchOrId: Watch | string): Promise<void> => {
    const watchId = typeof watchOrId === 'string' ? watchOrId : watchOrId.id;
    if (isInWishlist(watchId)) {
      await removeFromWishlist(watchId);
    } else {
      await addToWishlist(watchOrId);
    }
  };

  const moveToCart = async (watch: Watch): Promise<void> => {
    await removeFromWishlist(watch.id);
  };

  const wishlistCount = wishlistIds.size;

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistWatches,
        items: wishlistWatches,
        wishlistCount,
        count: wishlistCount,
        isLoading,
        isInWishlist,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        moveToCart,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export function useWishlist(): WishlistContextType {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}

export default WishlistContext;
