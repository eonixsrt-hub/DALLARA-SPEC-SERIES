import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AlertTriangle, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArticleComposerModal,
  ArticleReaderModal,
} from './components/ArticleModals';
import { BugReportPage } from './components/BugReportPage';
import { CalendarPage } from './components/CalendarPage';
import {
  CareerCardModal,
  CareerDriverView,
  CareerTeamView,
} from './components/CareerCardModal';
import { D2Page, D2Tab } from './components/D2Page';
import { EditorEntry, EditorsModal } from './components/EditorsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FantasyPage } from './components/FantasyPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { MembershipPage } from './components/MembershipPage';
import { NewsPage } from './components/NewsPage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { PullToRefresh } from './components/PullToRefresh';
import { RaceDetailModal } from './components/RaceDetailModal';
import { RegulationsPage } from './components/RegulationsPage';
import { SecretPaddock } from './components/SecretPaddock';
import { SettingsPage } from './components/SettingsPage';
import { SponsorsPage } from './components/SponsorsPage';
import { StorePage } from './components/StorePage';
import { SaveStoreProductInput } from './components/StoreProductModal';
import {
  SaveDriverInput,
  SaveTeamInput,
  TeamEditorModal,
} from './components/TeamEditorModal';
import { TeamsPage, TeamsViewTab } from './components/TeamsPage';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_WELCOME_CONFIG,
  WelcomeEditorModal,
} from './components/WelcomeEditorModal';
import { WelcomeSplashPage } from './components/WelcomeSplashPage';
import { D2_CALENDAR } from './data/d2Data';
import { CALENDAR, DEFAULT_NEWS, DEFAULT_RESULTS } from './data/leagueData';
import { useFollowedDrivers } from './hooks/useFollowedDrivers';
import { useUserSettings } from './hooks/useUserSettings';
import {
  auth,
  db,
  getSignInErrorMessage,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  LeagueDriverOverride,
  LeagueTeamOverride,
  mergeD1Roster,
  mergeD2Roster,
} from './lib/roster';
import {
  buildLockedRoundLineups,
  computeD2Standings,
  computeDriverCareer,
  computeDynamicFantasyPrices,
  computeSquadCurrentCost,
  computeStandings,
  computeTeamCareer,
} from './lib/scoring';
import {
  ADMIN_EMAIL,
  APP_VERSION,
  BugCategory,
  BugReport,
  BugSeverity,
  BugStatus,
  DotdVote,
  FANTASY_BUDGET,
  FantasyTeam,
  ImageKey,
  NewsArticle,
  NewsCategory,
  PageRoute,
  RaceResult,
  RaceRound,
  SeasonArchive,
  StoreCategory,
  StoreProduct,
  TierMode,
  WelcomeConfig,
} from './types/league';

const WELCOME_CACHE_KEY = 'dss_welcome_config_v1';
const VALID_IMAGE_KEYS = new Set<ImageKey>([
  'hero_fuji',
  'paddock_launch',
  'suzuka_action',
  'garage_detail',
  'fantasy_pitwall',
]);

function isSafeMediaUrl(url: unknown, kind: 'image' | 'video'): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('https://')) return true;
  return kind === 'image'
    ? trimmed.startsWith('data:image/')
    : trimmed.startsWith('data:video/');
}

