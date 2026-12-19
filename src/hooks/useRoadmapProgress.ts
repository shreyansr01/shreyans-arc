import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { roadmapData } from '../data/questions';
import { FirebaseServices, isConfigured, loadFirebaseServices } from '../lib/firebase';

const GUEST_STORAGE_KEY = 'shreyans-arc-guest';
const USER_CACHE_PREFIX = 'shreyans-arc-user-';
const LAST_CAT_STORAGE_KEY = 'shreyans-arc-last-cat';

const VALID_QUESTION_IDS = new Set(
  roadmapData.flatMap((category) => category.questions.map((question) => question.id))
);

const VALID_CATEGORY_IDS = new Set(roadmapData.map((category) => category.id));

export interface ToastNotice {
  message: string;
  variant?: 'info' | 'error';
  action?: {
    label: string;
    onClick: () => void;
  };
}

const filterValidIds = (ids: unknown): string[] =>
  Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && VALID_QUESTION_IDS.has(id)) : [];

const safeStorageGet = (key: string): string | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};

const safeStorageSet = (key: string, value: string): boolean => {
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

const safeStorageRemove = (key: string): void => {
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors in restricted browsers/iframes
  }
};

const readProgressFromKey = (key: string): Set<string> => {
  const local = safeStorageGet(key);
  if (!local) return new Set();
  try {
    return new Set(filterValidIds(JSON.parse(local)));
  } catch {
    safeStorageRemove(key);
    return new Set();
  }
};

const getUserCacheKey = (uid: string) => `${USER_CACHE_PREFIX}${uid}`;
const readGuestProgress = () => readProgressFromKey(GUEST_STORAGE_KEY);
const readUserCache = (uid: string) => readProgressFromKey(getUserCacheKey(uid));

const readLastActiveCatId = (): string | null => {
  const stored = safeStorageGet(LAST_CAT_STORAGE_KEY);
  return stored && VALID_CATEGORY_IDS.has(stored) ? stored : null;
};

const getAuthErrorCode = (error: unknown): string | null => {
  if (!error || typeof error !== 'object') return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
};

