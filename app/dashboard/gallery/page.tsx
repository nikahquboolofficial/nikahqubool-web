"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { convertHeicIfNeeded } from '@/lib/heicConvert';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Loader2,
  Check,
  Info,
  Trash2,
  AlertTriangle,
  Camera,
  Lock,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  fetchProfileDetailsApi,
  uploadGalleryPhotoApi,
  updateProfileApi,
  setMainPhotoApi,
  deleteGalleryPhotoApi,
  updatePhotoPrivacyApi,
  fetchMasterDataApi,
  verifySelfieFaceMatchApi,
  MasterOption,
} from '@/lib/api';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { syncUserProfilePhoto, getAuthToken } from '@/lib/auth';
import { broadcastProfilePhotoUpdated } from '@/lib/liveSync';
import {
  fileToDataUrl,
  PhotoGuidelinesModal,
  LiveOvalSelfieScannerModal,
  PhotoRejectedModal,
} from '@/components/profile/PhotoVerificationModals';
import DesktopAccountShell from '@/components/layout/dashboard/DesktopAccountShell';
import { clientValidateSingleFace } from '@/lib/faceDetectionClient';

/** Custom crisp camera-with-plus icon matching the gallery empty slots */
function CameraPlusIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6.5" />
      <circle cx="12" cy="13" r="3.5" />
      <path d="M19 3v6" />
      <path d="M16 6h6" />
    </svg>
  );
}

/** Normalize privacy strings between DB master values and legacy aliases */
function normalizePrivacyKey(val: string): 'all' | 'premium' | 'approved' {
  const lower = (val || '').toLowerCase().trim();
  if (
    lower === '3' ||
    lower.includes('approve') ||
    lower.includes('ask') ||
    lower.includes('request') ||
    lower.includes('private') ||
    lower.includes('protect') ||
    lower.includes('hidden') ||
    lower.includes('parda')
  ) {
    return 'approved';
  }
  if (
    lower === '2' ||
    lower.includes('premium') ||
    lower.includes('vip') ||
    lower.includes('paid')
  ) {
    return 'premium';
  }
  return 'all';
}

