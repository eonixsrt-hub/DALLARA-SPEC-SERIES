import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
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
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArticleComposerModal,
  ArticleReaderModal,
} from './components/ArticleModals';
import { BugReportPage } from './components/BugReportPage';
import { CalendarPage } from './components/CalendarPage';
import { D2Page } from './components/D2Page';
import { EditorEntry, EditorsModal } from './components/EditorsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FantasyPage } from './components/FantasyPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { MembershipPage } from './components/MembershipPage';
import { NewsPage } from './components/NewsPage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RaceDetailModal } from './components/RaceDetailModal';
import { RegulationsPage } from './components/RegulationsPage';
import { SettingsPage } from './components/SettingsPage';
import { SponsorsPage } from './components/SponsorsPage';
import { StorePage } from './components/StorePage';
import { TeamsPage, TeamsViewTab } from './components/TeamsPage';
import { TopBar } from './components/TopBar';
import { DEFAULT_NEWS, DEFAULT_RESULTS } from './data/leagueData';
import { useFollowedDrivers } from './hooks/useFollowedDrivers';
import { useUserSettings } from './hooks/useUserSettings';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { computeStandings } from './lib/scoring';
import {
  ADMIN_EMAIL,
  APP_VERSION,
  BugCategory,
  BugReport,
  BugSeverity,
  BugStatus,
  FantasyTeam,
  ImageKey,
  NewsArticle,
  NewsCategory,
  PageRoute,
  RaceResult,
  RaceRound,
  TierMode,
} from './types/league';