/** Manages solved-question persistence across localStorage (guest) and Firebase (signed-in). */
export const useRoadmapProgress = (onNotify: (notice: ToastNotice) => void) => {
  const [user, setUser] = useState<User | null>(null);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => (isConfigured ? new Set() : readGuestProgress()));
  const [lastActiveCatId, setLastActiveCatId] = useState<string | null>(() => readLastActiveCatId());
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(isConfigured);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const servicesRef = useRef<FirebaseServices | null>(null);
  const storageWarnedRef = useRef<boolean>(false);
  const solvedIdsRef = useRef<Set<string>>(solvedIds);

  const applySolvedIds = useCallback((nextSet: Set<string>) => {
    solvedIdsRef.current = nextSet;
    setSolvedIds(nextSet);
  }, []);

  useEffect(() => {
    solvedIdsRef.current = solvedIds;
  }, [solvedIds]);

  useEffect(() => {
    if (!isConfigured) {
      applySolvedIds(readGuestProgress());
      setIsInitialLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribeAuth: (() => void) | undefined;
    let unsubscribeSnapshot: (() => void) | undefined;

    loadFirebaseServices()
      .then((services) => {
        if (cancelled || !services) {
          if (!cancelled) {
            applySolvedIds(readGuestProgress());
            setIsInitialLoading(false);
          }
          return;
        }
        servicesRef.current = services;

        unsubscribeAuth = services.auth.onAuthStateChanged((currentUser) => {
          unsubscribeSnapshot?.();
          unsubscribeSnapshot = undefined;
          setUser(currentUser);
          setSyncError(null);

          if (!currentUser) {
            applySolvedIds(readGuestProgress());
            setIsInitialLoading(false);
            return;
          }

          setIsInitialLoading(true);
          const userCacheKey = getUserCacheKey(currentUser.uid);
          const userRef = services.doc(services.db, 'users', currentUser.uid);

          unsubscribeSnapshot = services.onSnapshot(
            userRef,
            (docSnap) => {
              setSyncError(null);
              if (docSnap.exists()) {
                const cloudIds = filterValidIds(docSnap.data().solved);
                safeStorageSet(userCacheKey, JSON.stringify(cloudIds));
                applySolvedIds(new Set(cloudIds));
                setIsInitialLoading(false);
                return;
              }

              // First cloud sign-in: preserve guest progress already checked off locally
              const localIds = Array.from(readGuestProgress());
              safeStorageSet(userCacheKey, JSON.stringify(localIds));
              applySolvedIds(new Set(localIds));
              setIsInitialLoading(false);

              services.setDoc(userRef, { solved: localIds }, { merge: true })
                .then(() => {
                  if (localIds.length > 0) {
                    safeStorageRemove(GUEST_STORAGE_KEY);
                    onNotify({ message: `Synced ${localIds.length} solved problem${localIds.length === 1 ? '' : 's'} to your account.` });
                  }
                })
                .catch((err) => {
                  console.error(err);
                  const msg = "Couldn't sync local progress to cloud.";
                  setSyncError(msg);
                  onNotify({ message: msg, variant: 'error' });
                });
            },
            (err) => {
              console.error(err);
              const msg = 'Cloud sync unavailable. Showing cached progress.';
              setSyncError(msg);
              const cached = readUserCache(currentUser.uid);
              applySolvedIds(solvedIdsRef.current.size > 0 ? solvedIdsRef.current : cached);
              setIsInitialLoading(false);
              onNotify({ message: msg, variant: 'error' });
            }
          );
        });
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) {
          setSyncError('Cloud sync unavailable. Saved locally.');
          applySolvedIds(readGuestProgress());
          setIsInitialLoading(false);
          onNotify({ message: 'Cloud sync unavailable. Using local progress.', variant: 'error' });
        }
      });

    return () => {
      cancelled = true;
      unsubscribeSnapshot?.();
      unsubscribeAuth?.();
    };
  }, [onNotify, applySolvedIds]);

  const persistSolvedIds = useCallback(async (nextSet: Set<string>) => {
    const idsArray = Array.from(nextSet);
    const services = servicesRef.current;

    if (user && services) {
      // Keep offline cache isolated per user so shared devices never leak progress
      safeStorageSet(getUserCacheKey(user.uid), JSON.stringify(idsArray));
      try {
        await services.setDoc(services.doc(services.db, 'users', user.uid), { solved: idsArray }, { merge: true });
        setSyncError(null);
      } catch (err) {
        console.error(err);
        const msg = "Couldn't save to cloud. Kept locally.";
        setSyncError(msg);
        onNotify({ message: msg, variant: 'error' });
      }
      return;
    }

    const saved = safeStorageSet(GUEST_STORAGE_KEY, JSON.stringify(idsArray));
    if (!saved && !storageWarnedRef.current) {
      storageWarnedRef.current = true;
      onNotify({
        message: 'Storage is blocked. Changes last for this tab only.',
        variant: 'error',
      });
    }
  }, [user, onNotify]);

  const updateLastActiveCategory = useCallback((catId: string | null) => {
    setLastActiveCatId(catId);
    if (catId) safeStorageSet(LAST_CAT_STORAGE_KEY, catId);
    else safeStorageRemove(LAST_CAT_STORAGE_KEY);
  }, []);

  const toggleQuestion = useCallback(async (id: string) => {
    // Update ref synchronously so rapid double-clicks never drop an update
    const nextSet = new Set(solvedIdsRef.current);
    const wasSolved = nextSet.has(id);
    if (wasSolved) nextSet.delete(id);
    else nextSet.add(id);
    applySolvedIds(nextSet);

    const cat = roadmapData.find((c) => c.questions.some((q) => q.id === id));
    if (cat) {
      const solvedInCat = cat.questions.filter((q) => nextSet.has(q.id)).length;
      if (!wasSolved) {
        updateLastActiveCategory(cat.id);
      } else if (solvedInCat === 0 && lastActiveCatId === cat.id) {
        updateLastActiveCategory(null);
      }
    }

    await persistSolvedIds(nextSet);
  }, [applySolvedIds, persistSolvedIds, updateLastActiveCategory, lastActiveCatId]);

  const restoreSolvedIds = useCallback(async (snapshot: Set<string>) => {
    const restored = new Set(snapshot);
    applySolvedIds(restored);
    await persistSolvedIds(restored);
  }, [applySolvedIds, persistSolvedIds]);

  const uncheckCategoryQuestions = useCallback(async (catId: string) => {
    const cat = roadmapData.find((c) => c.id === catId);
    if (!cat) return;

    const previous = new Set(solvedIdsRef.current);
    const catQuestionIds = new Set(cat.questions.map((q) => q.id));
    const clearedCount = cat.questions.filter((q) => previous.has(q.id)).length;
    if (clearedCount === 0) return;

    const nextSet = new Set([...previous].filter((id) => !catQuestionIds.has(id)));
    applySolvedIds(nextSet);
    if (lastActiveCatId === cat.id) {
      updateLastActiveCategory(null);
    }
    await persistSolvedIds(nextSet);

    onNotify({
      message: `Cleared ${clearedCount} in ${cat.title}`,
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreSolvedIds(previous);
        },
      },
    });
  }, [applySolvedIds, persistSolvedIds, onNotify, restoreSolvedIds, lastActiveCatId, updateLastActiveCategory]);

  const resetAllProgress = useCallback(async () => {
    const previous = new Set(solvedIdsRef.current);
    if (previous.size === 0) return;

    const nextSet = new Set<string>();
    applySolvedIds(nextSet);
    updateLastActiveCategory(null);
    await persistSolvedIds(nextSet);

    onNotify({
      message: `Cleared all ${previous.size} problems`,
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreSolvedIds(previous);
        },
      },
    });
  }, [applySolvedIds, persistSolvedIds, updateLastActiveCategory, onNotify, restoreSolvedIds]);

  const handleLogin = useCallback(async () => {
    if (isAuthLoading) return;
    if (!isConfigured) {
      onNotify({ message: 'Cloud sync is not configured. Progress is saved locally.' });
      return;
    }

    setIsAuthLoading(true);
    try {
      let services = servicesRef.current;
      if (!services) {
        services = await loadFirebaseServices();
        if (!services) {
          onNotify({ message: 'Cloud sync is not configured. Progress is saved locally.' });
          return;
        }
        servicesRef.current = services;
      }
      await services.signInWithPopup(services.auth, services.googleProvider);
    } catch (error) {
      const code = getAuthErrorCode(error);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        onNotify({
          message: 'Sign-in popup blocked. Allow popups or check your ad blocker, then retry.',
          variant: 'error',
        });
        return;
      }
      console.error(error);
      onNotify({ message: "Couldn't sign in. Try again.", variant: 'error' });
    } finally {
      setIsAuthLoading(false);
    }
  }, [isAuthLoading, onNotify]);

  const handleLogout = useCallback(async () => {
    if (isAuthLoading) return;
    const services = servicesRef.current;
    if (!services) return;

    setIsAuthLoading(true);
    try {
      updateLastActiveCategory(null);
      await services.firebaseSignOut(services.auth);
    } catch (error) {
      console.error(error);
      onNotify({ message: "Couldn't sign out. Try again.", variant: 'error' });
    } finally {
      setIsAuthLoading(false);
    }
  }, [isAuthLoading, onNotify, updateLastActiveCategory]);

  return {
    user,
    solvedIds,
    lastActiveCatId,
    isConfigured,
    isInitialLoading,
    isAuthLoading,
    syncError,
    toggleQuestion,
    uncheckCategoryQuestions,
    resetAllProgress,
    handleLogin,
    handleLogout,
  };
};
