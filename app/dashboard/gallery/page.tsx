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

    if (file.size > 50 * 1024 * 1024) {
      toast.error('File size is too large. Maximum allowed photo size is 50MB.', { id: 'nq-toast' });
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
          {/* TOP HEADER BAR (Mobile Only — Compact Gallery Header) */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-3.5 py-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={handleGoBack}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-900 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
              aria-label="Go Back"
              title="Go Back"
            >
              <ChevronLeft size={21} className="stroke-[2.2]" />
            </button>
            <h1 className="text-[15.5px] font-extrabold tracking-tight text-slate-900">
              Gallery
            </h1>
            <div className="w-8" />
          </header>

          {/* COMPACT SINGLE-SCREEN GALLERY WORKSPACE (Matches Mobile & Web 100%) */}
          <div className="px-4 py-3 sm:p-5 space-y-2.5">
            {/* Picture Privacy Top Line + Info Icon */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12.5px] min-w-0">
                <span className="text-slate-500 font-medium">Picture Privacy:</span>
                <span className="text-[#e21e5b] font-extrabold truncate">{displayPrivacyLabel}</span>
                <button
                  type="button"
                  onClick={() => setGuidelinesOpen(true)}
                  className="w-4 h-4 rounded-full bg-[#e21e5b] text-white flex items-center justify-center shrink-0 hover:opacity-90 cursor-pointer"
                  aria-label="Photo Guidelines"
                  title="Photo Guidelines"
                >
                  <Info size={10} strokeWidth={3} />
                </button>
              </div>
              {actionLoading === 'privacy' && (
                <Loader2 size={13} className="animate-spin text-[#e21e5b] shrink-0" />
              )}
            </div>

            {/* COMPACT MAIN PHOTO PREVIEW (Fits mobile screen without scrolling!) */}
            {loading ? (
              <div className="w-full h-[230px] sm:h-[265px] rounded-2xl shimmer-luxury border border-slate-100" />
            ) : activePhoto ? (
              <div className="relative w-full h-[230px] sm:h-[265px] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-xs">
                <img
                  src={activeImageUrl}
                  alt="Selected profile photo"
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                  }}
                />

                {/* Top-Left Approved Pill */}
                <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-white/95 text-emerald-700 text-[11px] font-extrabold shadow-xs">
                  Approved
                </span>

                {/* Bottom-Right Change Photo Button */}
                <label
                  className={`absolute bottom-2.5 right-2.5 z-10 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white text-[11.5px] font-bold shadow transition ${
                    isBusy ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
                  }`}
                >
                  <input
                    type="file"
                    accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                    onChange={(e) => handleFileUpload(e, selectedIndex, 'replace')}
                    disabled={isBusy}
                    className="hidden"
                  />
                  Change photo
                </label>

                {(replacingActive || (busySlotIndex === selectedIndex && actionLoading !== null)) && (
                  <div className="absolute inset-0 z-20 bg-black/45 backdrop-blur-[1px] flex items-center justify-center">
                    <Loader2 size={24} className="animate-spin text-white" />
                  </div>
                )}
              </div>
            ) : (
              <label
                className={`w-full h-[220px] sm:h-[250px] rounded-2xl border-[1.5px] border-dashed border-[#F4A6BE] bg-[#FFF7FA] hover:border-[#e21e5b] flex flex-col items-center justify-center gap-2 transition ${
                  isBusy ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                }`}
              >
                <input
                  type="file"
                  accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                  onChange={(e) => handleFileUpload(e, 0, 'add')}
                  disabled={isBusy}
                  className="hidden"
                />
                {uploadingSlot === 0 ? (
                  <Loader2 size={26} className="animate-spin text-[#e21e5b]" />
                ) : (
                  <>
                    <div className="w-11 h-11 rounded-full bg-[#e21e5b]/10 text-[#e21e5b] flex items-center justify-center">
                      <CameraPlusIcon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-extrabold text-[#e21e5b]">Upload Profile Photo</span>
                  </>
                )}
              </label>
            )}

            {/* 4-SLOT THUMBNAIL STRIP */}
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((slotIdx) => {
                const photo = photos[slotIdx];
                const isSlotBusy =
                  uploadingSlot === slotIdx ||
                  (replacingActive && busySlotIndex === slotIdx) ||
                  (busySlotIndex === slotIdx && actionLoading !== null);

                if (!photo) {
                  return (
                    <label
                      key={`empty-thumb-${slotIdx}`}
                      className={`relative aspect-square rounded-xl border border-dashed border-[#F4A6BE] bg-[#FFF8FA] hover:border-[#e21e5b] flex items-center justify-center transition ${
                        isBusy ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                      }`}
                      title="Add Photo"
                    >
                      <input
                        type="file"
                        accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                        onChange={(e) => handleFileUpload(e, slotIdx, 'add')}
                        disabled={isBusy}
                        className="hidden"
                      />
                      {isSlotBusy ? (
                        <Loader2 size={18} className="animate-spin text-[#e21e5b]" />
                      ) : (
                        <CameraPlusIcon className="w-5 h-5 text-[#e21e5b]" />
                      )}
                    </label>
                  );
                }

                const isMain = Boolean(photo.isMain ?? photo.IsMain);
                const isSelected = slotIdx === selectedIndex;
                const imgUrl = getOptimizedImageUrl(photo.photoUrl || photo.PhotoUrl);

                return (
                  <button
                    key={`thumb-${photo.photoId ?? slotIdx}-${slotIdx}`}
                    type="button"
                    onClick={() => setSelectedIndex(slotIdx)}
                    className={`relative aspect-square rounded-xl overflow-hidden bg-slate-900 transition cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-[#e21e5b] ring-offset-1'
                        : 'border border-slate-200 opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumbnail ${slotIdx + 1}`}
                      className="w-full h-full object-cover object-top"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                      }}
                    />
                    {isMain && (
                      <span className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[9.5px] font-bold py-0.5 text-center">
                        Profile
                      </span>
                    )}
                    {isSlotBusy && (
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        <Loader2 size={16} className="animate-spin text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* ACTION BUTTONS ROW: Set as profile photo + Delete */}
            {activePhoto && (
              <div className="flex items-center justify-end gap-2 pt-0.5">
                {!isActiveMain && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSetPrimary(selectedIndex)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#FFF0F5] hover:bg-[#FFE4ED] text-[#e21e5b] text-[12px] font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    {actionLoading === 'primary' ? 'Updating...' : 'Set as profile photo'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#FFF5F7] hover:bg-rose-100 text-[#be123c] text-[12px] font-bold transition cursor-pointer disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            )}

            {/* INLINE OPEN SELECT PICTURE PRIVACY LIST (Exact DB Master Option Names!) */}
            <div className="pt-2 border-t border-slate-100">
              <h2 className="text-[14px] font-extrabold text-slate-900 leading-tight">
                Select Picture Privacy
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5 mb-1.5">
                Choose who can see your photos
              </p>

              <div className="divide-y divide-slate-100">
                {privacyOptions.slice(0, 3).map((opt) => {
                  const optVal = String(opt.value);
                  const optKey = normalizePrivacyKey(optVal);
                  const isChecked = optKey === currentPrivacyKey;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePrivacyChange(optVal)}
                      disabled={actionLoading === 'privacy'}
                      className="w-full py-2.5 flex items-center justify-between text-left hover:bg-rose-50/30 transition cursor-pointer disabled:opacity-60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                        <span className={`text-[13px] truncate ${isChecked ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                          {optVal}
                        </span>
                      </div>
                      <span
                        className={`w-[18px] h-[18px] rounded-[4px] flex items-center justify-center transition shrink-0 ${
                          isChecked
                            ? 'bg-[#e21e5b] border border-[#e21e5b] text-white'
                            : 'bg-white border border-slate-300'
                        }`}
                      >
                        {isChecked && <Check size={12} strokeWidth={3.2} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* INLINE STATUS BANNER */}
            <AnimatePresence>
              {statusBanner && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold border ${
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