export default function GalleryManagementPage() {
  const router = useRouter();
  const [photos, setPhotos] = useState<any[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [privacy, setPrivacy] = useState<string>('All Members');
  const [loading, setLoading] = useState<boolean>(true);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [replacingActive, setReplacingActive] = useState<boolean>(false);
  const [busySlotIndex, setBusySlotIndex] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState<'primary' | 'delete' | 'privacy' | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [guidelinesOpen, setGuidelinesOpen] = useState(false);
  const [rejectedModal, setRejectedModal] = useState<{
    open: boolean;
    previewUrl: string;
    errorCode: string;
    message: string;
  }>({
    open: false,
    previewUrl: '',
    errorCode: '',
    message: '',
  });

  const [privacyOptions, setPrivacyOptions] = useState<MasterOption[]>([
    { id: 1, value: 'All Members' },
    { id: 2, value: 'Premium Members' },
    { id: 3, value: 'Members I Approve' },
  ]);

  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showStatus = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setStatusBanner({ text, type });
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => {
      setStatusBanner(null);
    }, 6000);
  }, []);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  const isBusy = uploadingSlot !== null || replacingActive || actionLoading !== null;

  // Client-side image compression supporting all image types safely
  const compressPhoto = async (file: File): Promise<File> => {
  try { file = await convertHeicIfNeeded(file); } catch (e) { console.error('HEIC convert failed', e); }
    return new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const img = new Image();
            img.onload = () => {
              try {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 1200;
                const MAX_HEIGHT = 1200;
                let width = img.width;
                let height = img.height;
                if (width > height) {
                  if (width > MAX_WIDTH) {
                    height = Math.round((height * MAX_WIDTH) / width);
                    width = MAX_WIDTH;
                  }
                } else {
                  if (height > MAX_HEIGHT) {
                    width = Math.round((width * MAX_HEIGHT) / height);
                    height = MAX_HEIGHT;
                  }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);
                canvas.toBlob(
                  (blob) => {
                    if (blob) {
                      const compressedFile = new File(
                        [blob],
                        file.name.replace(/\.[^/.]+$/, '.jpg'),
                        {
                          type: 'image/jpeg',
                          lastModified: Date.now(),
                        }
                      );
                      resolve(compressedFile);
                    } else {
                      resolve(file);
                    }
                  },
                  'image/jpeg',
                  0.84
                );
              } catch {
                resolve(file);
              }
            };
            img.onerror = () => resolve(file);
            img.src = event.target?.result as string;
          } catch {
            resolve(file);
          }
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
      } catch {
        resolve(file);
      }
    });
  };

  // Load Master Photo Privacy Options Dynamically
  useEffect(() => {
    fetchMasterDataApi('PHOTO_PRIVACY').then((opts) => {
      if (opts && opts.length > 0) {
        setPrivacyOptions(opts);
      }
    });
  }, []);

  const getToken = useCallback(() => getAuthToken(), []);

  const getCurrentUserId = (): number => {
    if (typeof window === 'undefined') return 0;
    const storedUser = localStorage.getItem('user_details') || localStorage.getItem('user_session');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        return Number(
          parsed.userId || parsed.UserId || parsed.id || parsed.user?.userId || parsed.user?.id || 0
        );
      } catch {}
    }
    return 0;
  };

  const updateSessionPhoto = (mainPhotoUrl: string) => {
    syncUserProfilePhoto(mainPhotoUrl || '');
    broadcastProfilePhotoUpdated(mainPhotoUrl || '');
  };

  const sortPhotosMainFirst = (rawList: any[]) => {
    const list = [...rawList].slice(0, 4);
    list.sort((a: any, b: any) => {
      const aMain = Boolean(a.isMain ?? a.IsMain);
      const bMain = Boolean(b.isMain ?? b.IsMain);
      if (aMain && !bMain) return -1;
      if (!aMain && bMain) return 1;
      return Number(a.photoId ?? a.PhotoId ?? 0) - Number(b.photoId ?? b.PhotoId ?? 0);
    });
    return list;
  };

  // Instant hydration from local cache (strictly inside useEffect for SSR hydration safety)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cached = localStorage.getItem('cached_profile_details') || localStorage.getItem('user_details');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const p = parsed.profile || parsed.Profile || parsed;
        const g = parsed.gallery || parsed.Gallery || p.userPhotos || p.UserPhotos || [];
        if (p.photoPrivacy || p.PhotoPrivacy) {
          setPrivacy(p.photoPrivacy || p.PhotoPrivacy);
        }
        if (Array.isArray(g) && g.length > 0) {
          setPhotos(sortPhotosMainFirst(g));
          setLoading(false);
        } else if (p.mainPhotoUrl || p.photoUrl) {
          setPhotos([{ photoId: 0, photoUrl: p.mainPhotoUrl || p.photoUrl, isMain: true }]);
          setLoading(false);
        }
      } catch {}
    }
  }, []);

  const loadGalleryData = useCallback(
    async (preferSelectPhotoId?: number | null, preferSelectIndex?: number | null) => {
      const token = getToken();
      if (!token) {
        router.push('/');
        return;
      }

      const userId = getCurrentUserId();
      const res = await fetchProfileDetailsApi(userId, token);

      if (res.success && res.data) {
        const p = res.data.profile || res.data.Profile || res.data;
        const g = res.data.gallery || res.data.Gallery || [];
        const fetchedPrivacy = p.photoPrivacy || p.PhotoPrivacy || 'All Members';
        setPrivacy(fetchedPrivacy);

        const dbSelfie =
          p.verifiedSelfieUrl ||
          p.VerifiedSelfieUrl ||
          (userId ? localStorage.getItem(`verified_selfie_url_${userId}`) : '') ||
          '';
        if (dbSelfie && typeof window !== 'undefined' && userId > 0) {
          localStorage.setItem(`verified_selfie_url_${userId}`, dbSelfie);
        }

        let list = Array.isArray(g) ? g.slice(0, 4) : [];
        if (list.length === 0 && (p.mainPhotoUrl || p.photoUrl)) {
          list = [{ photoId: 0, photoUrl: p.mainPhotoUrl || p.photoUrl, isMain: true }];
        }
        list = sortPhotosMainFirst(list);
        setPhotos(list);

        if (list.length === 0) {
          setSelectedIndex(0);
        } else if (preferSelectPhotoId && preferSelectPhotoId > 0) {
          const foundIdx = list.findIndex(
            (item: any) => Number(item.photoId ?? item.PhotoId ?? 0) === Number(preferSelectPhotoId)
          );
          setSelectedIndex(foundIdx >= 0 ? foundIdx : 0);
        } else if (typeof preferSelectIndex === 'number') {
          setSelectedIndex(Math.max(0, Math.min(preferSelectIndex, list.length - 1)));
        } else {
          setSelectedIndex((prev) => Math.max(0, Math.min(prev, list.length - 1)));
        }

        const mainPhoto = list.find((item: any) => Boolean(item.isMain ?? item.IsMain)) || list[0];
        if (mainPhoto?.photoUrl || mainPhoto?.PhotoUrl) {
          updateSessionPhoto(mainPhoto.photoUrl || mainPhoto.PhotoUrl);
        } else {
          updateSessionPhoto('');
        }

        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('cached_profile_details', JSON.stringify(res.data));
          } catch {}
        }
      }
      setLoading(false);
    },
    [getToken, router]
  );

  useEffect(() => {
    loadGalleryData();
  }, [loadGalleryData]);

  // Execute actual upload (add new photo OR replace currently selected photo)
  const executeGalleryUpload = async (
    file: File,
    replacePhotoId: number | null,
    isMainReplace: boolean,
    slotIdx: number,
    isReplaceMode: boolean
  ) => {
    const token = getToken();
    if (isReplaceMode) {
      setReplacingActive(true);
    } else {
      setUploadingSlot(slotIdx);
    }

    try {
      let res: any;
      // Only fall back to updateProfileApi when replacing a legacy photo with photoId === 0
      if (isReplaceMode && isMainReplace && (!replacePhotoId || replacePhotoId <= 0)) {
        const fd = new FormData();
        fd.append('UserId', String(getCurrentUserId()));
        fd.append('Photo', file);
        fd.append('PhotoPrivacy', privacy);
        res = await updateProfileApi(fd, token);
      } else {
        const formData = new FormData();
        formData.append('Photo', file);
        formData.append('Privacy', privacy);
        formData.append('PhotoPrivacy', privacy);
        if (isReplaceMode && replacePhotoId && replacePhotoId > 0) {
          formData.append('ReplacePhotoId', String(replacePhotoId));
        }
        res = await uploadGalleryPhotoApi(formData, token);
      }

      if (res.success) {
        const returnedPhotoId = Number(res.photoId || res.data?.photoId || replacePhotoId || 0);
        const returnedPhotoUrl = res.data?.photoUrl || res.photoUrl;
        const isMain = Boolean(res.isMain ?? res.data?.isMain ?? isMainReplace ?? photos.length === 0);

        if (isMain && returnedPhotoUrl) {
          updateSessionPhoto(returnedPhotoUrl);
        }

        const msg = isReplaceMode ? 'Photo updated.' : 'Photo uploaded successfully.';
        showStatus(msg, 'success');
        toast.success(msg, { id: 'nq-toast' });
        await loadGalleryData(
          returnedPhotoId > 0 ? returnedPhotoId : null,
          isReplaceMode ? selectedIndex : photos.length
        );
      } else {
        const errCode = String(res?.data?.errorCode || res?.errorCode || '').toUpperCase();
        const errMsg = res.message || 'Failed to upload photo.';
        if (errCode === 'SELFIE_REQUIRED' || errMsg.toLowerCase().includes('selfie verification')) {
          const dataUrl = await fileToDataUrl(file);
          setPendingGallerySelfieUpload({
            file,
            dataUrl,
            previewUrl: URL.createObjectURL(file),
            replacePhotoId,
            isMainReplace,
            slotIdx,
            isReplaceMode,
          });
          setGallerySelfieOpen(true);
          return;
        }
        if (errCode === 'FACE_MISMATCH' || errCode === 'NO_FACE' || errCode === 'MULTIPLE_FACES') {
          setRejectedModal({
            open: true,
            previewUrl: URL.createObjectURL(file),
            errorCode: errCode,
            message: errMsg,
          });
          return;
        }
        showStatus(errMsg, 'error');
        toast.error(errMsg, { id: 'nq-toast' });
      }
    } finally {
      setUploadingSlot(null);
      setReplacingActive(false);
      setBusySlotIndex(null);
    }
  };

  const [gallerySelfieOpen, setGallerySelfieOpen] = useState(false);
  const [gallerySelfieVerifying, setGallerySelfieVerifying] = useState(false);
  const [pendingGallerySelfieUpload, setPendingGallerySelfieUpload] = useState<{
    file: File;
    dataUrl: string;
    previewUrl: string;
    replacePhotoId: number | null;
    isMainReplace: boolean;
    slotIdx: number;
    isReplaceMode: boolean;
  } | null>(null);

  const handleGallerySelfieCaptured = async (selfieDataUrl: string) => {
    const pending = pendingGallerySelfieUpload;
    const token = getToken();
    if (!pending || !token) {
      setGallerySelfieOpen(false);
      return;
    }
    setGallerySelfieVerifying(true);
    try {
      const verifyRes = await verifySelfieFaceMatchApi(selfieDataUrl, token, [pending.dataUrl]);
      setGallerySelfieVerifying(false);
      setGallerySelfieOpen(false);
      if (!verifyRes.success) {
        setRejectedModal({
          open: true,
          previewUrl: pending.previewUrl,
          errorCode: verifyRes.errorCode || 'FACE_MISMATCH',
          message: verifyRes.message || "Photo doesn't match your selfie. Please upload your own photo.",
        });
        setPendingGallerySelfieUpload(null);
        return;
      }
      toast.success('Selfie verified! Uploading your photo...', { id: 'nq-toast' });
      setPendingGallerySelfieUpload(null);
      await executeGalleryUpload(
        pending.file,
        pending.replacePhotoId,
        pending.isMainReplace,
        pending.slotIdx,
        pending.isReplaceMode
      );
    } catch {
      setGallerySelfieVerifying(false);
      setGallerySelfieOpen(false);
      toast.error('Verification failed. Please try again.', { id: 'nq-toast' });
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slotIdx: number,
    mode: 'add' | 'replace'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    e.target.value = '';

    const fileName = (file.name || '').toLowerCase();
    const forbiddenExts = [
      '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt',
      '.zip', '.rar', '.7z', '.tar', '.gz', '.iso', '.exe', '.apk', '.bat',
      '.cmd', '.bin', '.msi', '.dmg',
    ];
    if (forbiddenExts.some((ext) => fileName.endsWith(ext))) {
      toast.error('Documents and archive files are not allowed. Please upload a photo.', {
        id: 'nq-toast',
      });
      return;
    }

    const isImageMime = file.type ? file.type.startsWith('image/') : false;
    const allowedExts = [
      '.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif', '.jfif', '.bmp', '.gif', '.tiff',
    ];
    const isImageExt = allowedExts.some((ext) => fileName.endsWith(ext));

    if (!isImageMime && !isImageExt) {
      toast.error('Please choose a valid photo file (JPG, PNG, WEBP, etc.)', { id: 'nq-toast' });
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File size is too large. Maximum allowed photo size is 25MB.', { id: 'nq-toast' });
      return;
    }

    const targetPhoto = mode === 'replace' ? photos[slotIdx] : null;
    const oldPhotoId = targetPhoto ? Number(targetPhoto.photoId ?? targetPhoto.PhotoId ?? 0) : null;
    const isMainReplace = Boolean(targetPhoto && (targetPhoto.isMain ?? targetPhoto.IsMain));

    if (mode === 'add' && photos.length >= 4) {
      toast.error('You can upload a maximum of 4 photos.', { id: 'nq-toast' });
      return;
    }

    setSelectedIndex(slotIdx);
    setBusySlotIndex(slotIdx);
    if (mode === 'replace') {
      setReplacingActive(true);
    } else {
      setUploadingSlot(slotIdx);
    }

    try {
      const compressedFile = await compressPhoto(file);
      const previewUrl = URL.createObjectURL(compressedFile);
      const dataUrl = await fileToDataUrl(compressedFile);

      // Run client-side single face validation
      const faceResult = await clientValidateSingleFace(dataUrl, file.name);
      if (!faceResult.isValid) {
        setUploadingSlot(null);
        setReplacingActive(false);
        setBusySlotIndex(null);
        setRejectedModal({
          open: true,
          previewUrl,
          errorCode: faceResult.errorCode || 'NO_FACE',
          message:
            faceResult.message ||
            'No human face detected! Screenshots, animals, objects, and scenery photos are strictly not allowed.',
        });
        return;
      }

      await executeGalleryUpload(
        compressedFile,
        mode === 'replace' ? oldPhotoId : null,
        isMainReplace,
        slotIdx,
        mode === 'replace'
      );
    } catch {
      toast.error('Unable to upload photo. Please try again.', { id: 'nq-toast' });
      setUploadingSlot(null);
      setReplacingActive(false);
      setBusySlotIndex(null);
    }
  };

  // Set target photo as Profile Photo
  const handleSetPrimary = async (targetIdx: number = selectedIndex) => {
    const activePhoto = photos[targetIdx];
    if (!activePhoto) return;

    const token = getToken();
    const photoId = Number(activePhoto.photoId ?? activePhoto.PhotoId ?? 0);
    if (!photoId) return;

    setBusySlotIndex(targetIdx);
    setActionLoading('primary');
    try {
      const res = await setMainPhotoApi(photoId, token);
      if (res.success) {
        const photoUrl = res.photoUrl || activePhoto.photoUrl || activePhoto.PhotoUrl;
        if (photoUrl) updateSessionPhoto(photoUrl);
        showStatus('Profile photo updated.', 'success');
        toast.success('Profile photo updated.', { id: 'nq-toast' });
        await loadGalleryData(photoId, 0);
      } else {
        const errMsg = res.message || 'Failed to update profile photo.';
        showStatus(errMsg, 'error');
        toast.error(errMsg, { id: 'nq-toast' });
      }
    } finally {
      setActionLoading(null);
      setBusySlotIndex(null);
    }
  };

  // Delete currently selected photo
  const handleConfirmDelete = async () => {
    const activePhoto = photos[selectedIndex];
    if (!activePhoto) {
      setConfirmDeleteOpen(false);
      return;
    }

    setConfirmDeleteOpen(false);
    const token = getToken();
    const photoId = Number(activePhoto.photoId ?? activePhoto.PhotoId ?? 0);
    const photoUrl = String(activePhoto.photoUrl ?? activePhoto.PhotoUrl ?? '');
    const isMain = Boolean(activePhoto.isMain ?? activePhoto.IsMain);

    const remaining = photos.filter((p: any, idx: number) => {
      if (idx === selectedIndex) return false;
      const pid = Number(p.photoId ?? p.PhotoId ?? 0);
      if (photoId > 0 && pid > 0) return pid !== photoId;
      return true;
    });

    setActionLoading('delete');
    try {
      // If deleting main photo and another photo exists, promote the next photo first for consistency
      if (isMain && remaining.length > 0) {
        const nextId = Number(remaining[0].photoId ?? remaining[0].PhotoId ?? 0);
        if (nextId > 0) {
          await setMainPhotoApi(nextId, token);
        }
      }

      const res = await deleteGalleryPhotoApi(photoId, token, photoUrl);
      if (res.success || (res as any).Success === 1) {
        showStatus('Photo deleted.', 'success');
        toast.success('Photo deleted.', { id: 'nq-toast' });

        if (remaining.length > 0) {
          const nextMain =
            remaining.find((p: any) => Boolean(p.isMain ?? p.IsMain)) || remaining[0];
          if (nextMain?.photoUrl || nextMain?.PhotoUrl) {
            updateSessionPhoto(nextMain.photoUrl || nextMain.PhotoUrl);
          }
        } else {
          updateSessionPhoto('');
          if (typeof window !== 'undefined') {
            try {
              const cached = localStorage.getItem('cached_profile_details');
              if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed && typeof parsed === 'object') {
                  parsed.mainPhotoUrl = '';
                  parsed.photoUrl = '';
                  parsed.PhotoUrl = '';
                  parsed.gallery = [];
                  if (parsed.profile) {
                    parsed.profile.mainPhotoUrl = '';
                    parsed.profile.photoUrl = '';
                  }
                  localStorage.setItem('cached_profile_details', JSON.stringify(parsed));
                }
              }
            } catch {}
          }
        }

        const nextSelectIdx = Math.max(0, Math.min(selectedIndex, remaining.length - 1));
        await loadGalleryData(null, nextSelectIdx);
      } else {
        const errMsg = res.message || 'Failed to delete photo.';
        showStatus(errMsg, 'error');
        toast.error(errMsg, { id: 'nq-toast' });
      }
    } finally {
      setActionLoading(null);
    }
  };

  // Inline Picture Privacy Update
  const handlePrivacyChange = async (newPrivacy: string) => {
    const matched = privacyOptions.find(
      (o) =>
        String(o.id) === String(newPrivacy) ||
        String(o.value).toLowerCase() === String(newPrivacy).toLowerCase()
    );
    const canonicalVal = matched ? String(matched.value) : String(newPrivacy);

    // Avoid redundant API calls when clicking already selected option
    if (normalizePrivacyKey(canonicalVal) === normalizePrivacyKey(privacy)) {
      return;
    }

    const prevPrivacy = privacy;
    setPrivacy(canonicalVal);
    setActionLoading('privacy');

    try {
      const token = getToken();
      const res = await updatePhotoPrivacyApi(canonicalVal, token);
      if (res.success) {
        const savedText = res.data?.photoPrivacy || canonicalVal;
        const savedId = res.data?.photoPrivacyId;
        setPrivacy(savedText);
        if (typeof window !== 'undefined') {
          try {
            const cached = localStorage.getItem('cached_profile_details');
            if (cached) {
              const parsed = JSON.parse(cached);
              const target = parsed.profile || parsed.Profile || parsed;
              if (target && typeof target === 'object') {
                target.photoPrivacy = savedText;
                target.photoPrivacyDisplayName = savedText;
                if (savedId) target.photoPrivacyId = savedId;
                localStorage.setItem('cached_profile_details', JSON.stringify(parsed));
              }
            }
          } catch {}
        }
        showStatus('Picture privacy updated.', 'success');
        toast.success('Picture privacy updated.', { id: 'nq-toast' });
      } else {
        setPrivacy(prevPrivacy);
        const errMsg = res.message || 'Failed to update privacy.';
        showStatus(errMsg, 'error');
        toast.error(errMsg, { id: 'nq-toast' });
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleGoBack = () => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const returnUrl = params.get('returnUrl') || sessionStorage.getItem('gallery_return_url');
      if (returnUrl) {
        sessionStorage.removeItem('gallery_return_url');
        router.push(returnUrl);
        return;
      }
      const last = sessionStorage.getItem('last_browse_page');
      if (last && last !== '/dashboard/gallery') {
        router.push(last);
        return;
      }
      if (window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push('/dashboard/my-profile');
  };

  const activePhoto = photos[selectedIndex] || photos[0] || null;
  const activeImageUrl = activePhoto
    ? getOptimizedImageUrl(activePhoto.photoUrl || activePhoto.PhotoUrl)
    : '';
  const isActiveMain = activePhoto ? Boolean(activePhoto.isMain ?? activePhoto.IsMain) : false;

  const currentPrivacyKey = normalizePrivacyKey(privacy);
  const displayPrivacyLabel =
    privacyOptions.find((o) => normalizePrivacyKey(String(o.value)) === currentPrivacyKey)?.value ||
    privacy;

  const getPrivacyHelper = (val: string) => {
    const key = normalizePrivacyKey(val);
    if (key.includes('premium') || key.includes('vip')) {
      return 'Only paid VIP members can view your clear photos';
    }
    if (key.includes('approve') || key.includes('request') || key.includes('private') || key.includes('protect')) {
      return 'Blurred until you approve a photo access request';
    }
    return 'Visible clearly to all registered Nikah Qubool members';
  };

  return (
    <DesktopAccountShell
      sectionTitle="Photo Album"
      sectionSubtitle="Upload up to 4 clear photos, choose your primary photo, and manage visibility"
    >
      <div className="min-h-screen lg:min-h-0 bg-white lg:bg-transparent font-sans text-slate-900 pb-20 lg:pb-0 lg:pt-0 selection:bg-[#d91b5c] selection:text-white">
        {/* Centered Pure-White Framed Shell on Mobile -> Full Width Workspace Card on Desktop */}
        <div className="w-full max-w-[480px] lg:max-w-none mx-auto min-h-screen sm:min-h-0 bg-white sm:my-5 lg:my-0 sm:rounded-[26px] lg:rounded-2xl sm:border sm:border-rose-100/90 lg:border-slate-200/80 sm:shadow-[0_10px_36px_rgba(226,30,91,0.07)] lg:shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* TOP HEADER BAR (Mobile Only — Design 1 Royal Pearl Studio) */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleGoBack}
                className="w-8.5 h-8.5 rounded-full border border-slate-200/80 flex items-center justify-center text-slate-900 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                aria-label="Go Back"
                title="Go Back"
              >
                <ChevronLeft size={19} className="stroke-[2.4]" />
              </button>
              <h1 className="text-[16px] font-black tracking-tight text-slate-900">
                My Photos
              </h1>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-[#FFF1F5] border border-rose-200/80 text-[#e21e5b] text-[11px] font-extrabold tabular-nums">
              {photos.length} / 4 Photos
            </span>
          </header>

          {/* COMPACT ROYAL PEARL GALLERY WORKSPACE (Same Design 1 + Privacy Style 1 as Flutter App) */}
          <div className="p-3.5 sm:p-5 lg:p-6 space-y-3">
            {/* Emerald AI Selfie Verified Strip + Guidelines Pill */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[14px] bg-emerald-50 border border-emerald-200">
              <div className="inline-flex items-center gap-1.5 min-w-0">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span className="text-[11.5px] font-extrabold text-emerald-900 truncate">
                  AI Selfie Verified Account
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden lg:inline-flex px-2.5 py-0.5 rounded-full bg-[#FFF1F5] border border-rose-200/80 text-[#e21e5b] text-[11px] font-extrabold tabular-nums">
                  {photos.length} / 4 Photos
                </span>
                <button
                  type="button"
                  onClick={() => setGuidelinesOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-rose-50 border border-rose-200 text-[10.5px] font-extrabold text-[#e21e5b] active:scale-95 transition cursor-pointer shrink-0"
                  aria-label="Photo Guidelines"
                >
                  <Info size={11} />
                  <span>Guidelines</span>
                </button>
              </div>
            </div>

            {/* ROYAL PEARL 2x2 STUDIO CARD (#FFFDFB) */}
            <div className="bg-[#FFFDFB] rounded-[24px] p-3.5 sm:p-4 border border-[#FDE4EC] shadow-[0_8px_28px_rgba(226,30,91,0.06)] space-y-4">
              {loading ? (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="aspect-[4/4.4] rounded-[18px] shimmer-luxury border border-slate-100"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const photo = photos[slotIdx];
                    const isMainSlot = slotIdx === 0;
                    const isSlotBusy =
                      uploadingSlot === slotIdx ||
                      (replacingActive && busySlotIndex === slotIdx) ||
                      (busySlotIndex === slotIdx && actionLoading !== null);

                    if (!photo) {
                      return (
                        <label
                          key={`empty-slot-${slotIdx}`}
                          className={`relative aspect-[4/4.4] rounded-[18px] border-[1.5px] border-dashed flex flex-col items-center justify-center gap-1.5 transition-all group ${
                            isMainSlot
                              ? 'border-[#F4A6BE] bg-[#FFF7FA] hover:border-[#e21e5b] hover:bg-[#FFF0F5]'
                              : 'border-slate-300 bg-white hover:border-[#e21e5b] hover:bg-[#FFF7FA]'
                          } ${isBusy ? 'opacity-65 pointer-events-none' : 'cursor-pointer'}`}
                          title={isMainSlot ? 'Upload Main Photo' : 'Add Photo'}
                        >
                          <input
                            type="file"
                            accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                            onChange={(e) => handleFileUpload(e, slotIdx, 'add')}
                            disabled={isBusy}
                            className="hidden"
                          />
                          {isSlotBusy ? (
                            <div className="flex flex-col items-center gap-1.5 px-2 text-center">
                              <Loader2 size={22} className="animate-spin text-[#e21e5b]" />
                              <span className="text-[10px] font-extrabold text-[#e21e5b]">
                                Uploading...
                              </span>
                            </div>
                          ) : (
                            <>
                              <div
                                className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 ${
                                  isMainSlot
                                    ? 'bg-[#e21e5b]/10 text-[#e21e5b]'
                                    : 'bg-slate-100 text-slate-600 group-hover:bg-[#e21e5b]/10 group-hover:text-[#e21e5b]'
                                }`}
                              >
                                <span className="text-xl font-extrabold leading-none">+</span>
                              </div>
                              <span
                                className={`text-[11px] font-extrabold ${
                                  isMainSlot
                                    ? 'text-[#e21e5b]'
                                    : 'text-slate-600 group-hover:text-[#e21e5b]'
                                }`}
                              >
                                {isMainSlot ? 'Main Photo' : 'Add Photo'}
                              </span>
                            </>
                          )}
                        </label>
                      );
                    }

                    const isMain = Boolean(photo.isMain ?? photo.IsMain);
                    const imgUrl = getOptimizedImageUrl(photo.photoUrl || photo.PhotoUrl);

                    return (
                      <div
                        key={`slot-${photo.photoId ?? slotIdx}-${slotIdx}`}
                        className={`relative aspect-[4/4.4] rounded-[18px] overflow-hidden bg-slate-900 ${
                          isMain
                            ? 'border-2 border-[#e21e5b]'
                            : 'border border-rose-200/90'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`Profile photo ${slotIdx + 1}`}
                          className="w-full h-full object-cover object-top"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                          }}
                        />

                        {/* Top-right × Remove Button */}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setSelectedIndex(slotIdx);
                            setConfirmDeleteOpen(true);
                          }}
                          className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-black/65 hover:bg-rose-600 text-white flex items-center justify-center text-xs font-black shadow transition cursor-pointer disabled:opacity-40"
                          title="Delete photo"
                          aria-label="Delete photo"
                        >
                          ×
                        </button>

                        {/* Bottom-left MAIN DP or ★ Make Main */}
                        {isMain ? (
                          <span className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-full bg-[#e21e5b] text-white text-[9px] font-black tracking-wider uppercase shadow">
                            MAIN DP
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSetPrimary(slotIdx)}
                            className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-full bg-slate-900/75 hover:bg-[#e21e5b] text-white text-[9px] font-extrabold shadow transition cursor-pointer disabled:opacity-50"
                          >
                            ★ Make Main
                          </button>
                        )}

                        {/* Bottom-right Change Button */}
                        <label
                          className={`absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-full bg-white/95 hover:bg-rose-50 text-slate-900 hover:text-[#e21e5b] text-[9.5px] font-extrabold shadow transition ${
                            isBusy ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
                          }`}
                        >
                          <input
                            type="file"
                            accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                            onChange={(e) => handleFileUpload(e, slotIdx, 'replace')}
                            disabled={isBusy}
                            className="hidden"
                          />
                          Change
                        </label>

                        {/* Per-Slot Busy Overlay */}
                        {isSlotBusy && (
                          <div className="absolute inset-0 z-20 bg-black/45 backdrop-blur-[1px] flex items-center justify-center">
                            <Loader2 size={22} className="animate-spin text-white" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* PRIVACY STYLE 1 — PEARL MINI-CARDS (3-Column Icon Mini-Cards on 1 Line) */}
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-slate-600">
                    <Lock size={11.5} className="text-[#e21e5b]" />
                    <span>Photo Privacy</span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                    {actionLoading === 'privacy' ? (
                      <Loader2 size={10} className="animate-spin" />
                    ) : (
                      <span>✓ Saved</span>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {privacyOptions.slice(0, 3).map((opt) => {
                    const optVal = String(opt.value);
                    const optKey = normalizePrivacyKey(optVal);
                    const isChecked = optKey === currentPrivacyKey;
                    const iconEmoji =
                      optKey === 'premium' ? '👑' : optKey === 'approved' ? '🔒' : '🌐';

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handlePrivacyChange(optVal)}
                        disabled={actionLoading === 'privacy'}
                        title={optVal}
                        className={`relative rounded-[15px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-60 ${
                          isChecked
                            ? 'bg-[#FFF1F5] border-[1.6px] border-[#e21e5b] shadow-[0_4px_12px_rgba(226,30,91,0.14)]'
                            : 'bg-white border border-slate-200 hover:border-rose-200 hover:bg-rose-50/30'
                        }`}
                      >
                        {isChecked && (
                          <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-[#e21e5b] text-white flex items-center justify-center">
                            <Check size={8.5} strokeWidth={3.5} />
                          </span>
                        )}
                        <span className="text-[15px] leading-none">{iconEmoji}</span>
                        <span
                          className={`text-[9.5px] sm:text-[10.5px] font-extrabold whitespace-nowrap truncate max-w-full ${
                            isChecked ? 'text-[#BE123C]' : 'text-slate-700'
                          }`}
                        >
                          {optVal}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[10.5px] font-semibold text-slate-500 text-center">
                  {getPrivacyHelper(String(displayPrivacyLabel))}
                </p>
              </div>

              {/* INLINE STATUS BANNER */}
              <AnimatePresence>
                {statusBanner && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
                      statusBanner.type === 'success'
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {statusBanner.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
      </div>

      {/* CLEAN DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {confirmDeleteOpen && activePhoto && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="bg-white rounded-2xl max-w-xs w-full p-5 shadow-2xl border border-slate-100 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-50 text-[#d91b5c] flex items-center justify-center shrink-0">
                  <AlertTriangle size={19} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[15px] font-bold text-slate-900">Delete this photo?</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {isActiveMain && photos.length > 1
                      ? 'This is your current profile photo. Deleting it will automatically set your next photo as your profile photo.'
                      : 'This photo will be permanently removed from your gallery.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="py-2.5 px-4 rounded-xl bg-[#d91b5c] hover:bg-[#b8164d] text-white text-xs font-bold cursor-pointer transition inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI PHOTO GUIDELINES & REJECTION MODALS */}
      <PhotoGuidelinesModal open={guidelinesOpen} onClose={() => setGuidelinesOpen(false)} />

      <LiveOvalSelfieScannerModal
        open={gallerySelfieOpen}
        verifying={gallerySelfieVerifying}
        statusText="Matching live selfie with your photo..."
        onCaptureSelfie={handleGallerySelfieCaptured}
        onClose={() => !gallerySelfieVerifying && setGallerySelfieOpen(false)}
      />

      <PhotoRejectedModal
        open={rejectedModal.open}
        photoPreviewUrl={rejectedModal.previewUrl}
        errorCode={rejectedModal.errorCode}
        message={rejectedModal.message}
        onClose={() => setRejectedModal((p) => ({ ...p, open: false }))}
        onChangePhoto={() => setRejectedModal((p) => ({ ...p, open: false }))}
      />
      </div>
    </DesktopAccountShell>
  );
}
