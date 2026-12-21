import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  db,
  handleFirestoreError,
  OperationType,
  parseFirestoreUserMessage,
} from '../lib/firebase.ts';
import {
  ADMIN_EMAIL,
  csvEscape,
  isSafeImageUrl,
  sanitizeText,
  VALIDATION_LIMITS,
} from '../lib/validation.ts';
import {
  DEFAULT_AWARENESS_ARTICLES,
  PLANTATION_GALLERY_PRESETS,
  STARTER_PLANTATION_SEEDS,
} from '../data/awarenessDefaults.ts';
import type {
  ActivityLog,
  AwarenessArticle,
  AwarenessCategory,
  PlantationRecord,
  UserProfile,
} from '../types/models.ts';

type AdminTab = 'overview' | 'plantations' | 'users' | 'awareness' | 'activity';

interface AdminDashboardProps {
  userProfile: UserProfile;
  isAdmin: boolean;
  onGlobalRefresh: () => Promise<void>;
}

const AWARENESS_CATEGORIES: AwarenessCategory[] = [
  'Forests',
  'Biodiversity',
  'Planting',
  'Deforestation',
  'Wildlife',
  'Tips',
  'Sustainability',
];

export function AdminDashboard({
  userProfile,
  isAdmin,
  onGlobalRefresh,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [allPlantations, setAllPlantations] = useState<PlantationRecord[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allAwareness, setAllAwareness] = useState<AwarenessArticle[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Awareness editor state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<AwarenessCategory>('Forests');
  const [newSummary, setNewSummary] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newKeyPoints, setNewKeyPoints] = useState('');
  const [newImg, setNewImg] = useState<string>(PLANTATION_GALLERY_PRESETS[1].url);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [plantSnap, userSnap, awareSnap, logSnap] = await Promise.all([
        getDocs(query(collection(db, 'plantations'), limit(500))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'plantations')
        ),
        getDocs(query(collection(db, 'users'), limit(500))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'users')
        ),
        getDocs(query(collection(db, 'awareness'), limit(100))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'awareness')
        ),
        getDocs(query(collection(db, 'activityLogs'), limit(150))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'activityLogs')
        ),
      ]);

      const plants = plantSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PlantationRecord, 'id'>) }))
        .sort((a, b) => b.plantationDate.localeCompare(a.plantationDate));
      setAllPlantations(plants);

      const users = userSnap.docs
        .map((d) => d.data() as UserProfile)
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
      setAllUsers(users);

      const aware = awareSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AwarenessArticle, 'id'>),
      }));
      setAllAwareness(aware);

      const logs = logSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        })
        .slice(0, 60);
      setActivityLogs(logs);
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const stats = useMemo(() => {
    const approved = allPlantations.filter((p) => p.approvalStatus === 'approved');
    const pending = allPlantations.filter((p) => p.approvalStatus === 'pending');
    const rejected = allPlantations.filter((p) => p.approvalStatus === 'rejected');
    const approvedTrees = approved.reduce((sum, p) => sum + p.treeCount, 0);
    const pendingTrees = pending.reduce((sum, p) => sum + p.treeCount, 0);

    const statusChart = [
      { label: 'Approved', count: approved.length, trees: approvedTrees },
      { label: 'Pending', count: pending.length, trees: pendingTrees },
      {
        label: 'Rejected',
        count: rejected.length,
        trees: rejected.reduce((sum, p) => sum + p.treeCount, 0),
      },
    ];

    return {
      totalUsers: allUsers.length,
      approvedCount: approved.length,
      pendingCount: pending.length,
      approvedTrees,
      statusChart,
    };
  }, [allPlantations, allUsers]);

  const filteredPlantations = useMemo(() => {
    if (statusFilter === 'all') return allPlantations;
    return allPlantations.filter((p) => p.approvalStatus === statusFilter);
  }, [allPlantations, statusFilter]);

  const handleModerate = async (
    record: PlantationRecord,
    nextStatus: 'approved' | 'rejected'
  ) => {
    setBusyId(record.id);
    setMessage(null);
    const note = sanitizeText(
      reviewNotes[record.id] ?? record.reviewNote ?? '',
      VALIDATION_LIMITS.reviewNoteMax
    );
    try {
      await updateDoc(doc(db, 'plantations', record.id), {
        planterName: record.planterName,
        treeName: record.treeName,
        location: record.location,
        plantationDate: record.plantationDate,
        treeCount: record.treeCount,
        description: record.description,
        imageUrl: record.imageUrl,
        approvalStatus: nextStatus,
        reviewNote: note,
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        handleFirestoreError(err, OperationType.UPDATE, `plantations/${record.id}`)
      );

      await addDoc(collection(db, 'activityLogs'), {
        userId: userProfile.uid,
        actorName: sanitizeText(userProfile.fullName, VALIDATION_LIMITS.planterNameMax),
        activityType: nextStatus === 'approved' ? 'plantation_approved' : 'plantation_rejected',
        activityDescription: sanitizeText(
          `${nextStatus === 'approved' ? 'Approved' : 'Rejected'} ${record.treeCount} ${record.treeName} at ${record.location}`,
          VALIDATION_LIMITS.activityDescMax
        ),
        createdAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, 'activityLogs'));

      setMessage({
        type: 'success',
        text: `Record ${nextStatus === 'approved' ? 'approved' : 'rejected'}.`,
      });
      await Promise.all([loadAdminData(), onGlobalRefresh()]);
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePlantation = async (record: PlantationRecord) => {
    setBusyId(record.id);
    setMessage(null);
    try {
      await deleteDoc(doc(db, 'plantations', record.id)).catch((err) =>
        handleFirestoreError(err, OperationType.DELETE, `plantations/${record.id}`)
      );
      await addDoc(collection(db, 'activityLogs'), {
        userId: userProfile.uid,
        actorName: sanitizeText(userProfile.fullName, VALIDATION_LIMITS.planterNameMax),
        activityType: 'plantation_deleted',
        activityDescription: sanitizeText(
          `Admin removed ${record.treeName} entry at ${record.location}`,
          VALIDATION_LIMITS.activityDescMax
        ),
        createdAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, 'activityLogs'));

      setMessage({ type: 'success', text: 'Plantation record removed.' });
      await Promise.all([loadAdminData(), onGlobalRefresh()]);
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleUserStatus = async (target: UserProfile) => {
    if (target.email === ADMIN_EMAIL) {
      setMessage({
        type: 'error',
        text: 'The primary administrator account cannot be suspended.',
      });
      return;
    }
    setBusyId(target.uid);
    setMessage(null);
    const nextStatus = target.accountStatus === 'active' ? 'suspended' : 'active';
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        fullName: target.fullName,
        mobile: target.mobile,
        role: target.role,
        accountStatus: nextStatus,
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`)
      );

      await addDoc(collection(db, 'activityLogs'), {
        userId: userProfile.uid,
        actorName: sanitizeText(userProfile.fullName, VALIDATION_LIMITS.planterNameMax),
        activityType: 'account_status_changed',
        activityDescription: sanitizeText(
          `Set ${target.fullName} account status to ${nextStatus}`,
          VALIDATION_LIMITS.activityDescMax
        ),
        createdAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, 'activityLogs'));

      setMessage({
        type: 'success',
        text: `${target.fullName} is now ${nextStatus}.`,
      });
      await loadAdminData();
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedStarterData = async () => {
    setBusyId('seed_data');
    setMessage(null);
    try {
      const batch = writeBatch(db);
      for (const item of STARTER_PLANTATION_SEEDS) {
        batch.set(
          doc(db, 'plantations', item.id),
          {
            userId: userProfile.uid,
            planterName: item.planterName,
            treeName: item.treeName,
            location: item.location,
            plantationDate: item.plantationDate,
            treeCount: item.treeCount,
            description: item.description,
            imageUrl: item.imageUrl,
            approvalStatus: item.approvalStatus,
            reviewNote: item.reviewNote,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      }
      await batch.commit();
      setMessage({
        type: 'success',
        text: 'Loaded 6 verified starter plantation drives into the database.',
      });
      await Promise.all([loadAdminData(), onGlobalRefresh()]);
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishDefaultAwareness = async () => {
    setBusyId('seed_awareness');
    setMessage(null);
    try {
      const batch = writeBatch(db);
      for (const article of DEFAULT_AWARENESS_ARTICLES) {
        batch.set(
          doc(db, 'awareness', article.id),
          {
            title: article.title,
            category: article.category,
            summary: article.summary,
            description: article.description,
            imageUrl: article.imageUrl,
            keyPoints: article.keyPoints,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      }
      await batch.commit();
      setMessage({
        type: 'success',
        text: 'Published the 7 environmental awareness guides to Firestore.',
      });
      await Promise.all([loadAdminData(), onGlobalRefresh()]);
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateAwareness = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const title = sanitizeText(newTitle, VALIDATION_LIMITS.awarenessTitleMax);
    const summary = sanitizeText(newSummary, VALIDATION_LIMITS.awarenessSummaryMax);
    const description = sanitizeText(newDesc, VALIDATION_LIMITS.awarenessDescMax);
    const keyPoints = sanitizeText(newKeyPoints, VALIDATION_LIMITS.awarenessKeyPointsMax);
    const imageUrl = sanitizeText(newImg, VALIDATION_LIMITS.imageUrlMax);

    if (
      title.length < VALIDATION_LIMITS.awarenessTitleMin ||
      summary.length < VALIDATION_LIMITS.awarenessSummaryMin ||
      description.length < VALIDATION_LIMITS.awarenessDescMin
    ) {
      setMessage({
        type: 'error',
        text: 'Please provide a complete title, summary (10+ chars), and description (20+ chars).',
      });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      setMessage({ type: 'error', text: 'Use an HTTPS URL or a provided gallery path.' });
      return;
    }

    setBusyId('new_awareness');
    try {
      const slug = `article_${Date.now()}`;
      await setDoc(doc(db, 'awareness', slug), {
        title,
        category: newCategory,
        summary,
        description,
        imageUrl,
        keyPoints,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        handleFirestoreError(err, OperationType.CREATE, `awareness/${slug}`)
      );

      setNewTitle('');
      setNewSummary('');
      setNewDesc('');
      setNewKeyPoints('');
      setMessage({ type: 'success', text: 'Awareness article published.' });
      await Promise.all([loadAdminData(), onGlobalRefresh()]);
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAwareness = async (id: string) => {
    setBusyId(id);
    setMessage(null);
    try {
      await deleteDoc(doc(db, 'awareness', id)).catch((err) =>
        handleFirestoreError(err, OperationType.DELETE, `awareness/${id}`)
      );
      setMessage({ type: 'success', text: 'Awareness article deleted.' });
      await Promise.all([loadAdminData(), onGlobalRefresh()]);
    } catch (error) {
      setMessage({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'ID',
      'Tree Name',
      'Location',
      'Date',
      'Tree Count',
      'Contributor',
      'Status',
      'Review Note',
    ]
      .map(csvEscape)
      .join(',');
    const rows = allPlantations.map((p) =>
      [
        p.id,
        p.treeName,
        p.location,
        p.plantationDate,
        p.treeCount,
        p.planterName,
        p.approvalStatus,
        p.reviewNote,
      ]
        .map(csvEscape)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'life-on-land-plantations.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <section className="max-w-[700px] mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-10 space-y-3">
          <h1 className="font-display text-3xl font-semibold text-[#14532D]">
            Administrator access required
          </h1>
          <p className="text-sm text-[#46604E]">
            Only verified administrators can review submissions, manage user accounts,
            or publish awareness content.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#D8E4D5]">
        <div>
          <h1 className="font-display text-4xl font-semibold text-[#14532D] tracking-tight mb-2">
            Administrator console
          </h1>
          <p className="text-sm text-[#46604E]">
            Review plantation records, moderate member accounts, and manage awareness guides.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={allPlantations.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D8E4D5] bg-white text-[#14532D] text-sm font-medium hover:bg-[#DCFCE7]/60 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          {allPlantations.length === 0 ? (
            <button
              type="button"
              disabled={busyId === 'seed_data'}
              onClick={handleSeedStarterData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors disabled:opacity-60 cursor-pointer"
            >
              Load Starter Records
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#E8F2E6] rounded-xl w-fit">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'plantations', label: `Plantations (${allPlantations.length})` },
            { id: 'users', label: `Users (${allUsers.length})` },
            { id: 'awareness', label: `Awareness (${allAwareness.length})` },
            { id: 'activity', label: 'Activity Log' },
          ] as { id: AdminTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'bg-white text-[#14532D] shadow-xs'
                : 'text-[#46604E] hover:text-[#14532D]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {message ? (
        <div
          role="alert"
          className={`rounded-xl px-4 py-3 text-sm border ${
            message.type === 'success'
              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {message.text}
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-10 text-sm text-[#46604E]">
          Loading administrator records...
        </div>
      ) : null}

      {!loading && tab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D8E4D5] rounded-2xl p-5">
              <p className="text-xs text-[#46604E] mb-1">Registered Accounts</p>
              <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
                {stats.totalUsers}
              </p>
            </div>
            <div className="bg-white border border-[#D8E4D5] rounded-2xl p-5">
              <p className="text-xs text-[#46604E] mb-1">Approved Trees</p>
              <p className="font-mono text-3xl font-semibold text-[#16A34A] tabular-nums">
                {stats.approvedTrees.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#D8E4D5] rounded-2xl p-5">
              <p className="text-xs text-[#46604E] mb-1">Approved Drives</p>
              <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
                {stats.approvedCount}
              </p>
            </div>
            <div className="bg-white border border-[#D8E4D5] rounded-2xl p-5">
              <p className="text-xs text-[#46604E] mb-1">Pending Review</p>
              <p className="font-mono text-3xl font-semibold text-[#795548] tabular-nums">
                {stats.pendingCount}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#D8E4D5] rounded-2xl p-6">
            <h2 className="font-display text-xl font-semibold text-[#14532D] mb-1">
              Submission review breakdown
            </h2>
            <p className="text-xs text-[#46604E] mb-5">
              Trees counted across approved, pending, and rejected plantation entries
            </p>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.statusChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4EDE1" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#46604E' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#46604E' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #D8E4D5',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="trees"
                    name="Trees"
                    fill="#14532D"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : null}

      {!loading && tab === 'plantations' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 p-1 bg-[#E8F2E6] rounded-lg w-fit">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-[#14532D] shadow-xs'
                    : 'text-[#46604E] hover:text-[#14532D]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredPlantations.length === 0 ? (
            <div className="bg-white border border-[#D8E4D5] rounded-2xl p-10 text-center text-sm text-[#46604E]">
              No plantation records found in this status view.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPlantations.map((rec) => (
                <article
                  key={rec.id}
                  className="bg-white border border-[#D8E4D5] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#14532D]">
                        {rec.treeName}
                      </h3>
                      <p className="text-xs text-[#46604E] mt-0.5">
                        <span>{rec.location}</span>
                        <span aria-hidden="true"> · </span>
                        <span>By {rec.planterName}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{rec.plantationDate}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono font-semibold text-[#14532D] tabular-nums">
                          {rec.treeCount.toLocaleString()} trees
                        </span>
                      </p>
                      {rec.description ? (
                        <p className="text-sm text-[#395241] mt-2 max-w-2xl">
                          {rec.description}
                        </p>
                      ) : null}
                    </div>
                    <span className="text-xs font-semibold capitalize text-[#14532D] shrink-0">
                      {rec.approvalStatus}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-[#E8F0E6]">
                    <input
                      type="text"
                      maxLength={VALIDATION_LIMITS.reviewNoteMax}
                      value={reviewNotes[rec.id] ?? rec.reviewNote ?? ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [rec.id]: e.target.value }))
                      }
                      placeholder="Optional review note..."
                      aria-label="Review note"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#D8E4D5] text-xs focus:outline-none focus:border-[#16A34A]"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === rec.id}
                        onClick={() => handleModerate(rec, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-medium hover:bg-[#15803D] disabled:opacity-60 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rec.id}
                        onClick={() => handleModerate(rec, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8E4D5] text-[#795548] text-xs font-medium hover:bg-[#F3ECE8] disabled:opacity-60 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rec.id}
                        onClick={() => handleDeletePlantation(rec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] text-xs font-medium hover:bg-[#FEF2F2] disabled:opacity-60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {!loading && tab === 'users' ? (
        <div className="bg-white border border-[#D8E4D5] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F9F4] text-xs text-[#46604E]">
                <tr>
                  <th className="text-left font-medium px-6 py-3">Name</th>
                  <th className="text-left font-medium px-4 py-3">Email</th>
                  <th className="text-left font-medium px-4 py-3">Mobile</th>
                  <th className="text-left font-medium px-4 py-3">Role</th>
                  <th className="text-left font-medium px-4 py-3">Status</th>
                  <th className="text-right font-medium px-6 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8F0E6]">
                {allUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-[#F5F9F4]/60">
                    <td className="px-6 py-3 font-medium text-[#14532D]">{u.fullName}</td>
                    <td className="px-4 py-3 text-[#46604E]">{u.email}</td>
                    <td className="px-4 py-3 text-[#46604E] font-mono text-xs">
                      {u.mobile || '—'}
                    </td>
                    <td className="px-4 py-3 capitalize text-[#46604E]">{u.role}</td>
                    <td className="px-4 py-3 capitalize text-xs font-medium text-[#14532D]">
                      {u.accountStatus}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {u.email === ADMIN_EMAIL ? (
                        <span className="text-xs text-[#46604E]">Primary admin</span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === u.uid}
                          onClick={() => handleToggleUserStatus(u)}
                          className="text-xs font-medium text-[#14532D] hover:text-[#16A34A] cursor-pointer"
                        >
                          {u.accountStatus === 'active' ? 'Suspend' : 'Restore'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {!loading && tab === 'awareness' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateAwareness}
            className="lg:col-span-5 bg-white border border-[#D8E4D5] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-[#14532D]">
                Publish guide
              </h2>
              {allAwareness.length === 0 ? (
                <button
                  type="button"
                  disabled={busyId === 'seed_awareness'}
                  onClick={handlePublishDefaultAwareness}
                  className="text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
                >
                  Load default 7 guides
                </button>
              ) : null}
            </div>

            <input
              type="text"
              required
              maxLength={VALIDATION_LIMITS.awarenessTitleMax}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Article title"
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:border-[#16A34A]"
            />

            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as AwarenessCategory)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] bg-white text-sm"
            >
              {AWARENESS_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              maxLength={VALIDATION_LIMITS.awarenessSummaryMax}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Short summary"
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:border-[#16A34A]"
            />

            <textarea
              required
              rows={4}
              maxLength={VALIDATION_LIMITS.awarenessDescMax}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Full educational description..."
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:border-[#16A34A]"
            />

            <input
              type="text"
              maxLength={VALIDATION_LIMITS.awarenessKeyPointsMax}
              value={newKeyPoints}
              onChange={(e) => setNewKeyPoints(e.target.value)}
              placeholder="Key points separated by ·"
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:border-[#16A34A]"
            />

            <select
              value={newImg}
              onChange={(e) => setNewImg(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] bg-white text-xs"
            >
              <option value="">No photo (typographic card)</option>
              {PLANTATION_GALLERY_PRESETS.map((p) => (
                <option key={p.url} value={p.url}>
                  {p.label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={busyId === 'new_awareness'}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              Publish Article
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {allAwareness.length === 0 ? (
              <div className="bg-white border border-[#D8E4D5] rounded-2xl p-8 text-sm text-[#46604E]">
                Default awareness guides are displayed publicly. Click “Load default 7
                guides” to save and edit them in Firestore.
              </div>
            ) : (
              allAwareness.map((a) => (
                <article
                  key={a.id}
                  className="bg-white border border-[#D8E4D5] rounded-xl p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-medium text-[#795548] mb-1">{a.category}</p>
                    <h3 className="font-display text-lg font-semibold text-[#14532D]">
                      {a.title}
                    </h3>
                    <p className="text-xs text-[#46604E] mt-1">{a.summary}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => handleDeleteAwareness(a.id)}
                    className="text-xs font-medium text-[#B91C1C] hover:underline shrink-0 cursor-pointer"
                  >
                    Delete
                  </button>
                </article>
              ))
            )}
          </div>
        </div>
      ) : null}

      {!loading && tab === 'activity' ? (
        <div className="bg-white border border-[#D8E4D5] rounded-2xl overflow-hidden">
          {activityLogs.length === 0 ? (
            <div className="p-8 text-sm text-[#46604E]">No activity logged yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F9F4] text-xs text-[#46604E]">
                  <tr>
                    <th className="text-left font-medium px-6 py-3">Action</th>
                    <th className="text-left font-medium px-4 py-3">Actor</th>
                    <th className="text-left font-medium px-6 py-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8F0E6]">
                  {activityLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-6 py-3 text-xs font-mono text-[#795548] whitespace-nowrap">
                        {log.activityType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#14532D] whitespace-nowrap">
                        {log.actorName}
                      </td>
                      <td className="px-6 py-3 text-[#46604E]">{log.activityDescription}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
