import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './lib/firebase.ts';
import { ADMIN_EMAIL, sanitizeText, VALIDATION_LIMITS } from './lib/validation.ts';
import { DEFAULT_AWARENESS_ARTICLES } from './data/awarenessDefaults.ts';
import type {
  AppView,
  AwarenessArticle,
  PlantationRecord,
  PublicContributor,
  UserProfile,
} from './types/models.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeSection } from './components/HomeSection.tsx';
import { AwarenessSection } from './components/AwarenessSection.tsx';
import { ProgressDashboard } from './components/ProgressDashboard.tsx';
import { PlantationTracker } from './components/PlantationTracker.tsx';
import { AuthPage } from './components/AuthPage.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [approvedPlantations, setApprovedPlantations] = useState<PlantationRecord[]>([]);
  const [myPlantations, setMyPlantations] = useState<PlantationRecord[]>([]);
  const [contributors, setContributors] = useState<PublicContributor[]>([]);
  const [awarenessArticles, setAwarenessArticles] = useState<AwarenessArticle[]>(
    DEFAULT_AWARENESS_ARTICLES
  );

  const isAdmin = Boolean(
    firebaseUser?.emailVerified &&
      (firebaseUser.email === ADMIN_EMAIL || userProfile?.role === 'admin')
  );

  const syncUserProfile = useCallback(
    async (
      user: User,
      extra?: { fullName?: string; mobile?: string }
    ): Promise<UserProfile | null> => {
      if (!user.emailVerified) return null;

      const userRef = doc(db, 'users', user.uid);
      const contribRef = doc(db, 'publicContributors', user.uid);

      let existingSnap;
      try {
        existingSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      if (existingSnap.exists()) {
        const profile = existingSnap.data() as UserProfile;
        setUserProfile(profile);
        return profile;
      }

      const derivedName = sanitizeText(
        extra?.fullName ||
          user.displayName ||
          user.email?.split('@')[0] ||
          'Community Member',
        VALIDATION_LIMITS.fullNameMax
      );
      const safeName = derivedName.length >= 2 ? derivedName : 'Community Member';
      const safeMobile = sanitizeText(extra?.mobile || '', VALIDATION_LIMITS.mobileMax);
      const safeEmail = sanitizeText(user.email || 'member@lifeonland.org', VALIDATION_LIMITS.emailMax);
      const initialRole = user.email === ADMIN_EMAIL ? 'admin' : 'user';

      try {
        await setDoc(userRef, {
          uid: user.uid,
          fullName: safeName,
          email: safeEmail,
          mobile: safeMobile,
          role: initialRole,
          accountStatus: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
      }

      try {
        await setDoc(contribRef, {
          uid: user.uid,
          displayName: safeName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `publicContributors/${user.uid}`);
      }

      try {
        await addDoc(collection(db, 'activityLogs'), {
          userId: user.uid,
          actorName: safeName,
          activityType: 'account_registered',
          activityDescription: `${safeName} joined Life on Land`,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'activityLogs');
      }

      const created: UserProfile = {
        uid: user.uid,
        fullName: safeName,
        email: safeEmail,
        mobile: safeMobile,
        role: initialRole,
        accountStatus: 'active',
      };
      setUserProfile(created);
      return created;
    },
    []
  );

  const loadPublicData = useCallback(async () => {
    try {
      const [plantSnap, contribSnap, awareSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'plantations'),
            where('approvalStatus', '==', 'approved'),
            limit(300)
          )
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'plantations')),
        getDocs(query(collection(db, 'publicContributors'), limit(300))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'publicContributors')
        ),
        getDocs(query(collection(db, 'awareness'), limit(50))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'awareness')
        ),
      ]);

      const approved = plantSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PlantationRecord, 'id'>) }))
        .sort((a, b) => b.plantationDate.localeCompare(a.plantationDate));
      setApprovedPlantations(approved);

      const publicUsers = contribSnap.docs.map((d) => d.data() as PublicContributor);
      setContributors(publicUsers);

      if (awareSnap.docs.length > 0) {
        const fetchedAware = awareSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AwarenessArticle, 'id'>),
        }));
        setAwarenessArticles(fetchedAware);
      } else {
        setAwarenessArticles(DEFAULT_AWARENESS_ARTICLES);
      }
    } catch (err) {
      console.error('Public data fetch failed:', err);
    }
  }, []);

  const loadMyPlantations = useCallback(async (uid: string) => {
    try {
      const q = query(
        collection(db, 'plantations'),
        where('userId', '==', uid),
        limit(200)
      );
      const snap = await getDocs(q).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'plantations')
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PlantationRecord, 'id'>) }))
        .sort((a, b) => b.plantationDate.localeCompare(a.plantationDate));
      setMyPlantations(list);
    } catch (err) {
      console.error('User plantations fetch failed:', err);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    const tasks: Promise<unknown>[] = [loadPublicData()];
    if (auth.currentUser?.uid) {
      tasks.push(loadMyPlantations(auth.currentUser.uid));
    }
    await Promise.all(tasks);
  }, [loadPublicData, loadMyPlantations]);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setUserProfile(null);
        setMyPlantations([]);
        return;
      }
      if (user.emailVerified) {
        void (async () => {
          try {
            await syncUserProfile(user);
            await Promise.all([loadMyPlantations(user.uid), loadPublicData()]);
          } catch (err) {
            console.error('Profile sync failed:', err);
          }
        })();
      } else {
        setUserProfile(null);
      }
    });
    return unsub;
  }, [syncUserProfile, loadMyPlantations, loadPublicData]);

  const handleSignOut = async () => {
    await signOut(auth);
    setUserProfile(null);
    setMyPlantations([]);
    setActiveView('home');
  };

  const handleAuthComplete = async (extra?: { fullName?: string; mobile?: string }) => {
    if (!auth.currentUser) return;
    await syncUserProfile(auth.currentUser, extra);
    await Promise.all([loadMyPlantations(auth.currentUser.uid), loadPublicData()]);
  };

  const handleProfileUpdated = async (nextName: string, nextMobile: string) => {
    if (!userProfile) return;
    await updateDoc(doc(db, 'users', userProfile.uid), {
      fullName: nextName,
      mobile: nextMobile,
      role: userProfile.role,
      accountStatus: userProfile.accountStatus,
      updatedAt: serverTimestamp(),
    }).catch((err) =>
      handleFirestoreError(err, OperationType.UPDATE, `users/${userProfile.uid}`)
    );

    await updateDoc(doc(db, 'publicContributors', userProfile.uid), {
      displayName: nextName,
      updatedAt: serverTimestamp(),
    }).catch((err) =>
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `publicContributors/${userProfile.uid}`
      )
    );

    setUserProfile((prev) =>
      prev ? { ...prev, fullName: nextName, mobile: nextMobile } : prev
    );
    await loadPublicData();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F9F4] flex items-center justify-center px-6">
        <div className="text-center space-y-2">
          <p className="font-display text-2xl font-semibold text-[#14532D]">
            Life on Land
          </p>
          <p className="text-sm text-[#46604E]">Loading environmental platform...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F5F9F4] text-[#102618]">
        <Navbar
          activeView={activeView}
          onNavigate={setActiveView}
          userProfile={userProfile}
          isAdmin={isAdmin}
          onSignOut={handleSignOut}
        />

        <main className="flex-1">
          {activeView === 'home' ? (
            <HomeSection
              onNavigate={setActiveView}
              totalUsers={contributors.length}
              approvedPlantations={approvedPlantations}
              awarenessArticles={awarenessArticles}
              isSignedIn={Boolean(userProfile)}
            />
          ) : null}

          {activeView === 'awareness' ? (
            <AwarenessSection articles={awarenessArticles} />
          ) : null}

          {activeView === 'progress' ? (
            <ProgressDashboard
              totalUsers={contributors.length}
              approvedPlantations={approvedPlantations}
              contributors={contributors}
              onNavigate={setActiveView}
              isSignedIn={Boolean(userProfile)}
            />
          ) : null}

          {activeView === 'plantations' ? (
            <PlantationTracker
              userProfile={userProfile}
              myPlantations={myPlantations}
              isAdmin={isAdmin}
              onRefresh={refreshAll}
              onNavigate={setActiveView}
              onProfileUpdated={handleProfileUpdated}
            />
          ) : null}

          {activeView === 'auth' ? (
            <AuthPage
              currentUser={firebaseUser}
              onAuthComplete={handleAuthComplete}
              onSuccessNavigate={() => setActiveView('plantations')}
            />
          ) : null}

          {activeView === 'admin' && userProfile ? (
            <AdminDashboard
              userProfile={userProfile}
              isAdmin={isAdmin}
              onGlobalRefresh={refreshAll}
            />
          ) : null}
        </main>

        <Footer onNavigate={setActiveView} isAdmin={isAdmin} />
      </div>
    </ErrorBoundary>
  );
}
