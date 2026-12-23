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

    const targetPhoto = mode === 'replace' ? photos[selectedIndex] : null;
    const oldPhotoId = targetPhoto ? Number(targetPhoto.photoId ?? targetPhoto.PhotoId ?? 0) : null;
    const isMainReplace = Boolean(targetPhoto && (targetPhoto.isMain ?? targetPhoto.IsMain));

    if (mode === 'add' && photos.length >= 4) {
      toast.error('You can upload a maximum of 4 photos.', { id: 'nq-toast' });
      return;
    }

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
    }
  };

  // Set currently selected photo as Profile Photo
  const handleSetPrimary = async () => {
    const activePhoto = photos[selectedIndex];
    if (!activePhoto) return;

    const token = getToken();
    const photoId = Number(activePhoto.photoId ?? activePhoto.PhotoId ?? 0);
    if (!photoId) return;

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
          {/* TOP HEADER BAR (Mobile Only) */}
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleGoBack}
                className="w-9 h-9 rounded-full border border-slate-200/80 flex items-center justify-center text-slate-800 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                aria-label="Go Back"
                title="Go Back"
              >
                <ChevronLeft size={20} className="stroke-[2.3]" />
              </button>
              <h1 className="text-[16px] font-extrabold tracking-tight text-slate-900">
                Photo Album
              </h1>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-[#FFF1F5] text-[#d91b5c] text-[11px] font-extrabold tabular-nums">
              {photos.length} / 4 Photos
            </span>
          </header>

          {/* VISIBILITY & GUIDELINES TOP STRIP */}
          <div className="px-4 lg:px-6 pt-3.5 lg:pt-4 pb-2.5 lg:pb-3.5 lg:border-b lg:border-slate-100 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 min-w-0">
              <Lock size={13} className="text-[#d91b5c] shrink-0" />
              <span className="text-xs font-medium text-slate-500 shrink-0">Visibility:</span>
              <span className="text-xs font-bold text-slate-900 truncate">{displayPrivacyLabel}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden lg:inline-flex px-2.5 py-1 rounded-full bg-[#FFF1F5] text-[#d91b5c] text-[11px] font-extrabold tabular-nums">
                {photos.length} / 4 Photos
              </span>
              <button
                type="button"
                onClick={() => setGuidelinesOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200/80 hover:border-rose-200 text-[11px] font-bold text-slate-600 hover:text-[#d91b5c] active:scale-95 transition cursor-pointer shrink-0"
                aria-label="Photo Guidelines and Privacy Info"
              >
                <Info size={12} />
                <span>Guidelines</span>
              </button>
            </div>
          </div>

          <div className="lg:grid lg:grid-cols-12 lg:gap-7 lg:p-6">
            {/* MAIN GALLERY CONTENT */}
            <div className="px-4 lg:px-0 lg:col-span-6">
          {loading ? (
            <div className="space-y-3">
              <div className="w-full aspect-[4/4.3] rounded-[24px] shimmer-luxury border border-slate-100" />
              <div className="grid grid-cols-4 gap-2.5">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-2xl shimmer-luxury border border-slate-100"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* LARGE SELECTED PHOTO HERO STAGE */}
              {activePhoto ? (
                <div className="relative w-full aspect-[4/4.3] rounded-[24px] overflow-hidden bg-slate-100 shadow-[0_8px_28px_rgba(226,30,91,0.10)] border-2 border-rose-200/80">
                  <img
                    key={activeImageUrl}
                    src={activeImageUrl}
                    alt="Selected profile photo"
                    className="w-full h-full object-cover object-top"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                    }}
                  />

                  {/* Top-left Verified / Primary Status Pill */}
                  <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full shadow-sm border border-white/60 inline-flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                    <span className="text-[11px] font-bold text-slate-800 leading-none">
                      {isActiveMain ? 'Primary Photo • Approved' : 'Approved'}
                    </span>
                  </div>

                  {/* Bottom Frosted Gradient Caption + Replace Photo Pill */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent pt-10 pb-3.5 px-3.5 flex items-end justify-between gap-2">
                    <div className="text-white">
                      <span className="text-[11px] font-bold text-white/90 block leading-tight">
                        Photo {selectedIndex + 1} of {photos.length}
                      </span>
                      <span className="text-[10px] text-white/70 font-medium block">
                        {isActiveMain ? 'Shown as your main display picture' : 'Visible in your photo album'}
                      </span>
                    </div>

                    <label
                      className={`bg-white hover:bg-rose-50 text-slate-900 hover:text-[#d91b5c] text-xs font-bold px-3.5 py-2 rounded-full shadow-md transition-all inline-flex items-center gap-1.5 active:scale-95 shrink-0 ${
                        isBusy ? 'opacity-70 pointer-events-none' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                        onChange={(e) => handleFileUpload(e, selectedIndex, 'replace')}
                        disabled={isBusy}
                        className="hidden"
                      />
                      {replacingActive ? (
                        <>
                          <Loader2 size={13} className="animate-spin text-[#d91b5c]" />
                          <span>Updating...</span>
                        </>
                      ) : (
                        <>
                          <Camera size={13} className="text-[#d91b5c]" />
                          <span>Replace</span>
                        </>
                      )}
                    </label>
                  </div>

                  {/* Full-card Busy Overlay while Setting Main / Deleting / Replacing */}
                  {(replacingActive || actionLoading === 'primary' || actionLoading === 'delete') && (
                    <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px] flex items-center justify-center">
                      <div className="bg-white/95 px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold text-slate-800">
                        <Loader2 size={15} className="animate-spin text-[#d91b5c]" />
                        <span>
                          {actionLoading === 'delete'
                            ? 'Removing photo...'
                            : actionLoading === 'primary'
                              ? 'Updating primary photo...'
                              : 'Validating & uploading...'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Empty Hero Upload Card when 0 photos exist */
                <label className="relative w-full aspect-[4/4.3] rounded-[24px] border-2 border-dashed border-rose-200 bg-rose-50/25 hover:bg-rose-50/50 flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all group">
                  <input
                    type="file"
                    accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                    onChange={(e) => handleFileUpload(e, 0, 'add')}
                    disabled={isBusy}
                    className="hidden"
                  />
                  {uploadingSlot === 0 ? (
                    <div className="flex flex-col items-center gap-2.5">
                      <Loader2 size={32} className="animate-spin text-[#d91b5c]" />
                      <span className="text-sm font-bold text-[#d91b5c]">
                        Scanning & uploading...
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 max-w-[240px]">
                      <div className="w-16 h-16 rounded-2xl bg-rose-100/80 text-[#d91b5c] flex items-center justify-center group-hover:scale-105 transition-transform">
                        <CameraPlusIcon className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[15px] font-bold text-slate-900">
                          Add your profile photo
                        </p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Upload up to 4 clear solo photos to receive better family responses.
                        </p>
                      </div>
                      <span className="mt-1 px-5 py-2.5 rounded-full bg-[#d91b5c] text-white text-xs font-bold shadow-sm">
                        Choose Photo
                      </span>
                    </div>
                  )}
                </label>
              )}

              {/* 4-SLOT HORIZONTAL FILMSTRIP */}
              <div className="grid grid-cols-4 gap-2.5 mt-3.5">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const photo = photos[slotIdx];
                  if (photo) {
                    const isMain = Boolean(photo.isMain ?? photo.IsMain);
                    const isSelected = slotIdx === selectedIndex;
                    const thumbUrl = getOptimizedImageUrl(photo.photoUrl || photo.PhotoUrl);

                    return (
                      <button
                        key={`thumb-${photo.photoId ?? slotIdx}-${slotIdx}`}
                        type="button"
                        onClick={() => setSelectedIndex(slotIdx)}
                        className={`relative aspect-square rounded-2xl overflow-hidden bg-slate-100 cursor-pointer transition-all focus:outline-none ${
                          isSelected
                            ? 'ring-2 ring-[#d91b5c] ring-offset-2 shadow-sm'
                            : 'border border-slate-200/90 opacity-85 hover:opacity-100'
                        }`}
                        aria-label={`Select photo ${slotIdx + 1}${isMain ? ' (Primary DP)' : ''}`}
                      >
                        <img
                          src={thumbUrl}
                          alt={`Gallery photo ${slotIdx + 1}`}
                          className="w-full h-full object-cover object-top"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR;
                          }}
                        />
                        {isMain && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#d91b5c] text-white text-[9px] font-black uppercase tracking-wider shadow-xs">
                            DP
                          </span>
                        )}
                      </button>
                    );
                  }

                  // Empty Slot: Crisp Rose-Dashed Add Slot
                  return (
                    <label
                      key={`empty-slot-${slotIdx}`}
                      className={`relative aspect-square rounded-2xl border-[1.5px] border-dashed border-rose-300 hover:border-[#d91b5c] bg-[#FFF8FA] hover:bg-[#FFF0F5] flex flex-col items-center justify-center gap-1 transition-all group ${
                        isBusy ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                      }`}
                      title="Upload photo"
                    >
                      <input
                        type="file"
                        accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                        onChange={(e) => handleFileUpload(e, slotIdx, 'add')}
                        disabled={isBusy}
                        className="hidden"
                      />
                      {uploadingSlot === slotIdx ? (
                        <Loader2 size={18} className="animate-spin text-[#d91b5c]" />
                      ) : (
                        <>
                          <CameraPlusIcon className="w-[21px] h-[21px] text-[#d91b5c] group-hover:scale-110 transition-transform" />
                          <span className="text-[10px] font-bold text-[#d91b5c]/80 group-hover:text-[#d91b5c]">
                            Add
                          </span>
                        </>
                      )}
                    </label>
                  );
                })}
              </div>

              {/* CONTEXTUAL ACTION BAR FOR CURRENTLY SELECTED PHOTO */}
              {activePhoto && (
                <div className="mt-4 flex items-center justify-between gap-2.5">
                  {!isActiveMain ? (
                    <button
                      type="button"
                      onClick={handleSetPrimary}
                      disabled={isBusy}
                      className="flex-1 py-2.5 px-4 rounded-full bg-[#d91b5c] hover:bg-[#b8164d] text-white text-xs font-bold transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      {actionLoading === 'primary' ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Sparkles size={13} />
                      )}
                      <span>Make Profile Photo</span>
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                      <Check size={13} className="text-emerald-600 stroke-[3]" />
                      <span>Active Display Picture</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    disabled={isBusy}
                    className="py-2 px-4 rounded-full border border-rose-200 bg-[#FFF1F5] hover:bg-[#FFE3EC] text-[#d91b5c] text-xs font-bold transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    {actionLoading === 'delete' ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Trash2 size={13} />
                    )}
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* SOFT ROSE-TINTED SECTION DIVIDER (Mobile Only) */}
        <div className="lg:hidden h-[6px] bg-rose-50/80 border-y border-rose-100/70 my-5" />

        {/* INLINE PHOTO VISIBILITY CONTROL (CLEAN RADIO LIST) */}
        <section className="px-4 pb-8 lg:px-0 lg:pb-0 lg:col-span-6 lg:border-l lg:border-slate-100 lg:pl-7">
          <div className="mb-3">
            <h2 className="text-[15px] font-extrabold text-slate-900 tracking-tight">
              Who Can View Your Photos
            </h2>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Applies instantly across search, matches &amp; profile views
            </p>
          </div>

          <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
            {privacyOptions.map((opt) => {
              const optKey = normalizePrivacyKey(String(opt.value));
              const isChecked = optKey === currentPrivacyKey;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePrivacyChange(String(opt.value))}
                  disabled={actionLoading === 'privacy'}
                  className="w-full py-3.5 px-1 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <span
                      className={`text-[13.5px] block truncate ${
                        isChecked ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                      }`}
                    >
                      {opt.value}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium block mt-0.5 leading-snug">
                      {getPrivacyHelper(String(opt.value))}
                    </span>
                  </div>

                  {/* Clean Circular Rose Radio Selector */}
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      isChecked
                        ? 'border-[#d91b5c] bg-[#d91b5c]'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isChecked && <span className="w-2 h-2 rounded-full bg-white" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* INLINE STATUS BANNER */}
          <AnimatePresence>
            {statusBanner && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className={`mt-4 rounded-xl px-4 py-3 text-xs font-semibold border ${
                  statusBanner.type === 'success'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {statusBanner.text}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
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