function readCachedWelcome(): { config: WelcomeConfig; hasDoc: boolean } | null {
  try {
    const raw = window.localStorage.getItem(WELCOME_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { config?: Partial<WelcomeConfig>; hasDoc?: boolean };
    if (!parsed || typeof parsed !== 'object' || !parsed.config) return null;
    const cfg = parsed.config;
    if (!isSafeMediaUrl(cfg.imageUrl ?? '', 'image') || !isSafeMediaUrl(cfg.videoUrl ?? '', 'video')) {
      return null;
    }
    const imageKey =
      cfg.imageKey && VALID_IMAGE_KEYS.has(cfg.imageKey)
        ? cfg.imageKey
        : DEFAULT_WELCOME_CONFIG.imageKey;
    return {
      config: {
        ...DEFAULT_WELCOME_CONFIG,
        ...cfg,
        id: 'welcome',
        imageKey,
        mediaType: cfg.mediaType === 'video' ? 'video' : 'image',
        imageUrl: typeof cfg.imageUrl === 'string' ? cfg.imageUrl : '',
        videoUrl: typeof cfg.videoUrl === 'string' ? cfg.videoUrl : '',
      },
      hasDoc: Boolean(parsed.hasDoc),
    };
  } catch {
    return null;
  }
}

function writeCachedWelcome(config: WelcomeConfig, hasDoc: boolean): void {
  try {
    window.localStorage.setItem(
      WELCOME_CACHE_KEY,
      JSON.stringify({ config, hasDoc })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function AppInner() {
  const [cachedWelcome] = useState(() => readCachedWelcome());
  const [activePage, setActivePage] = useState<PageRoute>('home');
  const [tier, setTier] = useState<TierMode>('d1');
  const [user, setUser] = useState<User | null>(null);
  const [isDelegatedAdmin, setIsDelegatedAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dismissedUnverified, setDismissedUnverified] = useState(false);
  const [cloudNews, setCloudNews] = useState<NewsArticle[]>([]);
  const [raceResults, setRaceResults] = useState<RaceResult[]>([]);
  const [leaderboard, setLeaderboard] = useState<FantasyTeam[]>([]);
  const [mySquad, setMySquad] = useState<FantasyTeam | null>(null);

  const [d2RaceResults, setD2RaceResults] = useState<RaceResult[]>([]);
  const [d2Leaderboard, setD2Leaderboard] = useState<FantasyTeam[]>([]);
  const [d2MySquad, setD2MySquad] = useState<FantasyTeam | null>(null);
  const [teamOverrides, setTeamOverrides] = useState<LeagueTeamOverride[]>([]);
  const [driverOverrides, setDriverOverrides] = useState<LeagueDriverOverride[]>([]);
  const [rosterLoaded, setRosterLoaded] = useState(false);
  const [dotdVotes, setDotdVotes] = useState<DotdVote[]>([]);
  const [seasonArchives, setSeasonArchives] = useState<SeasonArchive[]>([]);
  const [welcomeConfig, setWelcomeConfig] = useState<WelcomeConfig>(
    () => cachedWelcome?.config ?? DEFAULT_WELCOME_CONFIG
  );
  const [welcomeHasDoc, setWelcomeHasDoc] = useState<boolean>(
    () => cachedWelcome?.hasDoc ?? false
  );
  const [welcomeReady, setWelcomeReady] = useState<boolean>(
    () => cachedWelcome !== null
  );
  const [showWelcome, setShowWelcome] = useState(true);
  const [welcomeExiting, setWelcomeExiting] = useState(false);
  const [welcomeEditorOpen, setWelcomeEditorOpen] = useState(false);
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
  const [careerModal, setCareerModal] = useState<{
    tier: TierMode;
    mode: 'driver' | 'team';
    id: string;
  } | null>(null);
  const [teamsSubTabOverride, setTeamsSubTabOverride] = useState<'rewards' | 'h2h' | 'archive' | null>(null);
  const [d2RequestedTab, setD2RequestedTab] = useState<D2Tab | null>(null);
  const [initialH2HDriverId, setInitialH2HDriverId] = useState<string | null>(null);
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([]);
  const [storeInitialCategory, setStoreInitialCategory] = useState<'all' | StoreCategory | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editorsOpen, setEditorsOpen] = useState(false);
  const [teamEditorOpen, setTeamEditorOpen] = useState(false);
  const [teamEditorTier, setTeamEditorTier] = useState<TierMode>('d1');
  const [teamEditorTarget, setTeamEditorTarget] = useState<{
    section: 'teams' | 'drivers';
    id: string;
  } | null>(null);
  const [editors, setEditors] = useState<EditorEntry[]>([]);
  const [editorsLoading, setEditorsLoading] = useState(false);
  const [pendingTeamFilter, setPendingTeamFilter] = useState<string | null>(
    null
  );
  const [pitWallOpen, setPitWallOpen] = useState(false);
  const [lightsFlashSignal, setLightsFlashSignal] = useState(0);
  const [radioSignal, setRadioSignal] = useState(0);
  const [confettiSignal, setConfettiSignal] = useState(0);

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
    const unsub = onAuthStateChanged(
      auth,
      (u) => {
        setUser(u);
        setAuthReady(true);
        if (u) {
          setAuthError(null);
          if (u.emailVerified) setDismissedUnverified(false);
        }
      },
      (error) => {
        console.error('Auth listener error:', error);
        setAuthReady(true);
        setAuthError(getSignInErrorMessage(error));
      }
    );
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

    const loadTeamOverrides = async () => {
      try {
        const teamQuery = query(
          collection(db, 'leagueTeams'),
          where('tier', 'in', ['d1', 'd2']),
          limit(60)
        );
        const snap = await getDocs(teamQuery);
        const items: LeagueTeamOverride[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as LeagueTeamOverride);
        });
        setTeamOverrides(items);
      } catch (error) {
        console.warn('Could not load leagueTeams:', error);
      }
    };

    const loadDriverOverrides = async () => {
      try {
        const drvQuery = query(
          collection(db, 'leagueDrivers'),
          where('tier', 'in', ['d1', 'd2']),
          limit(120)
        );
        const snap = await getDocs(drvQuery);
        const items: LeagueDriverOverride[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as LeagueDriverOverride);
        });
        setDriverOverrides(items);
      } catch (error) {
        console.warn('Could not load leagueDrivers:', error);
      }
    };

    const loadDotdVotes = async () => {
      try {
        const voteQuery = query(
          collection(db, 'dotdVotes'),
          where('tier', 'in', ['d1', 'd2']),
          limit(200)
        );
        const snap = await getDocs(voteQuery);
        const items: DotdVote[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as DotdVote);
        });
        setDotdVotes(items);
      } catch (error) {
        console.warn('Could not load dotdVotes:', error);
      }
    };

    const loadSeasonArchives = async () => {
      try {
        const archQuery = query(
          collection(db, 'seasonArchives'),
          where('tier', 'in', ['d1', 'd2']),
          limit(30)
        );
        const snap = await getDocs(archQuery);
        const items: SeasonArchive[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as SeasonArchive);
        });
        setSeasonArchives(items);
      } catch (error) {
        console.warn('Could not load seasonArchives:', error);
      }
    };

    const loadStoreProducts = async () => {
      try {
        const prodQuery = query(
          collection(db, 'storeProducts'),
          where('active', '==', true),
          limit(50)
        );
        const snap = await getDocs(prodQuery);
        const items: StoreProduct[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as StoreProduct);
        });
        setStoreProducts((prev) => {
          const hidden = prev.filter((item) => !item.active);
          const activeIds = new Set(items.map((item) => item.id));
          return [...items, ...hidden.filter((item) => !activeIds.has(item.id))];
        });
      } catch (error) {
        console.warn('Could not load storeProducts:', error);
      }
    };

    const rosterPromise = Promise.allSettled([
      loadTeamOverrides(),
      loadDriverOverrides(),
    ]).finally(() => {
      setRosterLoaded(true);
    });

    await Promise.allSettled([
      loadNews(),
      loadResults(),
      loadLeaderboard(),
      loadD2Results(),
      loadD2Leaderboard(),
      rosterPromise,
      loadDotdVotes(),
      loadSeasonArchives(),
      loadStoreProducts(),
    ]);
  }, []);

  // Keep the opening welcome page synced live for every visitor (signed in or out)
  useEffect(() => {
    const welcomeRef = doc(db, 'siteConfig', 'welcome');
    const unsubscribe = onSnapshot(
      welcomeRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<WelcomeConfig>;
          const nextConfig: WelcomeConfig = {
            ...DEFAULT_WELCOME_CONFIG,
            ...data,
            id: 'welcome',
          };
          setWelcomeConfig(nextConfig);
          setWelcomeHasDoc(true);
          setWelcomeReady(true);
          writeCachedWelcome(nextConfig, true);
        } else {
          setWelcomeConfig(DEFAULT_WELCOME_CONFIG);
          setWelcomeHasDoc(false);
          setWelcomeReady(true);
          writeCachedWelcome(DEFAULT_WELCOME_CONFIG, false);
        }
      },
      (error) => {
        console.warn('Could not sync welcome config:', error);
        setWelcomeReady(true);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const run = () => {
      loadPublicData().catch(() => {
        // Errors already logged cleanly inside loadPublicData; keep UI resilient
      });
    };
    run();
    const handleOnline = () => {
      run();
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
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

  // Editors also fetch hidden storeProducts; non-editors only ever see active listings
  useEffect(() => {
    if (!authReady) return;
    if (!isAdmin) {
      setStoreProducts((prev) => prev.filter((item) => item.active));
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'storeProducts'), limit(50)));
        if (cancelled) return;
        const items: StoreProduct[] = [];
        snap.forEach((docSnap) => {
          items.push(docSnap.data() as StoreProduct);
        });
        setStoreProducts(items);
      } catch (error) {
        console.warn('Could not load admin storeProducts:', error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, isAdmin]);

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

  const d1Roster = useMemo(
    () => mergeD1Roster(teamOverrides, driverOverrides),
    [teamOverrides, driverOverrides]
  );

  const d2Roster = useMemo(
    () => mergeD2Roster(teamOverrides, driverOverrides),
    [teamOverrides, driverOverrides]
  );

  const standings = useMemo(
    () => computeStandings(mergedResults, d1Roster.teams, d1Roster.drivers),
    [mergedResults, d1Roster]
  );

  const d1Prices = useMemo(
    () => computeDynamicFantasyPrices(mergedResults, d1Roster.drivers, d1Roster.teams, CALENDAR),
    [mergedResults, d1Roster]
  );

  const d2Standings = useMemo(
    () => computeD2Standings(d2RaceResults, d2Roster.teams, d2Roster.drivers),
    [d2RaceResults, d2Roster]
  );

  const d2Prices = useMemo(
    () => computeDynamicFantasyPrices(d2RaceResults, d2Roster.drivers, d2Roster.teams, D2_CALENDAR),
    [d2RaceResults, d2Roster]
  );

  const handleSignIn = async () => {
    if (signingIn) return;
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      const message = getSignInErrorMessage(error);
      if (message) {
        console.error('Sign in failed:', error);
        setAuthError(message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setAuthError(null);
      await signOutUser();
    } catch (error) {
      console.error('Sign out failed:', error);
      setAuthError('Could not sign out right now. Please try again.');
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
    if (!user.emailVerified) {
      throw new Error(
        'Please sign in with a verified Google account email to save your Fantasy lineup.'
      );
    }
    const cost = computeSquadCurrentCost(
      data.driverIds,
      data.constructorId,
      d1Roster.drivers,
      d1Roster.teams,
      d1Prices.driverPrices,
      d1Prices.teamPrices
    );
    if (cost > FANTASY_BUDGET + 0.001) {
      throw new Error(
        `Your squad is $${cost.toFixed(1)}M ($${(cost - FANTASY_BUDGET).toFixed(1)}M over the $${FANTASY_BUDGET.toFixed(1)}M cap). Swap a driver or constructor to get under budget.`
      );
    }

    const path = `fantasyTeams/${user.uid}`;
    const ref = doc(db, 'fantasyTeams', user.uid);
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      const existingSquad = docExists ? (snap.data() as FantasyTeam) : null;
      const roundLineups = buildLockedRoundLineups(existingSquad, mergedResults);

      if (docExists) {
        await updateDoc(ref, {
          managerName: data.managerName,
          teamName: data.teamName,
          driverIds: data.driverIds,
          constructorId: data.constructorId,
          captainDriverId: data.captainDriverId,
          publicLeaderboard: data.publicLeaderboard,
          roundLineups,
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
          roundLineups,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextLocal: FantasyTeam = {
        ownerId: user.uid,
        ...data,
        roundLineups,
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
    if (!user.emailVerified) {
      throw new Error(
        'Please sign in with a verified Google account email to delete your Fantasy lineup.'
      );
    }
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
    if (!user.emailVerified) {
      throw new Error(
        'Please sign in with a verified Google account email to save your DSS2 Fantasy lineup.'
      );
    }
    const cost = computeSquadCurrentCost(
      data.driverIds,
      data.constructorId,
      d2Roster.drivers,
      d2Roster.teams,
      d2Prices.driverPrices,
      d2Prices.teamPrices
    );
    if (cost > FANTASY_BUDGET + 0.001) {
      throw new Error(
        `Your DSS2 squad is $${cost.toFixed(1)}M ($${(cost - FANTASY_BUDGET).toFixed(1)}M over the $${FANTASY_BUDGET.toFixed(1)}M cap). Swap a driver or constructor to get under budget.`
      );
    }

    const path = `d2FantasyTeams/${user.uid}`;
    const ref = doc(db, 'd2FantasyTeams', user.uid);
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      const existingSquad = docExists ? (snap.data() as FantasyTeam) : null;
      const roundLineups = buildLockedRoundLineups(existingSquad, d2RaceResults);

      if (docExists) {
        await updateDoc(ref, {
          managerName: data.managerName,
          teamName: data.teamName,
          driverIds: data.driverIds,
          constructorId: data.constructorId,
          captainDriverId: data.captainDriverId,
          publicLeaderboard: data.publicLeaderboard,
          roundLineups,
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
          roundLineups,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextLocal: FantasyTeam = {
        ownerId: user.uid,
        ...data,
        roundLineups,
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
    if (!user.emailVerified) {
      throw new Error(
        'Please sign in with a verified Google account email to delete your DSS2 Fantasy lineup.'
      );
    }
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
    videoUrl?: string;
    mediaType?: 'image' | 'video';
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
      ...(data.videoUrl ? { videoUrl: data.videoUrl } : {}),
      ...(data.mediaType ? { mediaType: data.mediaType } : {}),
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

  const handleOpenTeamEditor = useCallback(
    (
      targetTier?: TierMode,
      target?: { section: 'teams' | 'drivers'; id: string } | null
    ) => {
      if (!isAdmin) return;
      setTeamEditorTier(targetTier ?? tier);
      setTeamEditorTarget(target ?? null);
      setTeamEditorOpen(true);
    },
    [isAdmin, tier]
  );

  const handleSaveTeamOverride = async (payload: SaveTeamInput) => {
    if (!user || !isAdmin) return;
    const path = `leagueTeams/${payload.entryId}`;
    const ref = doc(db, 'leagueTeams', payload.entryId);
    let docExists = false;
    const cleanFields = {
      name: payload.name,
      shortName: payload.shortName,
      primaryColor: payload.primaryColor,
      secondaryColor: payload.secondaryColor,
      tertiaryColor: payload.tertiaryColor || '',
      colorLabels: payload.colorLabels,
      engineSpec: payload.engineSpec,
      base: payload.base,
      teamType: payload.teamType,
      description: payload.description,
      logoUrl: payload.logoUrl,
      fantasyPrice: payload.fantasyPrice,
      active: payload.active,
      updatedBy: user.uid,
    };
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          ...cleanFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          entryId: payload.entryId,
          tier: payload.tier,
          teamId: payload.teamId,
          ...cleanFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextLocal: LeagueTeamOverride = {
        entryId: payload.entryId,
        tier: payload.tier,
        teamId: payload.teamId,
        ...cleanFields,
      };
      setTeamOverrides((prev) => {
        const others = prev.filter((item) => item.entryId !== payload.entryId);
        return [...others, nextLocal];
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeleteTeamOverride = async (entryId: string) => {
    if (!user || !isAdmin) return;
    const path = `leagueTeams/${entryId}`;
    try {
      await deleteDoc(doc(db, 'leagueTeams', entryId));
      setTeamOverrides((prev) => prev.filter((item) => item.entryId !== entryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSaveDriverOverride = async (payload: SaveDriverInput) => {
    if (!user || !isAdmin) return;
    const path = `leagueDrivers/${payload.entryId}`;
    const ref = doc(db, 'leagueDrivers', payload.entryId);
    let docExists = false;
    const cleanFields = {
      teamId: payload.teamId,
      name: payload.name,
      shortCode: payload.shortCode,
      number: payload.number,
      role: payload.role,
      fantasyPrice: payload.fantasyPrice,
      nationality: payload.nationality,
      chassis: payload.chassis,
      academyAffiliation: payload.academyAffiliation,
      active: payload.active,
      updatedBy: user.uid,
    };
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          ...cleanFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          entryId: payload.entryId,
          tier: payload.tier,
          driverId: payload.driverId,
          ...cleanFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextLocal: LeagueDriverOverride = {
        entryId: payload.entryId,
        tier: payload.tier,
        driverId: payload.driverId,
        ...cleanFields,
      };
      setDriverOverrides((prev) => {
        const others = prev.filter((item) => item.entryId !== payload.entryId);
        return [...others, nextLocal];
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeleteDriverOverride = async (entryId: string) => {
    if (!user || !isAdmin) return;
    const path = `leagueDrivers/${entryId}`;
    try {
      await deleteDoc(doc(db, 'leagueDrivers', entryId));
      setDriverOverrides((prev) => prev.filter((item) => item.entryId !== entryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSaveStoreProduct = async (payload: SaveStoreProductInput) => {
    if (!user || !isAdmin) {
      throw new Error('Only signed-in editors can manage store products.');
    }
    const path = `storeProducts/${payload.id}`;
    const ref = doc(db, 'storeProducts', payload.id);
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        const existingData = snap.data() as Partial<StoreProduct>;
        const updatePayload: Record<string, unknown> = {
          title: payload.title,
          description: payload.description,
          category: payload.category,
          productUrl: payload.productUrl,
          photos: payload.photos.slice(0, 3),
          active: payload.active,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
          priceEur:
            typeof payload.priceEur === 'number' && Number.isFinite(payload.priceEur)
              ? payload.priceEur
              : deleteField(),
        };
        await updateDoc(ref, updatePayload);
        const nextProduct: StoreProduct = {
          id: payload.id,
          title: payload.title,
          description: payload.description,
          category: payload.category,
          productUrl: payload.productUrl,
          photos: payload.photos.slice(0, 3),
          active: payload.active,
          createdBy: existingData.createdBy ?? user.uid,
          updatedBy: user.uid,
          ...(typeof payload.priceEur === 'number' && Number.isFinite(payload.priceEur)
            ? { priceEur: payload.priceEur }
            : {}),
        };
        setStoreProducts((prev) =>
          prev.some((item) => item.id === payload.id)
            ? prev.map((item) => (item.id === payload.id ? nextProduct : item))
            : [nextProduct, ...prev]
        );
      } else {
        const createPayload: Record<string, unknown> = {
          id: payload.id,
          title: payload.title,
          description: payload.description,
          category: payload.category,
          productUrl: payload.productUrl,
          photos: payload.photos.slice(0, 3),
          active: payload.active,
          createdBy: user.uid,
          updatedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          ...(typeof payload.priceEur === 'number' && Number.isFinite(payload.priceEur)
            ? { priceEur: payload.priceEur }
            : {}),
        };
        await setDoc(ref, createPayload);
        const nextProduct: StoreProduct = {
          id: payload.id,
          title: payload.title,
          description: payload.description,
          category: payload.category,
          productUrl: payload.productUrl,
          photos: payload.photos.slice(0, 3),
          active: payload.active,
          createdBy: user.uid,
          updatedBy: user.uid,
          ...(typeof payload.priceEur === 'number' && Number.isFinite(payload.priceEur)
            ? { priceEur: payload.priceEur }
            : {}),
        };
        setStoreProducts((prev) => [nextProduct, ...prev]);
      }
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeleteStoreProduct = async (productId: string) => {
    if (!user || !isAdmin) return;
    const path = `storeProducts/${productId}`;
    try {
      await deleteDoc(doc(db, 'storeProducts', productId));
      setStoreProducts((prev) => prev.filter((item) => item.id !== productId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleVoteDotd = async (targetTier: TierMode, roundId: string, driverId: string) => {
    if (!user?.emailVerified) return;
    const voteKey = `${targetTier}_${roundId}_${user.uid}`;
    const path = `dotdVotes/${voteKey}`;
    const ref = doc(db, 'dotdVotes', voteKey);
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          driverId,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          voteKey,
          tier: targetTier,
          roundId,
          voterId: user.uid,
          driverId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextVote: DotdVote = {
        voteKey,
        tier: targetTier,
        roundId,
        voterId: user.uid,
        driverId,
      };
      setDotdVotes((prev) => {
        const others = prev.filter((v) => v.voteKey !== voteKey);
        return [...others, nextVote];
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleSaveArchive = async (payload: {
    id: string;
    tier: TierMode;
    seasonLabel: string;
    yearLabel: string;
    roundsCompleted: number;
    notes: string;
    topDrivers: {
      driverId: string;
      name: string;
      teamName: string;
      points: number;
      wins: number;
      podiums: number;
      poles: number;
    }[];
    topConstructors: {
      teamId: string;
      name: string;
      points: number;
      wins: number;
      podiums: number;
      poles: number;
    }[];
  }) => {
    if (!user || !isAdmin) return;
    const path = `seasonArchives/${payload.id}`;
    const ref = doc(db, 'seasonArchives', payload.id);
    const champDriver = payload.topDrivers[0];
    const champConstructor = payload.topConstructors[0];
    const championFields = {
      championDriverId: champDriver?.driverId || '',
      championDriverName: champDriver?.name || 'TBC',
      championDriverTeam: champDriver?.teamName || '',
      championDriverPoints: champDriver?.points ?? 0,
      championDriverWins: champDriver?.wins ?? 0,
      championConstructorId: champConstructor?.teamId || '',
      championConstructorName: champConstructor?.name || 'TBC',
      championConstructorPoints: champConstructor?.points ?? 0,
      championConstructorWins: champConstructor?.wins ?? 0,
    };
    let docExists = false;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          seasonLabel: payload.seasonLabel,
          yearLabel: payload.yearLabel,
          roundsCompleted: payload.roundsCompleted,
          ...championFields,
          notes: payload.notes,
          topDrivers: payload.topDrivers,
          topConstructors: payload.topConstructors,
          archivedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payload,
          ...championFields,
          archivedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nextArchive: SeasonArchive = {
        ...payload,
        ...championFields,
        archivedBy: user.uid,
      };
      setSeasonArchives((prev) => {
        const others = prev.filter((a) => a.id !== payload.id);
        return [nextArchive, ...others];
      });
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeleteArchive = async (archiveId: string) => {
    if (!user || !isAdmin) return;
    const path = `seasonArchives/${archiveId}`;
    try {
      await deleteDoc(doc(db, 'seasonArchives', archiveId));
      setSeasonArchives((prev) => prev.filter((a) => a.id !== archiveId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSaveWelcome = async (
    next: Omit<WelcomeConfig, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) {
      throw new Error('Only signed-in editors can update the opening page.');
    }
    const path = 'siteConfig/welcome';
    const ref = doc(db, 'siteConfig', 'welcome');
    let docExists = welcomeHasDoc;
    try {
      const snap = await getDoc(ref);
      docExists = snap.exists();
      if (docExists) {
        await updateDoc(ref, {
          ...next,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: 'welcome',
          ...next,
          updatedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const savedConfig: WelcomeConfig = {
        id: 'welcome',
        ...next,
        updatedBy: user.uid,
      };
      setWelcomeConfig(savedConfig);
      setWelcomeHasDoc(true);
      setWelcomeReady(true);
      writeCachedWelcome(savedConfig, true);
    } catch (error) {
      handleFirestoreError(
        error,
        docExists ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
      throw error;
    }
  };

  const handleResetWelcome = async () => {
    if (!user || !isAdmin) return;
    const path = 'siteConfig/welcome';
    try {
      if (welcomeHasDoc) {
        await deleteDoc(doc(db, 'siteConfig', 'welcome'));
      }
      setWelcomeConfig(DEFAULT_WELCOME_CONFIG);
      setWelcomeHasDoc(false);
      setWelcomeReady(true);
      writeCachedWelcome(DEFAULT_WELCOME_CONFIG, false);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
      throw error;
    }
  };

  const handleEnterSite = () => {
    if (welcomeExiting) return;
    setWelcomeExiting(true);
    setTier('d1');
    setActivePage('home');
    window.setTimeout(() => {
      setShowWelcome(false);
      setWelcomeExiting(false);
      window.scrollTo({ top: 0 });
    }, 260);
  };

  const handleSelectTeam = (teamId: string) => {
    setTeamsSubTabOverride(null);
    setPendingTeamFilter(teamId);
    setActivePage('drivers');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCareerDriver = useCallback((targetTier: TierMode, driverId: string) => {
    setCareerModal({ tier: targetTier, mode: 'driver', id: driverId });
  }, []);

  const handleOpenCareerTeam = useCallback((targetTier: TierMode, teamId: string) => {
    setCareerModal({ tier: targetTier, mode: 'team', id: teamId });
  }, []);

  const handleCompareFromCareer = useCallback(
    (targetTier: TierMode, driverId: string) => {
      setCareerModal(null);
      setInitialH2HDriverId(driverId);
      if (targetTier === 'd2') {
        setTier('d2');
        setD2RequestedTab('h2h');
      } else {
        setTier('d1');
        setTeamsSubTabOverride('h2h');
        setActivePage('drivers');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const careerCardData = useMemo(() => {
    if (!careerModal) return null;
    const isD2 = careerModal.tier === 'd2';
    const targetResults = isD2 ? d2RaceResults : mergedResults;
    const targetRounds = isD2 ? D2_CALENDAR : CALENDAR;
    const targetPrices = isD2 ? d2Prices : d1Prices;
    const targetDriverPoints = isD2 ? d2Standings.driverPointsMap : standings.driverPointsMap;

    if (careerModal.mode === 'driver') {
      if (isD2) {
        const drv = d2Roster.drivers.find((d) => d.id === careerModal.id);
        const tm = drv ? d2Roster.teams.find((t) => t.id === drv.teamId) : undefined;
        if (!drv || !tm) return null;
        const driverView: CareerDriverView = {
          id: drv.id,
          name: drv.name,
          number: drv.number,
          role: drv.role,
          teamId: tm.id,
          teamName: tm.name,
          primaryColor: tm.primaryColor,
          secondaryColor: tm.secondaryColor,
          nationality: 'DSS2 Grid',
          chassis: 'Dallara SF23',
        };
        return {
          mode: 'driver' as const,
          tier: 'd2' as TierMode,
          driver: driverView,
          team: null,
          driverCareer: computeDriverCareer(drv.id, targetResults, targetRounds),
          teamCareer: null,
          teamRoster: [],
          priceQuote: targetPrices.driverPrices[drv.id] || null,
        };
      }
      const drv = d1Roster.drivers.find((d) => d.id === careerModal.id);
      const tm = drv ? d1Roster.teams.find((t) => t.id === drv.teamId) : undefined;
      if (!drv || !tm) return null;
      const driverView: CareerDriverView = {
        id: drv.id,
        name: drv.name,
        number: drv.number,
        role: drv.role,
        teamId: tm.id,
        teamName: tm.name,
        primaryColor: tm.primaryColor,
        secondaryColor: tm.secondaryColor,
        nationality: drv.nationality,
        chassis: drv.chassis,
      };
      return {
        mode: 'driver' as const,
        tier: 'd1' as TierMode,
        driver: driverView,
        team: null,
        driverCareer: computeDriverCareer(drv.id, targetResults, targetRounds),
        teamCareer: null,
        teamRoster: [],
        priceQuote: targetPrices.driverPrices[drv.id] || null,
      };
    }

    if (isD2) {
      const tm = d2Roster.teams.find((t) => t.id === careerModal.id);
      if (!tm) return null;
      const roster = d2Roster.drivers.filter((d) => d.teamId === tm.id);
      const teamView: CareerTeamView = {
        id: tm.id,
        name: tm.name,
        shortName: tm.shortName,
        primaryColor: tm.primaryColor,
        secondaryColor: tm.secondaryColor,
        colorLabels: tm.type,
        engineSpec: 'Dallara SF23 Spec',
        base: 'DSS2 Championship',
        description: `${tm.type} competing in the 8-round Dallara 2 championship.`,
        logoUrl: tm.logoUrl,
      };
      return {
        mode: 'team' as const,
        tier: 'd2' as TierMode,
        driver: null,
        team: teamView,
        driverCareer: null,
        teamCareer: computeTeamCareer(
          tm.id,
          d2Roster.drivers,
          targetResults,
          targetRounds
        ),
        teamRoster: roster.map((d) => ({
          id: d.id,
          name: d.name,
          number: d.number,
          role: d.role,
          points: targetDriverPoints[d.id] ?? 0,
        })),
        priceQuote: targetPrices.teamPrices[tm.id] || null,
      };
    }

    const tm = d1Roster.teams.find((t) => t.id === careerModal.id);
    if (!tm) return null;
    const roster = d1Roster.drivers.filter((d) => d.teamId === tm.id);
    const teamView: CareerTeamView = {
      id: tm.id,
      name: tm.name,
      shortName: tm.shortName,
      primaryColor: tm.primaryColor,
      secondaryColor: tm.secondaryColor,
      tertiaryColor: tm.tertiaryColor,
      colorLabels: tm.colorLabels,
      engineSpec: tm.engineSpec,
      base: tm.base,
      description: tm.description,
      logoUrl: tm.logoUrl,
    };
    return {
      mode: 'team' as const,
      tier: 'd1' as TierMode,
      driver: null,
      team: teamView,
      driverCareer: null,
      teamCareer: computeTeamCareer(
        tm.id,
        d1Roster.drivers,
        targetResults,
        targetRounds
      ),
      teamRoster: roster.map((d) => ({
        id: d.id,
        name: d.name,
        number: d.number,
        role: d.role,
        points: targetDriverPoints[d.id] ?? 0,
      })),
      priceQuote: targetPrices.teamPrices[tm.id] || null,
    };
  }, [
    careerModal,
    d1Roster,
    d2Roster,
    mergedResults,
    d2RaceResults,
    d1Prices,
    d2Prices,
    standings.driverPointsMap,
    d2Standings.driverPointsMap,
  ]);

  const teamsRouteTab: TeamsViewTab =
    teamsSubTabOverride ??
    (activePage === 'standings'
      ? 'standings'
      : activePage === 'drivers'
      ? 'drivers'
      : 'constructors');

  const handleChangeTeamsTab = (tab: TeamsViewTab) => {
    if (tab === 'rewards' || tab === 'h2h' || tab === 'archive') {
      setTeamsSubTabOverride(tab);
      if (activePage !== 'teams' && activePage !== 'drivers' && activePage !== 'standings') {
        setActivePage('teams');
      }
      return;
    }
    setTeamsSubTabOverride(null);
    if (tab === 'standings') setActivePage('standings');
    else if (tab === 'drivers') setActivePage('drivers');
    else setActivePage('teams');
  };

  if (showWelcome) {
    return (
      <>
        <WelcomeSplashPage
          config={welcomeConfig}
          loading={!welcomeReady}
          isAdmin={isAdmin}
          exiting={welcomeExiting}
          onNext={handleEnterSite}
          onEdit={() => setWelcomeEditorOpen(true)}
        />
        {welcomeEditorOpen && isAdmin && (
          <WelcomeEditorModal
            open={welcomeEditorOpen}
            config={welcomeConfig}
            onClose={() => setWelcomeEditorOpen(false)}
            onSave={handleSaveWelcome}
            onReset={handleResetWelcome}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0E] text-[#F5F7FA]">
      <OfflineIndicator />
      <PullToRefresh />
      <TopBar
        activePage={activePage}
        onNavigate={(page) => {
          setTeamsSubTabOverride(null);
          setActivePage(page);
        }}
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
            activePage !== 'bugs' &&
            activePage !== 'privacy'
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
        onOpenTeamEditor={() => handleOpenTeamEditor(tier)}
        onSignIn={handleSignIn}
        signingIn={signingIn}
        onSignOut={handleSignOut}
        onSecretPitWall={() => setPitWallOpen(true)}
        onSecretCodebreaker={() => setConfettiSignal((n) => n + 1)}
      />

      {authError && (
        <div
          role="alert"
          className="bg-[#1C1410] border-b border-[#FF6B00]/45 px-4 py-3"
        >
          <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5 text-[#F5F7FA] min-w-0 flex-1">
              <AlertTriangle className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
              <span className="leading-snug">{authError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleSignIn}
                className="px-3 py-1.5 bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-60 text-white font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm cursor-pointer transition-colors"
              >
                {signingIn ? 'Signing in…' : 'Try Again'}
              </button>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                aria-label="Dismiss sign-in message"
                className="p-1.5 text-[#9AA3B2] hover:text-white rounded-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {user && !user.emailVerified && !dismissedUnverified && !authError && (
        <div
          role="status"
          className="bg-[#171610] border-b border-amber-400/35 px-4 py-2.5"
        >
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-3 text-xs text-amber-100">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                Your Google account email is not verified yet. Verify your email or switch to a verified Google account to save Fantasy squads, vote for Driver of the Day, or submit bug reports.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDismissedUnverified(true)}
              aria-label="Dismiss verification notice"
              className="p-1 text-amber-200/80 hover:text-white rounded-sm shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {tier === 'd2' &&
        activePage !== 'rules' &&
        activePage !== 'store' &&
        activePage !== 'sponsors' &&
        activePage !== 'membership' &&
        activePage !== 'settings' &&
        activePage !== 'bugs' &&
        activePage !== 'privacy' ? (
          <D2Page
            d2Teams={d2Roster.teams}
            d2Drivers={d2Roster.drivers}
            rosterLoaded={rosterLoaded}
            onOpenTeamEditor={(target) => handleOpenTeamEditor('d2', target)}
            user={user}
            isAdmin={isAdmin}
            d2Results={d2RaceResults}
            d2MySquad={d2MySquad}
            d2Leaderboard={d2Leaderboard}
            dotdVotes={dotdVotes}
            archives={seasonArchives}
            requestedTab={d2RequestedTab}
            onClearRequestedTab={() => setD2RequestedTab(null)}
            initialH2HDriverId={initialH2HDriverId}
            onVoteDotd={(roundId, driverId) => handleVoteDotd('d2', roundId, driverId)}
            onSaveArchive={handleSaveArchive}
            onDeleteArchive={handleDeleteArchive}
            onOpenDriver={(driverId) => handleOpenCareerDriver('d2', driverId)}
            onOpenTeam={(teamId) => handleOpenCareerTeam('d2', teamId)}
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
                page !== 'bugs' &&
                page !== 'privacy'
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
                teams={d1Roster.teams}
                drivers={d1Roster.drivers}
                news={allNews}
                driverStandings={standings.driverStandings}
                constructorStandings={standings.constructorStandings}
                completedRoundIds={completedRoundIds}
                followedDriverIds={followedIds}
                language={settings.language}
                user={user}
                dotdVotes={dotdVotes}
                onSignIn={handleSignIn}
                onVoteDotd={(roundId, driverId) => handleVoteDotd('d1', roundId, driverId)}
                onToggleFollow={toggleFollow}
                onNavigate={setActivePage}
                onOpenRound={setSelectedRound}
                onOpenArticle={setSelectedArticle}
                onSelectTeam={handleSelectTeam}
                onOpenDriver={(driverId) => handleOpenCareerDriver('d1', driverId)}
                onOpenTeam={(teamId) => handleOpenCareerTeam('d1', teamId)}
              />
            )}

            {activePage === 'calendar' && (
              <CalendarPage
                teams={d1Roster.teams}
                drivers={d1Roster.drivers}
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
                teams={d1Roster.teams}
                drivers={d1Roster.drivers}
                isAdmin={isAdmin}
                onOpenTeamEditor={(target) => handleOpenTeamEditor('d1', target)}
                driverStandings={standings.driverStandings}
                constructorStandings={standings.constructorStandings}
                activeTab={teamsRouteTab}
                onChangeTab={handleChangeTeamsTab}
                initialTeamFilter={pendingTeamFilter}
                onClearInitialTeam={() => setPendingTeamFilter(null)}
                initialH2HDriverId={initialH2HDriverId}
                results={mergedResults}
                dotdVotes={dotdVotes}
                rounds={CALENDAR}
                archives={seasonArchives}
                roundsCompleted={completedRoundIds.size}
                onSaveArchive={handleSaveArchive}
                onDeleteArchive={handleDeleteArchive}
                onOpenDriver={(driverId) => handleOpenCareerDriver('d1', driverId)}
                onOpenTeam={(teamId) => handleOpenCareerTeam('d1', teamId)}
                isFollowing={isFollowing}
                onToggleFollow={toggleFollow}
              />
            )}

            {activePage === 'store' && (
              <StorePage
                teams={d1Roster.teams}
                products={storeProducts}
                isAdmin={isAdmin}
                initialCategory={storeInitialCategory}
                onClearInitialCategory={() => setStoreInitialCategory(null)}
                onSaveProduct={handleSaveStoreProduct}
                onDeleteProduct={handleDeleteStoreProduct}
                onOpenMembership={() => {
                  setActivePage('membership');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'sponsors' && <SponsorsPage />}

            {activePage === 'membership' && (
              <MembershipPage
                onOpenStoreClothing={() => {
                  setStoreInitialCategory('clothing');
                  setActivePage('store');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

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
                onOpenPrivacy={() => {
                  setActivePage('privacy');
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

            {activePage === 'privacy' && (
              <PrivacyPolicyPage
                onBack={() => {
                  setActivePage('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenSettings={() => {
                  setActivePage('settings');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activePage === 'fantasy' && (
              <FantasyPage
                teams={d1Roster.teams}
                drivers={d1Roster.drivers}
                rosterLoaded={rosterLoaded}
                results={mergedResults}
                rounds={CALENDAR}
                user={user}
                mySquad={mySquad}
                leaderboard={leaderboard}
                driverFantasyPointsMap={standings.driverFantasyPointsMap}
                constructorFantasyPointsMap={standings.constructorFantasyPointsMap}
                driverPrices={d1Prices.driverPrices}
                teamPrices={d1Prices.teamPrices}
                topRisers={d1Prices.topRisers}
                topDrops={d1Prices.topDrops}
                classifiedCount={d1Prices.classifiedCount}
                onOpenDriver={(driverId) => handleOpenCareerDriver('d1', driverId)}
                onOpenTeam={(teamId) => handleOpenCareerTeam('d1', teamId)}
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
            page !== 'bugs' &&
            page !== 'privacy'
          ) {
            setTier('d1');
          }
          setActivePage(page);
        }}
        language={settings.language}
        isAdmin={isAdmin}
        onOpenWelcome={() => {
          setWelcomeExiting(false);
          setShowWelcome(true);
          window.scrollTo({ top: 0 });
        }}
        onSecretRadio={() => setRadioSignal((n) => n + 1)}
        onSecretLights={() => setLightsFlashSignal((n) => n + 1)}
      />

      <RaceDetailModal
        teams={d1Roster.teams}
        drivers={d1Roster.drivers}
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

      {teamEditorOpen && isAdmin && (
        <TeamEditorModal
          open={teamEditorOpen}
          initialTier={teamEditorTier}
          initialTarget={teamEditorTarget}
          d1Teams={d1Roster.teams}
          d1Drivers={d1Roster.drivers}
          d2Teams={d2Roster.teams}
          d2Drivers={d2Roster.drivers}
          teamOverrides={teamOverrides}
          driverOverrides={driverOverrides}
          onClose={() => {
            setTeamEditorOpen(false);
            setTeamEditorTarget(null);
          }}
          onSaveTeam={handleSaveTeamOverride}
          onDeleteTeamOverride={handleDeleteTeamOverride}
          onSaveDriver={handleSaveDriverOverride}
          onDeleteDriverOverride={handleDeleteDriverOverride}
        />
      )}

      <CareerCardModal
        mode={careerCardData?.mode || null}
        driver={careerCardData?.driver || null}
        team={careerCardData?.team || null}
        driverCareer={careerCardData?.driverCareer || null}
        teamCareer={careerCardData?.teamCareer || null}
        teamRoster={careerCardData?.teamRoster || []}
        priceQuote={careerCardData?.priceQuote || null}
        isFollowing={
          careerCardData?.driver ? isFollowing(careerCardData.driver.id) : false
        }
        onToggleFollow={toggleFollow}
        onSelectDriver={(driverId) => {
          if (careerCardData) {
            setCareerModal({ tier: careerCardData.tier, mode: 'driver', id: driverId });
          }
        }}
        onCompareDriver={(driverId) => {
          if (careerCardData) {
            handleCompareFromCareer(careerCardData.tier, driverId);
          }
        }}
        onClose={() => setCareerModal(null)}
      />

      <SecretPaddock
        open={pitWallOpen}
        onOpen={() => setPitWallOpen(true)}
        onClose={() => setPitWallOpen(false)}
        lightsFlashSignal={lightsFlashSignal}
        radioSignal={radioSignal}
        confettiSignal={confettiSignal}
      />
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
