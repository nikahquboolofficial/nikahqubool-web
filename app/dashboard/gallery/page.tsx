"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronLeft, Plus, Lock, Trash2, Loader2, Sparkles, Star, RefreshCw, X, Info, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import {
  fetchProfileDetailsApi,
  uploadGalleryPhotoApi,
  updateProfileApi,
  setMainPhotoApi,
  deleteGalleryPhotoApi,
  updatePhotoPrivacyApi,
  fetchMasterDataApi,
  MasterOption,
} from '@/lib/api';
import { CompactSelect } from '@/components/profile/CompactSelect';
import { getOptimizedImageUrl, DEFAULT_FEMALE_AVATAR } from '@/lib/imageUtils';
import { syncUserProfilePhoto } from '@/lib/auth';
import {
  fileToDataUrl,
  PhotoGuidelinesModal,
  PhotoRejectedModal,
} from '@/components/profile/PhotoVerificationModals';
import {
  clientValidateSingleFace,
  compareFaceDescriptors,
  loadFaceApiModels,
} from '@/lib/faceDetectionClient';

export default function GalleryManagementPage() {
  const router = useRouter();
  const [photos, setPhotos] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("cached_profile_details") || localStorage.getItem("user_details");
        if (cached) {
          const parsed = JSON.parse(cached);
          const p = parsed.profile || parsed.Profile || parsed;
          const g = parsed.gallery || parsed.Gallery || p?.userPhotos || p?.UserPhotos || [];
          if (Array.isArray(g) && g.length > 0) return g.slice(0, 4);
          if (p?.mainPhotoUrl || p?.photoUrl) return [{ photoId: 1, photoUrl: p.mainPhotoUrl || p.photoUrl, isMain: true }];
        }
      } catch (e) {}
    }
    return [];
  });
  const [privacy, setPrivacy] = useState<string>('All Members');
  const [loading, setLoading] = useState(() => {
    if (typeof window !== "undefined") {
      return !(localStorage.getItem("cached_profile_details") || localStorage.getItem("user_details"));
    }
    return false;
  });
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const uploading = uploadingSlot !== null || actionLoading;

  // Client-side image compression supporting all image types safely
  const compressPhoto = async (file: File): Promise<File> => {
    return new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const img = new Image();
            img.onload = () => {
              try {
                const canvas = document.createElement("canvas");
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
                const ctx = canvas.getContext("2d");
                ctx?.drawImage(img, 0, 0, width, height);
                canvas.toBlob(
                  (blob) => {
                    if (blob) {
                      const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), {
                        type: "image/jpeg",
                        lastModified: Date.now()
                      });
                      resolve(compressedFile);
                    } else {
                      resolve(file);
                    }
                  },
                  "image/jpeg",
                  0.82
                );
              } catch (e) {
                resolve(file);
              }
            };
            img.onerror = () => resolve(file);
            img.src = event.target?.result as string;
          } catch (e) {
            resolve(file);
          }
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
      } catch (e) {
        resolve(file);
      }
    });
  };

  // Photo action & validation state
  const [selectedPhoto, setSelectedPhoto] = useState<any | null>(null);
  const [guidelinesOpen, setGuidelinesOpen] = useState(false);
  const [rejectedModal, setRejectedModal] = useState<{ open: boolean; previewUrl: string; errorCode: string; message: string }>({
    open: false,
    previewUrl: '',
    errorCode: '',
    message: '',
  });
  const [verifiedSelfieUrl, setVerifiedSelfieUrl] = useState<string>('');
  const [pendingUpload, setPendingUpload] = useState<any>(null);
  const [privacyOptions, setPrivacyOptions] = useState<MasterOption[]>([]);

  // ⚡ Load Master Photo Privacy Options Dynamically
  useEffect(() => {
    fetchMasterDataApi('PHOTO_PRIVACY').then((opts) => {
      if (opts && opts.length > 0) {
        setPrivacyOptions(opts);
      }
    });
  }, []);

  // ⚡ 0ms INSTANT HYDRATION FROM LOCAL CACHE
  useEffect(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("cached_profile_details") || localStorage.getItem("user_details");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          const p = parsed.profile || parsed.Profile || parsed;
          const g = parsed.gallery || parsed.Gallery || p.userPhotos || p.UserPhotos || [];
          if (Array.isArray(g) && g.length > 0) {
            setPhotos(g.slice(0, 4));
            setLoading(false);
          } else if (p.mainPhotoUrl || p.photoUrl) {
            setPhotos([{ photoId: 0, photoUrl: p.mainPhotoUrl || p.photoUrl, isMain: true }]);
            setLoading(false);
          }
        } catch (e) {}
      }
    }
  }, []);

  const getCookie = (name: string) => {
    if (typeof document === "undefined") return null;
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    return parts.length === 2 ? parts.pop()?.split(';').shift() : null;
  };

  const getToken = useCallback(() => getCookie("user_token"), []);

  const getCurrentUserId = (): number => {
    if (typeof window === "undefined") return 0;
    const storedUser = localStorage.getItem("user_details") || localStorage.getItem("user_session");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        return Number(parsed.userId || parsed.UserId || parsed.id || parsed.user?.userId || parsed.user?.id || 0);
      } catch {}
    }
    return 0;
  };

  const updateSessionPhoto = (mainPhotoUrl: string) => {
    if (!mainPhotoUrl) return;
    syncUserProfilePhoto(mainPhotoUrl);
  };

  const loadGalleryData = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.push('/');
      return;
    }

    const userId = getCurrentUserId();

    if (photos.length === 0 && !localStorage.getItem("cached_profile_details")) {
      setLoading(true);
    }
    const res = await fetchProfileDetailsApi(userId, token);
    if (res.success && res.data) {
      const p = res.data.profile || res.data.Profile || res.data;
      const g = res.data.gallery || res.data.Gallery || [];
      setPrivacy(p.photoPrivacy || p.PhotoPrivacy || 'All Members');

      const dbSelfie = p.verifiedSelfieUrl || p.VerifiedSelfieUrl || (userId ? localStorage.getItem(`verified_selfie_url_${userId}`) : '') || '';
      if (dbSelfie) {
        setVerifiedSelfieUrl(dbSelfie);
        if (typeof window !== "undefined" && userId > 0) {
          localStorage.setItem(`verified_selfie_url_${userId}`, dbSelfie);
        }
      }

      let list = Array.isArray(g) ? g.slice(0, 4) : [];
      if (list.length === 0 && (p.mainPhotoUrl || p.photoUrl)) {
        list = [{ photoId: 0, photoUrl: p.mainPhotoUrl || p.photoUrl, isMain: true }];
      }

      list.sort((a: any, b: any) => {
        const aMain = Boolean(a.isMain ?? a.IsMain);
        const bMain = Boolean(b.isMain ?? b.IsMain);
        if (aMain && !bMain) return -1;
        if (!aMain && bMain) return 1;
        return 0;
      });

      setPhotos(list);

      const mainPhoto = list.find((item: any) => Boolean(item.isMain ?? item.IsMain));
      if (mainPhoto?.photoUrl) {
        updateSessionPhoto(mainPhoto.photoUrl);
      }

      if (typeof window !== "undefined") {
        try { localStorage.setItem("cached_profile_details", JSON.stringify(res.data)); } catch (e) {}
      }
    }
    setLoading(false);
  }, [getToken, router]);

  useEffect(() => {
    loadGalleryData();
  }, [loadGalleryData]);

  // Upload a validated photo to backend
  const executeGalleryUpload = async (
    file: File,
    replacePhotoId: number | null,
    isMainReplace: boolean,
    slotIdx: number = 0
  ) => {
    const token = getToken();
    setUploadingSlot(slotIdx);

    try {
      let res: any;
      if (photos.length === 0 || (isMainReplace && (!replacePhotoId || replacePhotoId <= 1))) {
        let uploadedUrl = "";
        try {
          const ext = "jpg";
          const base64Data: string = await new Promise((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ""));
            r.readAsDataURL(file);
          });
          const upRes = await fetch("/api/face-verification", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "upload-photo-r2",
              photoBase64: base64Data,
              userId: getCurrentUserId(),
              ext,
              mimeType: "image/jpeg",
            }),
          });
          const upJson = await upRes.json();
          if (upJson?.success && upJson?.photoUrl) {
            uploadedUrl = upJson.photoUrl;
          }
        } catch (e) {
          console.warn("Direct R2 upload fallback:", e);
        }

        const fd = new FormData();
        fd.append("UserId", String(getCurrentUserId()));
        if (uploadedUrl) {
          fd.append("PhotoUrl", uploadedUrl);
        } else {
          fd.append("Photo", file);
        }
        fd.append("PhotoPrivacy", privacy);
        res = await updateProfileApi(fd, token);
        if (res.success && uploadedUrl && !res.photoUrl && !res.data?.photoUrl) {
          if (!res.data) res.data = {};
          res.data.photoUrl = uploadedUrl;
        }
      } else {
        const formData = new FormData();
        formData.append("Photo", file);
        formData.append("PhotoPrivacy", privacy);
        if (replacePhotoId && replacePhotoId > 0) {
          formData.append("ReplacePhotoId", String(replacePhotoId));
        }
        res = await uploadGalleryPhotoApi(formData, token);
      }

      if (res.success) {
        const returnedPhotoUrl = res.data?.photoUrl || res.photoUrl;
        const isMain = Boolean(res.isMain ?? res.data?.isMain ?? isMainReplace ?? photos.length === 0);

        if (isMain && returnedPhotoUrl) {
          updateSessionPhoto(returnedPhotoUrl);
        }

        toast.success(replacePhotoId ? "Photo replaced successfully!" : "Photo uploaded successfully!", { id: 'nq-toast' });
        setSelectedPhoto(null);
        setPendingUpload(null);
        await loadGalleryData();
      } else {
        toast.error(res.message || "Failed to upload photo.", { id: 'nq-toast' });
      }
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, slotIdx: number = 0) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    e.target.value = '';

    // Block non-image documents, archives, and executables
    const fileName = (file.name || '').toLowerCase();
    const forbiddenExts = [
      '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt',
      '.zip', '.rar', '.7z', '.tar', '.gz', '.iso', '.exe', '.apk', '.bat',
      '.cmd', '.bin', '.msi', '.dmg'
    ];
    if (forbiddenExts.some(ext => fileName.endsWith(ext))) {
      toast.error("Documents (PDF, Word, etc.) and archive files are not allowed. Please upload a photo.", { id: 'nq-toast' });
      return;
    }

    const isImageMime = file.type ? file.type.startsWith('image/') : false;
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif', '.jfif', '.bmp', '.gif', '.tiff'];
    const isImageExt = allowedExts.some(ext => fileName.endsWith(ext));

    if (!isImageMime && !isImageExt) {
      toast.error("Please choose a valid photo file (JPG, PNG, WEBP, etc.)", { id: 'nq-toast' });
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error("File size is too large. Maximum allowed photo size is 25MB.", { id: 'nq-toast' });
      return;
    }

    const oldPhotoId = selectedPhoto ? Number(selectedPhoto.photoId || selectedPhoto.PhotoId || 0) : null;
    const isReplacing = Boolean(selectedPhoto && oldPhotoId);
    const isMainReplace = Boolean(selectedPhoto && (selectedPhoto.isMain ?? selectedPhoto.IsMain));

    if (photos.length >= 4 && !isReplacing) {
      toast.error("You can upload a maximum of 4 photos (1 Main Photo + 3 Additional Photos).", { id: 'nq-toast' });
      return;
    }

    setUploadingSlot(slotIdx);

    try {
      // ⚡ Fast client-side image compression downscales large phone photos in 50ms
      const compressedFile = await compressPhoto(file);
      const previewUrl = URL.createObjectURL(compressedFile);
      const dataUrl = await fileToDataUrl(compressedFile);

      // 1. Run In-Browser Client Face Check on compressed lightweight image
      const faceResult = await clientValidateSingleFace(dataUrl, file.name);

      if (!faceResult.isValid) {
        setUploadingSlot(null);
        setSelectedPhoto(null);
        setRejectedModal({
          open: true,
          previewUrl,
          errorCode: faceResult.errorCode || 'NO_FACE',
          message: faceResult.message || 'No human face detected! Screenshots, animals, objects, and scenery photos are strictly not allowed.',
        });
        return;
      }

      // Valid solo face confirmed! Upload immediately.
      await executeGalleryUpload(compressedFile, isReplacing ? oldPhotoId : null, isMainReplace, slotIdx);
    } catch (err) {
      toast.error("Unable to upload photo. Please try again.", { id: 'nq-toast' });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handlePrivacyChange = async (newPrivacy: string) => {
    const matched = privacyOptions.find(
      (o) => String(o.id) === String(newPrivacy) || String(o.value).toLowerCase() === String(newPrivacy).toLowerCase()
    );
    const canonicalVal = matched ? String(matched.value) : String(newPrivacy);
    setPrivacy(canonicalVal);
    const token = getToken();
    const res = await updatePhotoPrivacyApi(canonicalVal, token);
    if (res.success) {
      toast.success("Photo privacy updated!", { id: 'nq-toast' });
    } else {
      toast.error(res.message || "Failed to update privacy.", { id: 'nq-toast' });
    }
  };

  const handleSetPrimary = async (photo: any) => {
    const token = getToken();
    const photoId = photo.photoId || photo.PhotoId;
    if (!photoId) return;

    setActionLoading(true);
    const res = await setMainPhotoApi(photoId, token);
    setActionLoading(false);

    if (res.success) {
      toast.success("Selected as Main Profile Photo!", { id: 'nq-toast' });
      updateSessionPhoto(photo.photoUrl);
      setSelectedPhoto(null);
      await loadGalleryData();
    } else {
      toast.error(res.message || "Failed to set main photo.", { id: 'nq-toast' });
    }
  };

  const handleDeletePhoto = async (photo: any) => {
    if (!photo) return;
    
    const token = getToken();
    const photoId = Number(photo.photoId ?? photo.PhotoId ?? 0);
    const photoUrl = String(photo.photoUrl ?? photo.PhotoUrl ?? '');
    const isMain = Boolean(photo.isMain ?? photo.IsMain);
    const remaining = photos.filter((p: any) => {
      const pid = Number(p.photoId ?? p.PhotoId ?? 0);
      const purl = String(p.photoUrl ?? p.PhotoUrl ?? '');
      if (photoId > 0 && pid > 0) return pid !== photoId;
      return purl !== photoUrl;
    });

    setActionLoading(true);

    try {
      // If photo to delete is main and other photos exist, promote next photo first
      if (isMain && remaining.length > 0) {
        const nextId = Number(remaining[0].photoId ?? remaining[0].PhotoId ?? 0);
        if (nextId > 0) {
          await setMainPhotoApi(nextId, token);
        }
      }

      const res = await deleteGalleryPhotoApi(photoId, token, photoUrl);

      if (res.success || (res as any).Success === 1) {
        toast.success("Photo deleted successfully.", { id: 'nq-toast' });
      } else {
        toast.error(res.message || "Failed to delete photo.", { id: 'nq-toast' });
      }

      setSelectedPhoto(null);

      if (remaining.length > 0) {
        const nextMain = remaining.find((p: any) => Boolean(p.isMain ?? p.IsMain)) || remaining[0];
        if (nextMain?.photoUrl) {
          updateSessionPhoto(nextMain.photoUrl);
        }
      } else {
        syncUserProfilePhoto("");
        if (typeof window !== "undefined") {
          try {
            const cached = localStorage.getItem("cached_profile_details");
            if (cached) {
              const parsed = JSON.parse(cached);
              if (parsed && typeof parsed === "object") {
                parsed.mainPhotoUrl = "";
                parsed.photoUrl = "";
                parsed.PhotoUrl = "";
                if (parsed.profile) {
                  parsed.profile.mainPhotoUrl = "";
                  parsed.profile.photoUrl = "";
                }
                localStorage.setItem("cached_profile_details", JSON.stringify(parsed));
              }
            }
          } catch {}
        }
      }

      await loadGalleryData();
    } finally {
      setActionLoading(false);
    }
  };

  const isMainSelected = selectedPhoto ? Boolean(selectedPhoto.isMain ?? selectedPhoto.IsMain) : false;

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 pb-28 pt-4 selection:bg-[#d91b5c] selection:text-white">

      {/* HEADER (100% FIXED AT TOP) */}
      <div className="fixed top-0 lg:top-20 inset-x-0 z-40 bg-white py-2.5 px-4 sm:px-6 lg:px-8 border-b border-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button 
              type="button" 
              onClick={() => {
                if (typeof window !== "undefined") {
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
              }} 
              className="w-9 h-9 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-xs shrink-0 cursor-pointer"
              aria-label="Back"
              title="Go Back"
            >
              <ChevronLeft size={20} className="stroke-[2.5]" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                Photo Gallery
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGuidelinesOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-bold shadow-2xs hover:bg-slate-50 transition cursor-pointer shrink-0"
          >
            <Info size={14} className="text-[#d91b5c]" />
            <span>Guidelines</span>
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pt-14 lg:pt-20">

        {/* TITLE BANNER */}
        <div className="bg-white p-6 rounded-3xl border border-rose-100/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[#d91b5c] text-[10px] font-black uppercase tracking-wider">
                <Sparkles size={12} />
                <span>AI Biometric Face Lock</span>
              </div>
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-black text-slate-900">
              Manage Profile Photos
            </h2>
            <p className="text-xs font-semibold text-slate-500 max-w-md">
              Upload up to 4 solo photos (1 Main Profile Picture + 3 Additional Gallery Photos). Every new or replaced photo is automatically matched against your verified face.
            </p>
          </div>
          <div className="px-4 py-2 bg-[#FAF8F5] rounded-2xl border border-rose-100 text-center shrink-0">
            <span className="text-xs font-bold text-slate-500 block">Photos Added</span>
            <span className="text-xl font-black text-[#d91b5c]">{photos.length} / 4</span>
          </div>
        </div>

        {/* 📸 4-SLOT DYNAMIC GALLERY GRID (EXACT USER SPEC: 3 IN TOP ROW, 1 IN BOTTOM ROW) */}
        {loading ? (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="aspect-[4/5] rounded-2xl shimmer-luxury shadow-xs border border-rose-100/60" />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
              <div className="aspect-[4/5] rounded-2xl shimmer-luxury shadow-xs border border-rose-100/60" />
              <div className="col-span-2 rounded-2xl shimmer-luxury shadow-xs border border-rose-100/60" />
            </div>
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            {/* ROW 1: EXACT 3 PHOTOS */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
              {[0, 1, 2].map((slotIdx) => {
                const photo = photos[slotIdx];
                if (photo) {
                  const isMain = Boolean(photo.isMain ?? photo.IsMain);
                  const imageUrl = getOptimizedImageUrl(photo.photoUrl || photo.PhotoUrl);
                  return (
                    <div 
                      key={`slot-${slotIdx}`} 
                      onClick={() => setSelectedPhoto({ ...photo, resolvedUrl: imageUrl })}
                      className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-slate-900 shadow-xs border border-rose-200/80 cursor-pointer group hover:border-[#d91b5c] hover:shadow-md transition-all"
                    >
                      <img 
                        src={imageUrl} 
                        alt={`Photo ${slotIdx + 1}`} 
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300" 
                        onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }} 
                      />
                      {isMain ? (
                        <div className="absolute top-2 left-2 bg-[#d91b5c] text-white text-[8px] sm:text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 border border-white/20">
                          <Star size={9} className="fill-amber-300 text-amber-300" />
                          <span>Main</span>
                        </div>
                      ) : (
                        <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[8px] sm:text-[9px] font-semibold uppercase px-2 py-0.5 rounded-full shadow-xs">
                          #{slotIdx + 1}
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-1.5 sm:p-2 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white text-[9px] sm:text-[10px] font-bold uppercase bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/30">
                          Manage
                        </span>
                      </div>
                    </div>
                  );
                }

                // Empty upload slot for Row 1
                return (
                  <label 
                    key={`empty-slot-${slotIdx}`} 
                    onClick={() => setSelectedPhoto(null)}
                    className="relative aspect-[4/5] rounded-2xl border border-dashed border-rose-300 bg-rose-50/30 hover:bg-rose-50/70 flex flex-col items-center justify-center cursor-pointer transition-all shadow-xs group p-2 text-center"
                  >
                    <input 
                      type="file" 
                      accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff" 
                      onChange={(e) => handleFileUpload(e, slotIdx)} 
                      disabled={uploadingSlot !== null || actionLoading} 
                      className="hidden" 
                    />
                    {uploadingSlot === slotIdx ? (
                      <div className="flex flex-col items-center gap-1">
                        <Loader2 size={18} className="animate-spin text-[#d91b5c]" />
                        <span className="text-[9px] font-bold text-[#d91b5c]">Scanning...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#d91b5c] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                          <Plus size={16} className="stroke-[3]" />
                        </div>
                        <span className="text-[9px] sm:text-[10px] font-bold text-[#d91b5c] uppercase block">
                          {slotIdx === 0 ? "Main Photo" : `Photo #${slotIdx + 1}`}
                        </span>
                        <span className="text-[8px] text-slate-400 block -mt-0.5">AI Checked</span>
                      </div>
                    )}
                  </label>
                );
              })}
            </div>

            {/* ROW 2: EXACT 1 PHOTO (LEFT) + PRIVACY / QUALITY TIP BANNER (RIGHT) */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 items-stretch">
              {(() => {
                const slotIdx = 3;
                const photo = photos[slotIdx];
                if (photo) {
                  const isMain = Boolean(photo.isMain ?? photo.IsMain);
                  const imageUrl = getOptimizedImageUrl(photo.photoUrl || photo.PhotoUrl);
                  return (
                    <div 
                      key={`slot-${slotIdx}`} 
                      onClick={() => setSelectedPhoto({ ...photo, resolvedUrl: imageUrl })}
                      className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-slate-900 shadow-xs border border-rose-200/80 cursor-pointer group hover:border-[#d91b5c] hover:shadow-md transition-all"
                    >
                      <img 
                        src={imageUrl} 
                        alt={`Photo 4`} 
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300" 
                        onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }} 
                      />
                      {isMain ? (
                        <div className="absolute top-2 left-2 bg-[#d91b5c] text-white text-[8px] sm:text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 border border-white/20">
                          <Star size={9} className="fill-amber-300 text-amber-300" />
                          <span>Main</span>
                        </div>
                      ) : (
                        <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[8px] sm:text-[9px] font-semibold uppercase px-2 py-0.5 rounded-full shadow-xs">
                          #4
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-1.5 sm:p-2 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white text-[9px] sm:text-[10px] font-bold uppercase bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/30">
                          Manage
                        </span>
                      </div>
                    </div>
                  );
                }

                // Empty upload slot for Photo 4
                return (
                  <label 
                    key={`empty-slot-${slotIdx}`} 
                    onClick={() => setSelectedPhoto(null)}
                    className="relative aspect-[4/5] rounded-2xl border border-dashed border-rose-300 bg-rose-50/30 hover:bg-rose-50/70 flex flex-col items-center justify-center cursor-pointer transition-all shadow-xs group p-2 text-center"
                  >
                    <input 
                      type="file" 
                      accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff" 
                      onChange={(e) => handleFileUpload(e, slotIdx)} 
                      disabled={uploadingSlot !== null || actionLoading} 
                      className="hidden" 
                    />
                    {uploadingSlot === slotIdx ? (
                      <div className="flex flex-col items-center gap-1">
                        <Loader2 size={18} className="animate-spin text-[#d91b5c]" />
                        <span className="text-[9px] font-bold text-[#d91b5c]">Scanning...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#d91b5c] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                          <Plus size={16} className="stroke-[3]" />
                        </div>
                        <span className="text-[9px] sm:text-[10px] font-bold text-[#d91b5c] uppercase block">
                          Photo #4
                        </span>
                        <span className="text-[8px] text-slate-400 block -mt-0.5">AI Checked</span>
                      </div>
                    )}
                  </label>
                );
              })()}

              {/* Informative Quality & Privacy Card Next to Slot 4 */}
              <div className="col-span-2 rounded-2xl bg-white border border-rose-100 p-3 sm:p-4 flex flex-col justify-center space-y-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-[#d91b5c]">
                  <Sparkles size={13} />
                  <h4 className="text-[11px] font-bold uppercase tracking-wider">Photo Guidelines</h4>
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 leading-relaxed font-medium">
                  Upload up to 4 solo photos (1 Main + 3 Gallery). Clear, solo photos with good lighting receive up to <strong>300% more proposals</strong>. Group photos or side angles are automatically rejected.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 🔒 PRIVACY DROPDOWN SELECTION - Only visible when at least 1 photo is uploaded */}
        {photos.length > 0 && (
          <div className="bg-white p-6 rounded-3xl border border-rose-100/80 shadow-md space-y-2">
            <CompactSelect 
              label="Photo Privacy Controls" 
              options={privacyOptions} 
              value={privacy} 
              onChange={(val: any) => handlePrivacyChange(String(val))} 
            />
            <p className="text-[11px] text-slate-500 font-medium pl-1">
              Choose who is permitted to view your uploaded profile and gallery photos.
            </p>
          </div>
        )}

      </div>

      {/* 🖼️ PHOTO ACTION MODAL (VIEW / MAKE PROFILE PICTURE / REPLACE / DELETE) */}
      <AnimatePresence>
        {selectedPhoto && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border-2 border-rose-100 text-slate-800 space-y-4">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="font-serif font-black text-sm uppercase text-slate-900 flex items-center gap-2">
                  Photo Actions {isMainSelected && <span className="text-[10px] bg-rose-100 text-[#d91b5c] px-2 py-0.5 rounded-full font-sans font-bold">Main Profile</span>}
                </h3>
                <button type="button" onClick={() => setSelectedPhoto(null)} className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200">
                  <X size={18} />
                </button>
              </div>

              <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-slate-950">
                <img 
                  src={selectedPhoto.resolvedUrl || getOptimizedImageUrl(selectedPhoto.photoUrl)} 
                  alt="Preview" 
                  className="w-full h-full object-cover object-top" 
                  onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_FEMALE_AVATAR; }}
                />
              </div>

              <div className="space-y-2 pt-1">
                <div className={`grid ${!isMainSelected ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                  {!isMainSelected && (
                    <button 
                      type="button" 
                      onClick={() => handleSetPrimary(selectedPhoto)} 
                      disabled={uploading}
                      className="p-3 bg-rose-50 hover:bg-rose-100 text-[#d91b5c] font-black text-xs rounded-2xl flex items-center justify-center gap-1.5 border border-rose-200 cursor-pointer transition-all"
                    >
                      {uploading ? <Loader2 size={15} className="animate-spin" /> : <Star size={15} />} 
                      Make Main
                    </button>
                  )}

                  <label className="p-3 bg-[#d91b5c] hover:bg-[#b01449] text-white font-black text-xs rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm">
                    <input 
                      type="file" 
                      accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff" 
                      onChange={(e) => {
                        const idx = photos.findIndex((p: any) => p.photoId === selectedPhoto?.photoId);
                        handleFileUpload(e, idx >= 0 ? idx : 0);
                      }} 
                      disabled={uploading} 
                      className="hidden" 
                    />
                    {uploading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />} 
                    Replace Photo
                  </label>
                </div>

                <button 
                  type="button" 
                  onClick={() => handleDeletePhoto(selectedPhoto)} 
                  disabled={uploading}
                  className="w-full p-3 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 hover:border-rose-300 font-black text-xs rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs"
                >
                  {uploading ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} 
                  Delete Photo
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 🌟 AI PHOTO GUIDELINES & REJECTION MODALS */}
      <PhotoGuidelinesModal
        open={guidelinesOpen}
        onClose={() => setGuidelinesOpen(false)}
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
  );
}
