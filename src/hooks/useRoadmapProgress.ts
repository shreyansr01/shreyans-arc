import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { roadmapData } from '../data/questions';
import { FirebaseServices, isConfigured, loadFirebaseServices } from '../lib/firebase';

const LOCAL_STORAGE_KEY = 'shreyans-arc-guest';

const VALID_QUESTION_IDS = new Set(
  roadmapData.flatMap((category) => category.questions.map((question) => question.id))
);

const filterValidIds = (ids: unknown): string[] =>
  Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && VALID_QUESTION_IDS.has(id)) : [];

const readLocalProgress = (): Set<string> => {
  const local = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!local) return new Set();
  try {
    return new Set(filterValidIds(JSON.parse(local)));
  } catch {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    return new Set();
  }
};

/** Manages solved-question persistence across localStorage (guest) and Firebase (signed-in). */
export const useRoadmapProgress = (onNotify: (message: string) => void) => {
  const [user, setUser] = useState<User | null>(null);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());
  const [lastActiveCatId, setLastActiveCatId] = useState<string | null>(null);
  const servicesRef = useRef<FirebaseServices | null>(null);

  useEffect(() => {
    if (!isConfigured) {
      setSolvedIds(readLocalProgress());
      return;
    }

    let cancelled = false;
    let unsubscribeAuth: (() => void) | undefined;
    let unsubscribeSnapshot: (() => void) | undefined;

    loadFirebaseServices()
      .then((services) => {
        if (cancelled || !services) {
          if (!cancelled) setSolvedIds(readLocalProgress());
          return;
        }
        servicesRef.current = services;

        unsubscribeAuth = services.auth.onAuthStateChanged((currentUser) => {
          unsubscribeSnapshot?.();
          unsubscribeSnapshot = undefined;
          setUser(currentUser);

          if (!currentUser) {
            setSolvedIds(readLocalProgress());
            return;
          }

          const userRef = services.doc(services.db, 'users', currentUser.uid);
          unsubscribeSnapshot = services.onSnapshot(
            userRef,
            (docSnap) => {
              if (docSnap.exists()) {
                setSolvedIds(new Set(filterValidIds(docSnap.data().solved)));
                return;
              }
              services.setDoc(userRef, { solved: [] }, { merge: true }).catch((err) => {
                console.error(err);
              });
            },
            (err) => {
              console.error(err);
              onNotify('Could not sync cloud progress.');
            }
          );
        });
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setSolvedIds(readLocalProgress());
      });

    return () => {
      cancelled = true;
      unsubscribeSnapshot?.();
      unsubscribeAuth?.();
    };
  }, [onNotify]);

  const persistSolvedIds = useCallback(async (nextSet: Set<string>) => {
    const idsArray = Array.from(nextSet);
    const services = servicesRef.current;

    if (user && services) {
      try {
        await services.setDoc(services.doc(services.db, 'users', user.uid), { solved: idsArray }, { merge: true });
      } catch (err) {
        console.error(err);
        onNotify('Failed to save progress to cloud. Please try again.');
      }
      return;
    }

    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(idsArray));
  }, [user, onNotify]);

  const toggleQuestion = useCallback(async (id: string) => {
    const nextSet = new Set(solvedIds);
    if (nextSet.has(id)) nextSet.delete(id);
    else nextSet.add(id);
    setSolvedIds(nextSet);

    const cat = roadmapData.find((c) => c.questions.some((q) => q.id === id));
    if (cat) setLastActiveCatId(cat.id);

    await persistSolvedIds(nextSet);
  }, [solvedIds, persistSolvedIds]);

  const uncheckCategoryQuestions = useCallback(async (catId: string) => {
    const cat = roadmapData.find((c) => c.id === catId);
    if (!cat) return;

    const catQuestionIds = new Set(cat.questions.map((q) => q.id));
    const nextSet = new Set([...solvedIds].filter((id) => !catQuestionIds.has(id)));
    setSolvedIds(nextSet);

    await persistSolvedIds(nextSet);
  }, [solvedIds, persistSolvedIds]);

  const handleLogin = useCallback(async () => {
    if (!isConfigured) {
      onNotify('Cloud sync is not configured. Progress is saved locally in this browser.');
      return;
    }

    try {
      const services = servicesRef.current ?? (await loadFirebaseServices());
      if (!services) {
        onNotify('Cloud sync is not configured. Progress is saved locally in this browser.');
        return;
      }
      servicesRef.current = services;
      await services.signInWithPopup(services.auth, services.googleProvider);
    } catch (error) {
      console.error(error);
      onNotify('Sign in failed. Please try again.');
    }
  }, [onNotify]);

  const handleLogout = useCallback(async () => {
    const services = servicesRef.current;
    if (!services) return;
    try {
      await services.firebaseSignOut(services.auth);
    } catch (error) {
      console.error(error);
      onNotify('Sign out failed. Please try again.');
    }
  }, [onNotify]);

  return {
    user,
    solvedIds,
    lastActiveCatId,
    isConfigured,
    toggleQuestion,
    uncheckCategoryQuestions,
    handleLogin,
    handleLogout,
  };
};
