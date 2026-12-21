import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  db,
  handleFirestoreError,
  OperationType,
  parseFirestoreUserMessage,
} from '../lib/firebase.ts';
import {
  compressImageFile,
  getLocalPhotoPreview,
  removeLocalPhotoPreview,
  saveLocalPhotoPreview,
} from '../lib/localPhotoCache.ts';
import {
  formatIsoDate,
  isSafeImageUrl,
  sanitizeText,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
} from '../lib/validation.ts';
import { PLANTATION_GALLERY_PRESETS } from '../data/awarenessDefaults.ts';
import type {
  AppView,
  ApprovalStatus,
  PlantationRecord,
  UserProfile,
} from '../types/models.ts';
import { SafeImage } from './SafeImage.tsx';

interface PlantationTrackerProps {
  userProfile: UserProfile | null;
  myPlantations: PlantationRecord[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
  onNavigate: (view: AppView) => void;
  onProfileUpdated: (nextName: string, nextMobile: string) => Promise<void>;
}

function StatusLabel({ status }: { status: ApprovalStatus }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Approved
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#92400E]">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      Pending
    </span>
  );
}

export function PlantationTracker({
  userProfile,
  myPlantations,
  isAdmin,
  onRefresh,
  onNavigate,
  onProfileUpdated,
}: PlantationTrackerProps) {
  const [treeName, setTreeName] = useState('');
  const [location, setLocation] = useState('');
  const [plantationDate, setPlantationDate] = useState(formatIsoDate());
  const [treeCount, setTreeCount] = useState('1');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(PLANTATION_GALLERY_PRESETS[0].url);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Account details editor (user sees/updates only their own info)
  const [editingAccount, setEditingAccount] = useState(false);
  const [accountName, setAccountName] = useState(userProfile?.fullName || '');
  const [accountMobile, setAccountMobile] = useState(userProfile?.mobile || '');

  useEffect(() => {
    setAccountName(userProfile?.fullName || '');
    setAccountMobile(userProfile?.mobile || '');
  }, [userProfile?.fullName, userProfile?.mobile]);

  const personalTotals = useMemo(() => {
    const totalTrees = myPlantations.reduce((sum, item) => sum + item.treeCount, 0);
    const approvedTrees = myPlantations
      .filter((item) => item.approvalStatus === 'approved')
      .reduce((sum, item) => sum + item.treeCount, 0);
    const pendingCount = myPlantations.filter(
      (item) => item.approvalStatus === 'pending'
    ).length;
    return { totalTrees, approvedTrees, pendingCount, totalRecords: myPlantations.length };
  }, [myPlantations]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myPlantations.filter((item) => {
      if (statusFilter !== 'all' && item.approvalStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        item.treeName.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [myPlantations, searchQuery, statusFilter]);

  const resetForm = () => {
    setEditingId(null);
    setTreeName('');
    setLocation('');
    setPlantationDate(formatIsoDate());
    setTreeCount('1');
    setDescription('');
    setImageUrl(PLANTATION_GALLERY_PRESETS[0].url);
    setLocalPreview(null);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const compressed = await compressImageFile(file);
      setLocalPreview(compressed);
      setFeedback({
        type: 'success',
        text: 'Photo ready for preview. Uploaded local photos are cached in this browser; pick a gallery image or paste an HTTPS URL for cross-device sharing.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to process image file.',
      });
    }
  };

  const handleStartEdit = (record: PlantationRecord) => {
    setEditingId(record.id);
    setTreeName(record.treeName);
    setLocation(record.location);
    setPlantationDate(record.plantationDate);
    setTreeCount(String(record.treeCount));
    setDescription(record.description);
    setImageUrl(record.imageUrl || '');
    setLocalPreview(getLocalPhotoPreview(record.id));
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setFeedback(null);

    if (userProfile.accountStatus === 'suspended' && !isAdmin) {
      setFeedback({
        type: 'error',
        text: 'Your account is currently suspended. Contact an administrator to submit records.',
      });
      return;
    }

    const cleanTree = sanitizeText(treeName, VALIDATION_LIMITS.treeNameMax);
    const cleanLoc = sanitizeText(location, VALIDATION_LIMITS.locationMax);
    const cleanDesc = sanitizeText(description, VALIDATION_LIMITS.descriptionMax);
    const cleanImg = sanitizeText(imageUrl, VALIDATION_LIMITS.imageUrlMax);
    const parsedCount = Number(treeCount);

    if (cleanTree.length < VALIDATION_LIMITS.treeNameMin) {
      setFeedback({ type: 'error', text: 'Enter a tree species name (at least 2 characters).' });
      return;
    }
    if (cleanLoc.length < VALIDATION_LIMITS.locationMin) {
      setFeedback({ type: 'error', text: 'Enter a plantation location.' });
      return;
    }
    if (!VALIDATION_PATTERNS.isoDate.test(plantationDate)) {
      setFeedback({ type: 'error', text: 'Select a valid plantation date.' });
      return;
    }
    if (
      !Number.isInteger(parsedCount) ||
      parsedCount < VALIDATION_LIMITS.treeCountMin ||
      parsedCount > VALIDATION_LIMITS.treeCountMax
    ) {
      setFeedback({
        type: 'error',
        text: `Tree count must be a whole number between 1 and ${VALIDATION_LIMITS.treeCountMax.toLocaleString()}.`,
      });
      return;
    }
    if (!isSafeImageUrl(cleanImg)) {
      setFeedback({
        type: 'error',
        text: 'Photo URL must start with https:// or use one of the provided gallery options.',
      });
      return;
    }

    setBusy(true);
    try {
      const cleanPlanter = sanitizeText(
        userProfile.fullName,
        VALIDATION_LIMITS.planterNameMax
      );
      if (editingId) {
        const target = myPlantations.find((p) => p.id === editingId);
        if (!target) throw new Error('Record not found.');
        const docPath = `plantations/${editingId}`;
        try {
          await updateDoc(doc(db, 'plantations', editingId), {
            planterName: cleanPlanter,
            treeName: cleanTree,
            location: cleanLoc,
            plantationDate,
            treeCount: parsedCount,
            description: cleanDesc,
            imageUrl: cleanImg,
            approvalStatus: isAdmin ? target.approvalStatus : 'pending',
            reviewNote: target.reviewNote || '',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        }

        if (localPreview) {
          saveLocalPhotoPreview(editingId, localPreview);
        }

        try {
          await addDoc(collection(db, 'activityLogs'), {
            userId: userProfile.uid,
            actorName: cleanPlanter,
            activityType: 'plantation_updated',
            activityDescription: sanitizeText(
              `Updated ${parsedCount} ${cleanTree} record at ${cleanLoc}`,
              VALIDATION_LIMITS.activityDescMax
            ),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'activityLogs');
        }

        setFeedback({
          type: 'success',
          text: isAdmin
            ? 'Plantation record updated.'
            : 'Plantation record updated and submitted for administrator review.',
        });
      } else {
        let newId = '';
        try {
          const ref = await addDoc(collection(db, 'plantations'), {
            userId: userProfile.uid,
            planterName: cleanPlanter,
            treeName: cleanTree,
            location: cleanLoc,
            plantationDate,
            treeCount: parsedCount,
            description: cleanDesc,
            imageUrl: cleanImg,
            approvalStatus: isAdmin ? 'approved' : 'pending',
            reviewNote: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          newId = ref.id;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'plantations');
        }

        if (newId && localPreview) {
          saveLocalPhotoPreview(newId, localPreview);
        }

        try {
          await addDoc(collection(db, 'activityLogs'), {
            userId: userProfile.uid,
            actorName: cleanPlanter,
            activityType: 'plantation_created',
            activityDescription: sanitizeText(
              `Logged ${parsedCount} ${cleanTree} trees at ${cleanLoc}`,
              VALIDATION_LIMITS.activityDescMax
            ),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'activityLogs');
        }

        setFeedback({
          type: 'success',
          text: isAdmin
            ? 'Plantation record saved and published to progress metrics.'
            : 'Plantation record submitted! It will appear in public totals once approved by an administrator.',
        });
      }

      resetForm();
      await onRefresh();
    } catch (error) {
      setFeedback({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    if (!userProfile) return;
    setBusy(true);
    setFeedback(null);
    try {
      const target = myPlantations.find((p) => p.id === id);
      try {
        await deleteDoc(doc(db, 'plantations', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `plantations/${id}`);
      }
      removeLocalPhotoPreview(id);

      try {
        await addDoc(collection(db, 'activityLogs'), {
          userId: userProfile.uid,
          actorName: sanitizeText(userProfile.fullName, VALIDATION_LIMITS.planterNameMax),
          activityType: 'plantation_deleted',
          activityDescription: sanitizeText(
            `Deleted ${target?.treeName || 'plantation'} record`,
            VALIDATION_LIMITS.activityDescMax
          ),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'activityLogs');
      }

      if (editingId === id) resetForm();
      setDeleteTargetId(null);
      setFeedback({ type: 'success', text: 'Plantation record deleted.' });
      await onRefresh();
    } catch (error) {
      setFeedback({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAccount = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(accountName, VALIDATION_LIMITS.fullNameMax);
    const cleanMobile = sanitizeText(accountMobile, VALIDATION_LIMITS.mobileMax);
    if (cleanName.length < VALIDATION_LIMITS.fullNameMin) {
      setFeedback({ type: 'error', text: 'Name must be at least 2 characters.' });
      return;
    }
    if (cleanMobile && !VALIDATION_PATTERNS.mobile.test(cleanMobile)) {
      setFeedback({ type: 'error', text: 'Enter a valid mobile number.' });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await onProfileUpdated(cleanName, cleanMobile);
      setEditingAccount(false);
      setFeedback({ type: 'success', text: 'Account information updated.' });
    } catch (error) {
      setFeedback({ type: 'error', text: parseFirestoreUserMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  if (!userProfile) {
    return (
      <section className="max-w-[900px] mx-auto px-6 py-20 text-center space-y-5">
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-10 md:p-14 space-y-5">
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#14532D] balance-text">
            Track your tree plantations
          </h1>
          <p className="text-sm md:text-base text-[#46604E] max-w-lg mx-auto leading-relaxed">
            Sign in or register to submit tree plantation drives, upload site photos,
            edit pending entries, and track your personal contribution history.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#16A34A] transition-colors cursor-pointer"
          >
            Sign In to Continue
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-12 space-y-10">
      {/* Header & Account Summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#D8E4D5]">
        <div>
          <h1 className="font-display text-4xl font-semibold text-[#14532D] tracking-tight mb-2">
            Tree plantation tracking
          </h1>
          <p className="text-sm text-[#46604E]">
            Signed in as <span className="font-medium text-[#14532D]">{userProfile.fullName}</span>
            <span aria-hidden="true"> · </span>
            <span>{userProfile.email}</span>
            {userProfile.role === 'admin' ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>Administrator</span>
              </>
            ) : null}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditingAccount((prev) => !prev)}
          className="px-4 py-2 rounded-lg border border-[#D8E4D5] bg-white text-[#14532D] text-sm font-medium hover:bg-[#DCFCE7]/50 transition-colors self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          {editingAccount ? 'Close Profile' : 'Edit Profile'}
        </button>
      </div>

      {editingAccount ? (
        <form
          onSubmit={handleSaveAccount}
          className="bg-white border border-[#D8E4D5] rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div className="space-y-1.5">
            <label htmlFor="acc-name" className="block text-xs font-medium text-[#46604E]">
              Full name
            </label>
            <input
              id="acc-name"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.fullNameMax}
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="acc-mobile" className="block text-xs font-medium text-[#46604E]">
              Mobile number
            </label>
            <input
              id="acc-mobile"
              type="tel"
              maxLength={VALIDATION_LIMITS.mobileMax}
              value={accountMobile}
              onChange={(e) => setAccountMobile(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors cursor-pointer disabled:opacity-60"
            >
              Save Profile
            </button>
            <button
              type="button"
              onClick={() => setEditingAccount(false)}
              className="px-4 py-2 rounded-lg border border-[#D8E4D5] text-[#46604E] text-sm hover:text-[#14532D] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {/* Personal KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#D8E4D5] rounded-xl p-5">
          <p className="text-xs text-[#46604E] mb-1">Total Trees Logged</p>
          <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums">
            {personalTotals.totalTrees.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#D8E4D5] rounded-xl p-5">
          <p className="text-xs text-[#46604E] mb-1">Approved Trees</p>
          <p className="font-mono text-2xl font-semibold text-[#16A34A] tabular-nums">
            {personalTotals.approvedTrees.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#D8E4D5] rounded-xl p-5">
          <p className="text-xs text-[#46604E] mb-1">My Submissions</p>
          <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums">
            {personalTotals.totalRecords.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#D8E4D5] rounded-xl p-5">
          <p className="text-xs text-[#46604E] mb-1">Pending Review</p>
          <p className="font-mono text-2xl font-semibold text-[#795548] tabular-nums">
            {personalTotals.pendingCount.toLocaleString()}
          </p>
        </div>
      </div>

      {feedback ? (
        <div
          role="alert"
          className={`rounded-xl px-4 py-3 text-sm border ${
            feedback.type === 'success'
              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Main Split: Form + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#D8E4D5] rounded-2xl p-6 md:p-7 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#14532D]">
              {editingId ? 'Edit plantation record' : 'Add plantation record'}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-[#795548] hover:text-[#14532D] cursor-pointer"
              >
                Cancel edit
              </button>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tree-name" className="block text-sm font-medium text-[#14532D]">
              Tree name / species
            </label>
            <input
              id="tree-name"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.treeNameMax}
              value={treeName}
              onChange={(e) => setTreeName(e.target.value)}
              placeholder="e.g., Neem, Banyan, Native Oak"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plant-location" className="block text-sm font-medium text-[#14532D]">
              Plantation location
            </label>
            <input
              id="plant-location"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.locationMax}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Green Campus East Lawn"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="plant-date" className="block text-sm font-medium text-[#14532D]">
                Plantation date
              </label>
              <input
                id="plant-date"
                type="date"
                required
                value={plantationDate}
                onChange={(e) => setPlantationDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tree-count" className="block text-sm font-medium text-[#14532D]">
                Trees planted
              </label>
              <input
                id="tree-count"
                type="number"
                required
                min={VALIDATION_LIMITS.treeCountMin}
                max={VALIDATION_LIMITS.treeCountMax}
                step={1}
                value={treeCount}
                onChange={(e) => setTreeCount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plant-desc" className="block text-sm font-medium text-[#14532D]">
              Short description
            </label>
            <textarea
              id="plant-desc"
              rows={3}
              maxLength={VALIDATION_LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Soil preparation, watering plan, or volunteer notes..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8E4D5] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A] resize-none"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E4EDE1]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#14532D]">Plantation photograph</span>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] hover:text-[#16A34A] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <SafeImage
              src={localPreview || imageUrl}
              alt="Plantation preview"
              fallbackTitle="No photo selected"
              aspectClass="aspect-[16/9] w-full object-cover rounded-xl border border-[#D8E4D5]"
            />

            <div className="space-y-1.5">
              <label htmlFor="plant-img-preset" className="block text-xs text-[#46604E]">
                Choose site photo or paste HTTPS image URL
              </label>
              <select
                id="plant-img-preset"
                value={
                  PLANTATION_GALLERY_PRESETS.some((p) => p.url === imageUrl)
                    ? imageUrl
                    : 'custom'
                }
                onChange={(e) => {
                  setLocalPreview(null);
                  if (e.target.value !== 'custom') {
                    setImageUrl(e.target.value);
                  } else {
                    setImageUrl('');
                  }
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#D8E4D5] bg-white text-xs text-[#14532D] focus:outline-none focus:border-[#16A34A]"
              >
                {PLANTATION_GALLERY_PRESETS.map((preset) => (
                  <option key={preset.url} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
                <option value="custom">Custom HTTPS photo URL</option>
              </select>
              <input
                type="url"
                maxLength={VALIDATION_LIMITS.imageUrlMax}
                value={imageUrl}
                onChange={(e) => {
                  setLocalPreview(null);
                  setImageUrl(e.target.value);
                }}
                placeholder="https://example.com/plantation.jpg"
                className="w-full px-3 py-2 rounded-lg border border-[#D8E4D5] text-xs focus:outline-none focus:border-[#16A34A]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#16A34A] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Submit Plantation Record'}
          </button>
        </form>

        {/* Personal History */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#14532D]">
              My plantation history
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#46604E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tree or location..."
                  aria-label="Search plantation records"
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-[#D8E4D5] bg-white text-xs w-48 focus:outline-none focus:border-[#16A34A]"
                />
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#E8F2E6] rounded-lg">
                {(['all', 'approved', 'pending', 'rejected'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                      statusFilter === status
                        ? 'bg-white text-[#14532D] shadow-xs'
                        : 'text-[#46604E] hover:text-[#14532D]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="bg-white border border-[#D8E4D5] rounded-2xl p-12 text-center space-y-2">
              <p className="font-display text-xl text-[#14532D]">No records yet</p>
              <p className="text-sm text-[#46604E]">
                {myPlantations.length === 0
                  ? 'Use the form to log your first tree plantation drive.'
                  : 'No submissions match your search or status filter.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRecords.map((record) => {
                const cachedThumb = getLocalPhotoPreview(record.id);
                const canEdit = isAdmin || record.approvalStatus !== 'approved';
                return (
                  <article
                    key={record.id}
                    className="bg-white border border-[#D8E4D5] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-5"
                  >
                    <SafeImage
                      src={cachedThumb || record.imageUrl}
                      alt={`${record.treeName} plantation at ${record.location}`}
                      fallbackTitle={record.treeName}
                      aspectClass="w-full sm:w-36 h-28 object-cover rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <h3 className="font-display text-lg font-semibold text-[#14532D] truncate">
                            {record.treeName}
                          </h3>
                          <StatusLabel status={record.approvalStatus} />
                        </div>
                        <p className="text-xs text-[#46604E] mb-2">
                          <span>{record.location}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{record.plantationDate}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono font-medium text-[#14532D] tabular-nums">
                            {record.treeCount.toLocaleString()} trees
                          </span>
                        </p>
                        {record.description ? (
                          <p className="text-sm text-[#395241] leading-relaxed line-clamp-2">
                            {record.description}
                          </p>
                        ) : null}
                        {record.reviewNote ? (
                          <p className="text-xs text-[#795548] mt-2">
                            Review note: {record.reviewNote}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E8F0E6]">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(record)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] hover:text-[#16A34A] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        ) : (
                          <span className="text-xs text-[#46604E]">
                            Verified entry (locked for editing)
                          </span>
                        )}

                        {deleteTargetId === record.id ? (
                          <div className="flex items-center gap-2 ml-auto">
                            <span className="text-xs text-[#991B1B]">Delete record?</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleConfirmDelete(record.id)}
                              className="px-2.5 py-1 rounded-md bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#991B1B] cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(null)}
                              className="px-2.5 py-1 rounded-md border border-[#D8E4D5] text-xs text-[#46604E] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(record.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#795548] hover:text-[#B91C1C] ml-auto cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