function AppInner() {
  const [activePage, setActivePage] = useState<PageRoute>('home');
  const [tier, setTier] = useState<TierMode>('d1');
  const [user, setUser] = useState<User | null>(null);
  const [isDelegatedAdmin, setIsDelegatedAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [cloudNews, setCloudNews] = useState<NewsArticle[]>([]);
  const [raceResults, setRaceResults] = useState<RaceResult[]>([]);
  const [leaderboard, setLeaderboard] = useState<FantasyTeam[]>([]);
  const [mySquad, setMySquad] = useState<FantasyTeam | null>(null);

  const [d2RaceResults, setD2RaceResults] = useState<RaceResult[]>([]);
  const [d2Leaderboard, setD2Leaderboard] = useState<FantasyTeam[]>([]);
  const [d2MySquad, setD2MySquad] = useState<FantasyTeam | null>(null);
  const [bugReports, setBugReports] = useState<BugReport[]>([]);
  const [bugReportsLoading, setBugReportsLoading] = useState(false);

  const { followedIds, isFollowing, toggleFollow } = useFollowedDrivers();
  const {
    settings,
    updateSettings,
    updateNotificationPref,
    resetSettings,
  } = useUserSettings();

  const [selectedRound, setSelectedRound] = useState<RaceRound | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(
    null
  );
  const [composerOpen, setComposerOpen] = useState(false);
  const [editorsOpen, setEditorsOpen] = useState(false);
  const [editors, setEditors] = useState<EditorEntry[]>([]);
  const [editorsLoading, setEditorsLoading] = useState(false);
  const [pendingTeamFilter, setPendingTeamFilter] = useState<string | null>(
    null
  );

  const isOwnerAccount = useMemo(() => {
    if (!user?.emailVerified) return false;
    return user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  }, [user]);

  const isAdmin = useMemo(() => {
    return isOwnerAccount || isDelegatedAdmin;
  }, [isOwnerAccount, isDelegatedAdmin]);

  // Check Firestore /admins/{uid} so delegated editors see admin UI controls
  useEffect(() => {
    if (!authReady || !user?.emailVerified) {
      setIsDelegatedAdmin(false);
      return;
    }
    if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      setIsDelegatedAdmin(true);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'admins', user.uid));
        if (!cancelled) {
          setIsDelegatedAdmin(snap.exists());
        }
      } catch {
        if (!cancelled) {
          setIsDelegatedAdmin(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Lazy-load Bug Reports only when the visitor opens the Bug Report Centre
  const loadBugReports = useCallback(async () => {
    if (!authReady || !user?.emailVerified) {
      setBugReports([]);
      return;
    }
    setBugReportsLoading(true);
    try {
      const q = isAdmin
        ? query(collection(db, 'bugReports'), limit(50))
        : query(
            collection(db, 'bugReports'),
            where('reporterId', '==', user.uid),
            limit(50)
          );
      const snap = await getDocs(q);
      const items: BugReport[] = [];
      snap.forEach((docSnap) => {
        items.push(docSnap.data() as BugReport);
      });
      setBugReports(items);
    } catch (error) {
      console.warn('Could not load bugReports:', error);
      setBugReports([]);
    } finally {
      setBugReportsLoading(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    if (activePage !== 'bugs') return;
    loadBugReports().catch(() => {
      // Handled gracefully inside loadBugReports
    });
  }, [activePage, loadBugReports]);

  // Startup connectivity check + auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public published news, race results, and leaderboards (non-aborting per collection)
  const loadPublicData = useCallback(async () => {
    const loadNews = async () => {
      try {
        const newsQuery = query(
          collection(db, 'newsArticles'),
          where('status', '==', 'published'),
          limit(30)
        );
        const snap = await getDocs(newsQuery);
        const items: NewsArticle[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as NewsArticle);
        });
        setCloudNews(items);
      } catch (error) {
        console.warn('Could not load newsArticles:', error);
      }
    };

    const loadResults = async () => {
      try {
        const resQuery = query(
          collection(db, 'raceResults'),
          where('published', '==', true),
          limit(20)
        );
        const snap = await getDocs(resQuery);
        const items: RaceResult[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as RaceResult);
        });
        setRaceResults(items);
      } catch (error) {
        console.warn('Could not load raceResults:', error);
      }
    };

    const loadLeaderboard = async () => {
      try {
        const fantQuery = query(
          collection(db, 'fantasyTeams'),
          where('publicLeaderboard', '==', true),
          limit(50)
        );
        const snap = await getDocs(fantQuery);
        const items: FantasyTeam[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as FantasyTeam);
        });
        setLeaderboard(items);
      } catch (error) {
        console.warn('Could not load fantasyTeams:', error);
      }
    };

    const loadD2Results = async () => {
      try {
        const resQuery = query(
          collection(db, 'd2RaceResults'),
          where('published', '==', true),
          limit(20)
        );
        const snap = await getDocs(resQuery);
        const items: RaceResult[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as RaceResult);
        });
        setD2RaceResults(items);
      } catch (error) {
        console.warn('Could not load d2RaceResults:', error);
      }
    };

    const loadD2Leaderboard = async () => {
      try {
        const fantQuery = query(
          collection(db, 'd2FantasyTeams'),
          where('publicLeaderboard', '==', true),
          limit(50)
        );
        const snap = await getDocs(fantQuery);
        const items: FantasyTeam[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as FantasyTeam);
        });
        setD2Leaderboard(items);
      } catch (error) {
        console.warn('Could not load d2FantasyTeams:', error);
      }
    };

    await Promise.allSettled([
      loadNews(),
      loadResults(),
      loadLeaderboard(),
      loadD2Results(),
      loadD2Leaderboard(),
    ]);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    loadPublicData().catch(() => {
      // Errors already logged cleanly inside loadPublicData; keep UI resilient
    });
  }, [authReady, loadPublicData]);

  // Load signed-in user's own DSS1 and DSS2 Fantasy squads (even if private)
  useEffect(() => {
    if (!authReady || !user) {
      setMySquad(null);
      setD2MySquad(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const [d1Res, d2Res] = await Promise.allSettled([
        getDoc(doc(db, 'fantasyTeams', user.uid)),
        getDoc(doc(db, 'd2FantasyTeams', user.uid)),
      ]);
      if (cancelled) return;

      if (d1Res.status === 'fulfilled') {
        setMySquad(d1Res.value.exists() ? (d1Res.value.data() as FantasyTeam) : null);
      } else {
        console.warn(`Could not load fantasyTeams/${user.uid}:`, d1Res.reason);
      }

      if (d2Res.status === 'fulfilled') {
        setD2MySquad(d2Res.value.exists() ? (d2Res.value.data() as FantasyTeam) : null);
      } else {
        console.warn(`Could not load d2FantasyTeams/${user.uid}:`, d2Res.reason);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Combine cloud articles (newest first) with official default Season 1 bulletins
  const allNews = useMemo(() => {
    const cloudIds = new Set(cloudNews.map((a) => a.id));
    const defaults = DEFAULT_NEWS.filter((a) => !cloudIds.has(a.id));
    return [...cloudNews, ...defaults];
  }, [cloudNews]);

  const mergedResults = useMemo(() => {
    const cloudMap = new Map(raceResults.map((r) => [r.roundId, r]));
    const defaults = DEFAULT_RESULTS.filter((r) => !cloudMap.has(r.roundId));
    const combined = [...defaults, ...raceResults].map((r) => {
      const def = DEFAULT_RESULTS.find((d) => d.roundId === r.roundId);
      return {
        ...r,
        fastestLapDriverId: r.fastestLapDriverId ?? def?.fastestLapDriverId ?? '',
        qualifyingOrder: r.qualifyingOrder ?? def?.qualifyingOrder ?? [],
        sprintQualifyingOrder:
          r.sprintQualifyingOrder ?? def?.sprintQualifyingOrder ?? [],
      };
    });
    return combined;
  }, [raceResults]);

  const loadEditors = useCallback(async () => {
    if (!isOwnerAccount) return;
    setEditorsLoading(true);
    try {
      const snap = await getDocs(collection(db, 'admins'));
      const list: EditorEntry[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as { label?: string };
        list.push({
          uid: docSnap.id,
          label: data.label || 'Delegated Editor',
        });
      });
      list.sort((a, b) => a.label.localeCompare(b.label));
      setEditors(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admins');
    } finally {
      setEditorsLoading(false);
    }
  }, [isOwnerAccount]);

  const handleOpenEditors = useCallback(() => {
    setEditorsOpen(true);
    loadEditors();
  }, [loadEditors]);

  const handleAddEditor = useCallback(
    async (uid: string, label: string) => {
      await setDoc(doc(db, 'admins', uid), {
        label,
        addedAt: serverTimestamp(),
      });
      await loadEditors();
    },
    [loadEditors]
  );

  const handleRemoveEditor = useCallback(
    async (uid: string) => {
      await deleteDoc(doc(db, 'admins', uid));
      await loadEditors();
    },
    [loadEditors]
  );

  const resultsByRound = useMemo(() => {
    const map: Record<string, RaceResult> = {};
    for (const r of mergedResults) {
      map[r.roundId] = r;
    }
    return map;
  }, [mergedResults]);

  const completedRoundIds = useMemo(() => {
    return new Set(
      mergedResults
        .filter((r) => r.published && r.raceOrder.length > 0)
        .map((r) => r.roundId)
    );
  }, [mergedResults]);

  const standings = useMemo(
    () => computeStandings(mergedResults),
    [mergedResults]
  );

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return;
      }
      console.error('Sign in failed:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const handleSaveSquad = async (data: {
    managerName: string;
    teamName: string;
    driverIds: string[];
    constructorId: string;
    captainDriverId: string;
    publicLeaderboard: boolean;
  }) => {
    if (!user) return;
    const path = `fantasyTeams/${user.uid}`;
    const ref = doc(db, 'fantasyTeams', user.uid);
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          managerName: data.managerName,
          teamName: data.teamName,
          driverIds: data.driverIds,
          constructorId: data.constructorId,
          captainDriverId: data.captainDriverId,
          publicLeaderboard: data.publicLeaderboard,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: user.uid,
          managerName: data.managerName,
          teamName: data.teamName,
          driverIds: data.driverIds,
          constructorId: data.constructorId,
          captainDriverId: data.captainDriverId,
          publicLeaderboard: data.publicLeaderboard,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextLocal: FantasyTeam = {
        ownerId: user.uid,
        ...data,
      };
      setMySquad(nextLocal);
      setLeaderboard((prev) => {
        const others = prev.filter((item) => item.ownerId !== user.uid);
        return data.publicLeaderboard ? [nextLocal, ...others] : others;
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeleteSquad = async () => {
    if (!user) return;
    const path = `fantasyTeams/${user.uid}`;
    try {
      await deleteDoc(doc(db, 'fantasyTeams', user.uid));
      setMySquad(null);
      setLeaderboard((prev) => prev.filter((item) => item.ownerId !== user.uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSubmitBugReport = async (data: {
    title: string;
    description: string;
    category: BugCategory;
    severity: BugSeverity;
    pageArea: string;
    reporterName: string;
  }) => {
    if (!user?.emailVerified) {
      throw new Error('Verified sign-in required to submit a bug report.');
    }
    const id = `bug_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const path = `bugReports/${id}`;
    const docPayload = {
      id,
      title: data.title,
      description: data.description,
      category: data.category,
      severity: data.severity,
      pageArea: data.pageArea,
      appVersion: APP_VERSION,
      reporterName: data.reporterName,
      reporterId: user.uid,
      status: 'open' as BugStatus,
    };
    try {
      await setDoc(doc(db, 'bugReports', id), {
        ...docPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setBugReports((prev) => [
        { ...docPayload, createdAt: Date.now(), updatedAt: Date.now() },
        ...prev,
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleUpdateBugStatus = async (reportId: string, status: BugStatus) => {
    if (!user || !isAdmin) return;
    const path = `bugReports/${reportId}`;
    try {
      await updateDoc(doc(db, 'bugReports', reportId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setBugReports((prev) =>
        prev.map((item) =>
          item.id === reportId
            ? { ...item, status, updatedAt: Date.now() }
            : item
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteBugReport = async (reportId: string) => {
    if (!user || !isAdmin) return;
    const path = `bugReports/${reportId}`;
    try {
      await deleteDoc(doc(db, 'bugReports', reportId));
      setBugReports((prev) => prev.filter((item) => item.id !== reportId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSaveD2Squad = async (data: {
    managerName: string;
    teamName: string;
    driverIds: string[];
    constructorId: string;
    captainDriverId: string;
    publicLeaderboard: boolean;
  }) => {
    if (!user) return;
    const path = `d2FantasyTeams/${user.uid}`;
    const ref = doc(db, 'd2FantasyTeams', user.uid);
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          managerName: data.managerName,
          teamName: data.teamName,
          driverIds: data.driverIds,
          constructorId: data.constructorId,
          captainDriverId: data.captainDriverId,
          publicLeaderboard: data.publicLeaderboard,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: user.uid,
          managerName: data.managerName,
          teamName: data.teamName,
          driverIds: data.driverIds,
          constructorId: data.constructorId,
          captainDriverId: data.captainDriverId,
          publicLeaderboard: data.publicLeaderboard,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextLocal: FantasyTeam = {
        ownerId: user.uid,
        ...data,
      };
      setD2MySquad(nextLocal);
      setD2Leaderboard((prev) => {
        const others = prev.filter((item) => item.ownerId !== user.uid);
        return data.publicLeaderboard ? [nextLocal, ...others] : others;
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeleteD2Squad = async () => {
    if (!user) return;
    const path = `d2FantasyTeams/${user.uid}`;
    try {
      await deleteDoc(doc(db, 'd2FantasyTeams', user.uid));
      setD2MySquad(null);
      setD2Leaderboard((prev) => prev.filter((item) => item.ownerId !== user.uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSaveRaceResult = async (payload: {
    roundId: string;
    roundNumber: number;
    published: boolean;
    poleDriverId: string;
    fastestLapDriverId: string;
    fastestLapTime: string;
    raceOrder: string[];
    sprintOrder: string[];
  }) => {
    if (!user || !isAdmin) return;
    const path = `raceResults/${payload.roundId}`;
    const ref = doc(db, 'raceResults', payload.roundId);
    let docExists = false;

    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          published: payload.published,
          poleDriverId: payload.poleDriverId,
          fastestLapDriverId: payload.fastestLapDriverId,
          fastestLapTime: payload.fastestLapTime,
          raceOrder: payload.raceOrder,
          sprintOrder: payload.sprintOrder,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          roundId: payload.roundId,
          roundNumber: payload.roundNumber,
          published: payload.published,
          poleDriverId: payload.poleDriverId,
          fastestLapDriverId: payload.fastestLapDriverId,
          fastestLapTime: payload.fastestLapTime,
          raceOrder: payload.raceOrder,
          sprintOrder: payload.sprintOrder,
          updatedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextResult: RaceResult = {
        ...payload,
        updatedBy: user.uid,
      };
      setRaceResults((prev) => {
        const others = prev.filter((r) => r.roundId !== payload.roundId);
        return [...others, nextResult];
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleSaveD2RaceResult = async (payload: {
    roundId: string;
    roundNumber: number;
    published: boolean;
    poleDriverId: string;
    fastestLapDriverId: string;
    fastestLapTime: string;
    raceOrder: string[];
    sprintOrder: string[];
  }) => {
    if (!user || !isAdmin) return;
    const path = `d2RaceResults/${payload.roundId}`;
    const ref = doc(db, 'd2RaceResults', payload.roundId);
    let docExists = false;

    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          published: payload.published,
          poleDriverId: payload.poleDriverId,
          fastestLapDriverId: payload.fastestLapDriverId,
          fastestLapTime: payload.fastestLapTime,
          raceOrder: payload.raceOrder,
          sprintOrder: payload.sprintOrder,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          roundId: payload.roundId,
          roundNumber: payload.roundNumber,
          published: payload.published,
          poleDriverId: payload.poleDriverId,
          fastestLapDriverId: payload.fastestLapDriverId,
          fastestLapTime: payload.fastestLapTime,
          raceOrder: payload.raceOrder,
          sprintOrder: payload.sprintOrder,
          updatedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextResult: RaceResult = {
        ...payload,
        updatedBy: user.uid,
      };
      setD2RaceResults((prev) => {
        const others = prev.filter((r) => r.roundId !== payload.roundId);
        return [...others, nextResult];
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handlePublishArticle = async (data: {
    id: string;
    title: string;
    excerpt: string;
    body: string;
    category: NewsCategory;
    authorName: string;
    imageKey: ImageKey;
    imageUrl?: string;
    status: 'published' | 'draft';
    featured: boolean;
    readMinutes: number;
    publishedDateLabel: string;
  }) => {
    if (!user || !isAdmin) return;
    const path = `newsArticles/${data.id}`;
    const cleanPayload = {
      id: data.id,
      title: data.title,
      excerpt: data.excerpt,
      body: data.body,
      category: data.category,
      authorName: data.authorName,
      imageKey: data.imageKey,
      ...(data.imageUrl ? { imageUrl: data.imageUrl } : {}),
      status: data.status,
      featured: data.featured,
      readMinutes: data.readMinutes,
      publishedDateLabel: data.publishedDateLabel,
    };
    try {
      await setDoc(doc(db, 'newsArticles', data.id), {
        ...cleanPayload,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCloudNews((prev) => [{ ...cleanPayload, authorId: user.uid }, ...prev]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleDeleteArticle = async (articleId: string) => {
    if (!user || !isAdmin) return;
    const path = `newsArticles/${articleId}`;
    try {
      await deleteDoc(doc(db, 'newsArticles', articleId));
      setCloudNews((prev) => prev.filter((a) => a.id !== articleId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSelectTeam = (teamId: string) => {
    setPendingTeamFilter(teamId);
    setActivePage('drivers');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const teamsRouteTab: TeamsViewTab =
    activePage === 'standings'
      ? 'standings'
      : activePage === 'drivers'
      ? 'drivers'
      : 'constructors';

  const handleChangeTeamsTab = (tab: TeamsViewTab) => {
    if (tab === 'standings') setActivePage('standings');
    else if (tab === 'drivers') setActivePage('drivers');
    else setActivePage('teams');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0E] text-[#F5F7FA]">
      <OfflineIndicator />
      <TopBar
        activePage={activePage}
        onNavigate={setActivePage}
        tier={tier}
        onChangeTier={(nextTier) => {
          setTier(nextTier);
          if (
            nextTier === 'd2' &&
            activePage !== 'rules' &&
            activePage !== 'store' &&
            activePage !== 'sponsors' &&
            activePage !== 'membership' &&
            activePage !== 'settings' &&
            activePage !== 'bugs'
          ) {
            setActivePage('home');
          }
        }}
        user={user}
        isAdmin={isAdmin}
        isOwner={isOwnerAccount}
        iconBg={settings.iconBg}
        username={settings.username}
        avatarUrl={settings.avatarUrl}
        language={settings.language}
        onOpenEditors={handleOpenEditors}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {tier === 'd2' &&
        activePage !== 'rules' &&
        activePage !== 'store' &&
        activePage !== 'sponsors' &&
        activePage !== 'membership' &&
        activePage !== 'settings' &&
        activePage !== 'bugs' ? (
          <D2Page
            user={user}
            isAdmin={isAdmin}
            d2Results={d2RaceResults}
            d2MySquad={d2MySquad}
            d2Leaderboard={d2Leaderboard}
            onSignIn={handleSignIn}
            onSaveD2Result={handleSaveD2RaceResult}
            onSaveD2Squad={handleSaveD2Squad}
            onDeleteD2Squad={handleDeleteD2Squad}
            isFollowing={isFollowing}
            onToggleFollow={toggleFollow}
            onSwitchToD1={() => {
              setTier('d1');
              setActivePage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={(page) => {
              if (
                page !== 'rules' &&
                page !== 'store' &&
                page !== 'sponsors' &&
                page !== 'membership' &&
                page !== 'settings' &&
                page !== 'bugs'
              ) {
                setTier('d1');
              }
              setActivePage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
            {activePage === 'home' && (
              <HomePage
                news={allNews}
                driverStandings={standings.driverStandings}
                constructorStandings={standings.constructorStandings}
                completedRoundIds={completedRoundIds}
                followedDriverIds={followedIds}
                language={settings.language}
                onToggleFollow={toggleFollow}
                onNavigate={setActivePage}
                onOpenRound={setSelectedRound}
                onOpenArticle={setSelectedArticle}
                onSelectTeam={handleSelectTeam}
              />
            )}

            {activePage === 'calendar' && (
              <CalendarPage
                resultsByRound={resultsByRound}
                onOpenRound={setSelectedRound}
              />
            )}

            {activePage === 'news' && (
              <NewsPage
                articles={allNews}
                isAdmin={isAdmin}
                onOpenArticle={setSelectedArticle}
                onCreateArticle={() => setComposerOpen(true)}
              />
            )}

            {(activePage === 'teams' ||
              activePage === 'drivers' ||
              activePage === 'standings') && (
              <TeamsPage
                driverStandings={standings.driverStandings}
                constructorStandings={standings.constructorStandings}
                activeTab={teamsRouteTab}
                onChangeTab={handleChangeTeamsTab}
                initialTeamFilter={pendingTeamFilter}
                onClearInitialTeam={() => setPendingTeamFilter(null)}
                isFollowing={isFollowing}
                onToggleFollow={toggleFollow}
              />
            )}

            {activePage === 'store' && <StorePage />}

            {activePage === 'sponsors' && <SponsorsPage />}

            {activePage === 'membership' && <MembershipPage />}

            {activePage === 'rules' && <RegulationsPage />}

            {activePage === 'settings' && (
              <SettingsPage
                settings={settings}
                user={user}
                onUpdateSettings={updateSettings}
                onUpdateNotificationPref={updateNotificationPref}
                onResetSettings={resetSettings}
                onSignIn={handleSignIn}
                onOpenBugCentre={() => {
                  setActivePage('bugs');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'bugs' && (
              <BugReportPage
                user={user}
                isAdmin={isAdmin}
                defaultReporterName={
                  settings.username.trim() ||
                  user?.displayName?.slice(0, 40) ||
                  ''
                }
                reports={bugReports}
                loading={bugReportsLoading}
                onSignIn={handleSignIn}
                onSubmitReport={handleSubmitBugReport}
                onUpdateStatus={handleUpdateBugStatus}
                onDeleteReport={handleDeleteBugReport}
              />
            )}

            {activePage === 'fantasy' && (
              <FantasyPage
                user={user}
                mySquad={mySquad}
                leaderboard={leaderboard}
                driverFantasyPointsMap={standings.driverFantasyPointsMap}
                constructorFantasyPointsMap={standings.constructorFantasyPointsMap}
                onSignIn={handleSignIn}
                onSaveSquad={handleSaveSquad}
                onDeleteSquad={handleDeleteSquad}
              />
            )}
          </>
        )}
      </main>

      <Footer
        onNavigate={(page) => {
          if (
            tier === 'd2' &&
            page !== 'rules' &&
            page !== 'store' &&
            page !== 'sponsors' &&
            page !== 'membership' &&
            page !== 'settings' &&
            page !== 'bugs'
          ) {
            setTier('d1');
          }
          setActivePage(page);
        }}
        language={settings.language}
      />

      <RaceDetailModal
        round={selectedRound}
        result={selectedRound ? resultsByRound[selectedRound.id] : undefined}
        isAdmin={isAdmin}
        onClose={() => setSelectedRound(null)}
        onSaveResult={handleSaveRaceResult}
      />

      <ArticleReaderModal
        article={selectedArticle}
        isAdmin={isAdmin}
        onClose={() => setSelectedArticle(null)}
        onDelete={handleDeleteArticle}
      />

      <ArticleComposerModal
        open={composerOpen}
        defaultAuthor={
          settings.username.trim() ||
          user?.displayName?.slice(0, 32) ||
          'Race Direction'
        }
        onClose={() => setComposerOpen(false)}
        onPublish={handlePublishArticle}
      />

      {editorsOpen && isOwnerAccount && (
        <EditorsModal
          editors={editors}
          loading={editorsLoading}
          onClose={() => setEditorsOpen(false)}
          onAddEditor={handleAddEditor}
          onRemoveEditor={handleRemoveEditor}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
