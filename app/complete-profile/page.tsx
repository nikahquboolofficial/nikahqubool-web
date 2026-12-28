"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { convertHeicIfNeeded } from '@/lib/heicConvert';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Sparkles, ChevronRight, Loader2, ArrowLeft, Check, Search, 
  Camera, Lock, CheckCircle2, Calendar, Shield, ChevronDown,
  User, Mail, Users, Plus, Info, X, MapPin
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast, Toaster } from 'sonner';
import { fetchMasterDataApi, fetchMasterBundleApi, getCachedMasterOptions, fetchStatesByCountryApi, fetchCitiesApi, updateProfileApi, uploadGalleryPhotoApi, fetchProfileDetailsApi, checkEmailAvailabilityApi, verifySelfieFaceMatchApi, handleSilentSessionExpiry, MasterOption } from '@/lib/api';
import { ALLOWED_COUNTRIES } from '@/lib/countriesData';
import { generateHeightLabels, MIN_MALE_AGE, MIN_FEMALE_AGE } from '@/lib/utils/ageHeightRules';
import { getAuthToken, syncUserProfilePhoto } from '@/lib/auth';
import {
  fileToDataUrl,
  PhotoGuidelinesModal,
  PhotoRejectedModal,
  LiveOvalSelfieScannerModal,
} from '@/components/profile/PhotoVerificationModals';
import {
  clientValidateSingleFace,
  compareFaceDescriptors,
  loadFaceApiModels,
} from '@/lib/faceDetectionClient';

const HEIGHT_OPTIONS = generateHeightLabels();

const MONTHS = [
  { id: '01', name: 'January' },
  { id: '02', name: 'February' },
  { id: '03', name: 'March' },
  { id: '04', name: 'April' },
  { id: '05', name: 'May' },
  { id: '06', name: 'June' },
  { id: '07', name: 'July' },
  { id: '08', name: 'August' },
  { id: '09', name: 'September' },
  { id: '10', name: 'October' },
  { id: '11', name: 'November' },
  { id: '12', name: 'December' },
];

// YEARS are computed dynamically in the component based on gender (see dobYears useMemo)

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
              const canvas = document.createElement("canvas");
              const MAX_WIDTH = 1400;
              const MAX_HEIGHT = 1400;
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
                      lastModified: Date.now(),
                    });
                    resolve(compressedFile);
                  } else {
                    resolve(file);
                  }
                },
                "image/jpeg",
                0.88
              );
            } catch (_) {
              resolve(file);
            }
          };
          img.onerror = () => resolve(file);
          img.src = event.target?.result as string;
        } catch (_) {
          resolve(file);
        }
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    } catch (_) {
      resolve(file);
    }
  });
};

export default function CompleteProfilePage() {
  const router = useRouter();

  // Guard against already completed profiles
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDoneCookie = document.cookie
        .split('; ')
        .some(row => row.startsWith('is_profile_completed=1'));
      const isDoneLocal = localStorage.getItem('is_profile_completed') === '1';
      
      let isDoneStored = false;
      try {
        const stored = localStorage.getItem('user_details') || localStorage.getItem('user_session');
        if (stored) {
          const parsed = JSON.parse(stored);
          const pRaw = parsed?.isProfileCompleted ?? parsed?.IsProfileCompleted ?? parsed?.data?.isProfileCompleted;
          isDoneStored = (pRaw === true || pRaw === 1 || pRaw === "1" || pRaw === "true");
        }
      } catch (e) {}

      if (isDoneCookie || isDoneLocal || isDoneStored) {
        router.replace('/dashboard');
      }
    }
  }, [router]);

  // Wizard state: 1 to 18 (1 field per slide — Country, State, City each on its own page!)
  const [step, setStep] = useState<number>(1);
  const totalSteps = 18;
  const [slideDirection, setSlideDirection] = useState<'forward' | 'backward'>('forward');
  const [loading, setLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [privacySheetOpen, setPrivacySheetOpen] = useState(false);

  // Transition & Debounce Locks (Prevents skipping slides on rapid clicks)
  const isAdvancingRef = useRef(false);
  const autoAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [masterData, setMasterData] = useState<{ [key: string]: MasterOption[] }>(() => ({
    PROFILE_CREATED_FOR: getCachedMasterOptions('PROFILE_CREATED_FOR'),
    PHOTO_PRIVACY: getCachedMasterOptions('PHOTO_PRIVACY'),
    MARITAL_STATUS: getCachedMasterOptions('MARITAL_STATUS'),
    RELIGIONS: getCachedMasterOptions('RELIGIONS'),
    SECTS: getCachedMasterOptions('SECTS'),
    MASLAKS: getCachedMasterOptions('MASLAKS'),
    CASTES: getCachedMasterOptions('CASTES'),
    STATES: getCachedMasterOptions('STATES'),
    EDUCATIONS: getCachedMasterOptions('EDUCATIONS'),
    EMPLOYMENT_SECTORS: getCachedMasterOptions('EMPLOYMENT_SECTORS'),
    OCCUPATIONS: getCachedMasterOptions('OCCUPATIONS'),
  }));
  const [countries, setCountries] = useState<MasterOption[]>(() =>
    getCachedMasterOptions('COUNTRIES').filter(c => String(c.value || '').toLowerCase() !== 'pakistan')
  );
  const [countryStates, setCountryStates] = useState<MasterOption[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [cities, setCities] = useState<MasterOption[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [legalDeclared, setLegalDeclared] = useState(true);

  // Form State
  const [formData, setFormData] = useState({
    profileCreatedFor: 1,
    profileCreatedForText: 'Self',
    gender: 'male',
    fullName: '',
    email: '',
    maritalStatusId: 0,
    maritalStatusText: '',
    dob: '2000-01-01',
    height: "5'5\" (165 cm)",
    weight: '',
    complexionId: 0,
    complexionText: '',
    religionId: 1,
    religionText: 'Islam',
    sectId: 0,
    sectText: '',
    maslakId: 0,
    maslakText: '',
    casteId: 0,
    casteText: '',
    motherTongueId: 0,
    motherTongueText: '',
    countryId: '' as string | number,
    countryText: '',
    stateId: '' as string | number,
    stateText: '',
    cityId: '' as string | number,
    cityText: '',
    educationId: 0,
    educationText: '',
    employmentSectorId: 0,
    employmentSectorText: '',
    occupationId: 0,
    occupationText: '',
    income: '',
    familyTypeId: 0,
    familyTypeText: '',
    familyStatusId: 0,
    familyStatusText: '',
    fatherOccupation: '',
    motherOccupation: '',
    totalBrothers: 0,
    marriedBrothers: 0,
    totalSisters: 0,
    marriedSisters: 0,
    namazHabit: 'Regular 5 Times',
    hijabOrBeard: 'Hijab',
    aboutMe: '',
    photo: null as File | null,
    photoUrl: '',
    photoPrivacy: 'All Members'
  });

  // Modern DOB Picker Sub-states (Matching Mobile App UX)
  const [dobSelected, setDobSelected] = useState<boolean>(false);
  const [dobDay, setDobDay] = useState<string>('01');
  const [dobMonth, setDobMonth] = useState<string>('01');
  const [dobYear, setDobYear] = useState<string>('2000');
  const [dobPickerOpen, setDobPickerOpen] = useState<boolean>(false);
  const [tempDobDay, setTempDobDay] = useState<string>('01');
  const [tempDobMonth, setTempDobMonth] = useState<string>('01');
  const [tempDobYear, setTempDobYear] = useState<string>('2000');

  // ============================================================
  // Gender-based year list: Male -> max 21 yrs old, Female -> max 18 yrs old
  // Only shows years the user is legally eligible to register
  // ============================================================
  const dobYears = React.useMemo(() => {
    const today = new Date();
    const minAge = formData.gender === 'male' ? MIN_MALE_AGE : MIN_FEMALE_AGE;
    const maxYear = today.getFullYear() - minAge; // oldest allowed birth year for YOUNGEST eligible
    // Show from maxYear (most recent eligible) down to 1950
    return Array.from({ length: maxYear - 1950 + 1 }, (_, i) => String(maxYear - i));
  }, [formData.gender]);

  // When gender changes, check if currently selected year is now too young → reset DOB
  useEffect(() => {
    if (!dobSelected) return;
    const minAge = formData.gender === 'male' ? MIN_MALE_AGE : MIN_FEMALE_AGE;
    const today = new Date();
    const maxYear = today.getFullYear() - minAge;
    if (Number(dobYear) > maxYear) {
      // The selected DOB makes person underage for the new gender → reset
      const newYear = String(maxYear);
      setDobYear(newYear);
      setTempDobYear(newYear);
      setFormData(prev => ({ ...prev, dob: `${newYear}-${dobMonth}-${dobDay}` }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.gender]);

  // Days count dynamically based on selected Month & Year
  const daysInMonth = React.useMemo(() => {
    const yr = Number(tempDobYear) || Number(dobYear) || 2000;
    const mo = Number(tempDobMonth) || Number(dobMonth) || 1;
    return new Date(yr, mo, 0).getDate();
  }, [tempDobYear, tempDobMonth, dobYear, dobMonth]);

  // Adjust day if selected day exceeds month's total days
  useEffect(() => {
    if (Number(tempDobDay) > daysInMonth) {
      setTempDobDay(String(daysInMonth).padStart(2, '0'));
    }
    if (Number(dobDay) > daysInMonth) {
      setDobDay(String(daysInMonth).padStart(2, '0'));
    }
  }, [daysInMonth, tempDobDay, dobDay]);

  // Compute live Age from selected DOB
  const calculatedAge = React.useMemo(() => {
    if (!dobSelected || !dobDay || !dobMonth || !dobYear) return null;
    const birthDate = new Date(Number(dobYear), Number(dobMonth) - 1, Number(dobDay));
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? age : null;
  }, [dobSelected, dobDay, dobMonth, dobYear]);

  // Email check & validation state
  const [emailChecking, setEmailChecking] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ available: boolean | null; message: string }>({ available: null, message: '' });

  const handleEmailBlur = async () => {
    const trimmed = formData.email.trim();
    if (!trimmed) {
      setEmailStatus({ available: null, message: '' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailStatus({ available: false, message: 'Please enter a valid email address.' });
      return;
    }
    setEmailChecking(true);
    let uId = undefined;
    try {
      const stored = localStorage.getItem('user_details') || localStorage.getItem('user_session');
      if (stored) uId = Number(JSON.parse(stored)?.userId);
    } catch (e) {}
    const res = await checkEmailAvailabilityApi(trimmed, uId);
    setEmailChecking(false);
    if (res?.available === false) {
      setEmailStatus({ available: false, message: res.message || 'This email is already in use by another account.' });
    } else {
      setEmailStatus({ available: true, message: 'Email is available.' });
    }
  };

  // Sync initial DOB
  useEffect(() => {
    if (dobYear && dobMonth && dobDay) {
      setFormData(prev => ({ ...prev, dob: `${dobYear}-${dobMonth}-${dobDay}` }));
    }
  }, [dobYear, dobMonth, dobDay]);

  // 🛡️ STRICT VALIDATION PER STEP: Every field is strictly mandatory!
  const validateCurrentStep = (s: number): { valid: boolean; error?: string } => {
    switch (s) {
      case 1:
        if (!formData.profileCreatedFor) {
          return { valid: false, error: 'Please select who you are creating this profile for.' };
        }
        return { valid: true };

      case 2:
        if (!formData.gender) {
          return { valid: false, error: 'Please select your Gender.' };
        }
        return { valid: true };

      case 3:
        if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
          return { valid: false, error: 'Please enter your Full Name.' };
        }
        return { valid: true };

      case 4:
        if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
          return { valid: false, error: 'Please enter a valid Email address.' };
        }
        if (emailStatus.available === false) {
          return { valid: false, error: emailStatus.message || 'This email is already in use.' };
        }
        return { valid: true };

      case 5:
        if (!formData.maritalStatusId) {
          return { valid: false, error: 'Please select your Marital Status.' };
        }
        return { valid: true };

      case 6:
        if (!dobSelected) {
          return { valid: false, error: 'Please select your Date of Birth.' };
        }
        const minAge = formData.gender === 'male' ? MIN_MALE_AGE : MIN_FEMALE_AGE;
        if (calculatedAge === null || calculatedAge < minAge) {
          return { valid: false, error: `You must be at least ${minAge} years old to register.` };
        }
        return { valid: true };

      case 7:
        if (!formData.height) {
          return { valid: false, error: 'Please select your Height.' };
        }
        return { valid: true };

      case 8:
        if (!formData.sectId) {
          return { valid: false, error: 'Please select your Sect.' };
        }
        return { valid: true };

      case 9:
        if (!formData.maslakId) {
          return { valid: false, error: 'Please select your Maslak.' };
        }
        return { valid: true };

      case 10:
        if (!formData.casteId) {
          return { valid: false, error: 'Please select your Caste / Biradari.' };
        }
        return { valid: true };

      case 11:
        if (!formData.countryId) {
          return { valid: false, error: 'Please select a country first.' };
        }
        return { valid: true };

      case 12:
        if (!formData.countryId) {
          return { valid: false, error: 'Please select a country first.' };
        }
        if (!formData.stateId) {
          return { valid: false, error: 'Please select your state.' };
        }
        return { valid: true };

      case 13:
        if (!formData.countryId) {
          return { valid: false, error: 'Please select a country and state first.' };
        }
        if (!formData.stateId) {
          return { valid: false, error: 'Please select a state first.' };
        }
        if (!formData.cityId) {
          return { valid: false, error: 'Please select your city.' };
        }
        return { valid: true };

      case 14:
        if (!formData.educationId) {
          return { valid: false, error: 'Please select your Highest Qualification.' };
        }
        return { valid: true };

      case 15:
        if (!formData.employmentSectorId) {
          return { valid: false, error: 'Please select your Employment Sector.' };
        }
        return { valid: true };

      case 16:
        if (!formData.occupationId) {
          return { valid: false, error: 'Please select your Occupation.' };
        }
        return { valid: true };

      case 17:
        if (!formData.income) {
          return { valid: false, error: 'Please select your Annual Income.' };
        }
        return { valid: true };

      case 18:
        if (!photoSlots[0]) {
          return { valid: false, error: 'Please upload at least your Main profile photo.' };
        }
        return { valid: true };

      default:
        return { valid: true };
    }
  };

  const isGenderPreset = (id: number) => {
    const list = masterData.PROFILE_CREATED_FOR || [];
    const match = list.find(o => o.id === id);
    const v = (match?.value || '').toLowerCase();
    return v.includes('son') || v.includes('brother') || v.includes('daughter') || v.includes('sister') || [2, 3, 4, 5].includes(id);
  };

  // 🚀 NEXT STEP (Guarded against rapid clicking & skips)
  const nextStep = () => {
    const check = validateCurrentStep(step);
    if (!check.valid) {
      if (check.error) toast.error(check.error, { id: 'nq-toast' });
      return;
    }

    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;

    setSlideDirection('forward');
    setSearchQuery('');
    
    // Auto-skip Gender (Step 2) if not Self or Friend / Relative
    if (step === 1 && isGenderPreset(formData.profileCreatedFor)) {
      setStep(3);
    } else {
      setStep(prev => Math.min(totalSteps, prev + 1));
    }

    setTimeout(() => {
      isAdvancingRef.current = false;
    }, 350);
  };

  // ⬅️ PREV STEP
  const prevStep = () => {
    if (isAdvancingRef.current) return;
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    isAdvancingRef.current = true;

    setSlideDirection('backward');
    setSearchQuery('');
    
    // Auto-skip Gender when navigating back from Full Name if gender was auto-determined
    if (step === 3 && isGenderPreset(formData.profileCreatedFor)) {
      setStep(1);
    } else {
      setStep(prev => Math.max(1, prev - 1));
    }

    setTimeout(() => {
      isAdvancingRef.current = false;
    }, 350);
  };

  // 🚀 INSTANT AUTO-ADVANCE: Exactly 1 step, locked against multiple clicks!
  const handleAutoAdvance = (fieldIdName: string, id: number | string, fieldTextName: string, text: string) => {
    if (isAdvancingRef.current) return;

    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }

    setFormData(prev => ({
      ...prev,
      [fieldIdName]: Number(id),
      [fieldTextName]: text
    }));

    isAdvancingRef.current = true;

    autoAdvanceTimerRef.current = setTimeout(() => {
      setSlideDirection('forward');
      setSearchQuery('');
      setStep(prev => Math.min(totalSteps, prev + 1));
      setTimeout(() => {
        isAdvancingRef.current = false;
      }, 350);
    }, 180);
  };

  const handleSimpleAdvance = (fieldName: string, val: any) => {
    if (isAdvancingRef.current) return;

    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }

    setFormData(prev => ({ ...prev, [fieldName]: val }));
    isAdvancingRef.current = true;

    autoAdvanceTimerRef.current = setTimeout(() => {
      setSlideDirection('forward');
      setSearchQuery('');
      setStep(prev => Math.min(totalSteps, prev + 1));
      setTimeout(() => {
        isAdvancingRef.current = false;
      }, 350);
    }, 180);
  };

  // Load masters on mount
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.push('/');
      return;
    }

    // Prepopulate name, email, gender from stored user session
    try {
      const sessionRaw = localStorage.getItem('user_session') || localStorage.getItem('user_details');
      if (sessionRaw) {
        const u = JSON.parse(sessionRaw);
        const name = u.fullName || u.FullName || '';
        const em = u.email || u.Email || '';
        const gen = u.gender || u.Gender || '';
        const pFor = u.profileCreatedFor || u.ProfileCreatedFor || 0;
        setFormData(prev => ({
          ...prev,
          fullName: name && name !== 'User' && name !== 'New Member' ? name : prev.fullName,
          email: em && em !== 'null' ? em : prev.email,
          gender: gen ? gen.toLowerCase() : prev.gender,
          profileCreatedFor: pFor > 0 ? Number(pFor) : prev.profileCreatedFor
        }));
      }
    } catch (e) {}

    // Load all master options in 1 single 24h-cached bundle call (Shaadi.com style!)
    fetchMasterBundleApi()
      .then(async (bundle) => {
        if (bundle && Object.keys(bundle).length > 0) {
          setMasterData(prev => ({ ...prev, ...bundle }));
          const rawCountries = (bundle.COUNTRIES && bundle.COUNTRIES.length > 0)
            ? bundle.COUNTRIES
            : await fetchMasterDataApi('COUNTRIES').catch(() => []);
          const clean = rawCountries.filter(c => String(c.value || '').toLowerCase() !== 'pakistan');
          if (clean.length > 0) setCountries(clean);
        } else {
          const rawCountries = await fetchMasterDataApi('COUNTRIES').catch(() => []);
          const clean = rawCountries.filter(c => String(c.value || '').toLowerCase() !== 'pakistan');
          if (clean.length > 0) setCountries(clean);
        }
      })
      .catch(() => {});
  }, [router]);

  // Load states whenever countryId changes
  useEffect(() => {
    if (formData.countryId !== '' && formData.countryId !== null && formData.countryId !== undefined && Number(formData.countryId) > 0) {
      setLoadingStates(true);
      fetchStatesByCountryApi(Number(formData.countryId))
        .then(res => {
          const list = Array.isArray(res?.data) ? res.data.map((s: any) => ({
            id: Number(s.id ?? s.Id ?? 0),
            value: String(s.value ?? s.Value ?? s.stateName ?? s.StateName ?? '').trim(),
          })).filter((s: MasterOption) => Number(s.id) > 0 && s.value) : [];
          setCountryStates(list);
          setLoadingStates(false);
        })
        .catch(() => {
          setCountryStates([]);
          setLoadingStates(false);
        });
    } else {
      setCountryStates([]);
    }
  }, [formData.countryId]);

  // Load cities whenever stateId changes
  useEffect(() => {
    if (formData.stateId !== '' && formData.stateId !== null && formData.stateId !== undefined && Number(formData.stateId) > 0) {
      setLoadingCities(true);
      fetchCitiesApi(formData.stateId)
        .then(res => {
          setCities(res || []);
          setLoadingCities(false);
        })
        .catch(() => {
          setCities([]);
          setLoadingCities(false);
        });
    } else {
      setCities([]);
    }
  }, [formData.stateId]);

  // Multi-Photo (Max 4) State with Client AI Face Detection (NO SELFIE)
  const [photoSlots, setPhotoSlots] = useState<Array<{ file: File; previewUrl: string; dataUrl: string; descriptor?: number[] } | null>>([null, null, null, null]);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [validatingSlotIndex, setValidatingSlotIndex] = useState<number | null>(null);
  const [guidelinesOpen, setGuidelinesOpen] = useState(false);
  const [rejectedModal, setRejectedModal] = useState<{ open: boolean; previewUrl: string; errorCode: string; message: string; slotIndex: number }>({
    open: false,
    previewUrl: '',
    errorCode: '',
    message: '',
    slotIndex: 0,
  });

  // Pre-load face-api models on component mount for instant scanning
  useEffect(() => {
    loadFaceApiModels().catch(() => {});
  }, []);

  const activePhotosList = React.useMemo(
    () => photoSlots.filter((p): p is { file: File; previewUrl: string; dataUrl: string; descriptor?: number[] } => p !== null),
    [photoSlots]
  );

  const triggerSlotPicker = (slotIdx: number) => {
    if (loading || validatingSlotIndex !== null) return;
    setActiveSlotIndex(slotIdx);
    const input = document.getElementById('final-photo-picker') as HTMLInputElement | null;
    if (input) {
      input.value = '';
      input.click();
    }
  };

  const handleRemoveSlotPhoto = (slotIdx: number) => {
    if (loading || validatingSlotIndex !== null) return;
    setFailedPhotoSlot(null);
    setPhotoSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      // Compact non-null photos so Slot 0 is always Main Photo
      const compacted: Array<{ file: File; previewUrl: string; dataUrl: string; descriptor?: number[] } | null> = next.filter((p) => p !== null);
      while (compacted.length < 4) compacted.push(null);
      const first = compacted[0];
      setFormData((f) => ({
        ...f,
        photo: first ? first.file : null,
        photoUrl: first ? first.previewUrl : '',
        // If all photos are removed, automatically reset Photo Privacy back to "All Members"
        photoPrivacy: first ? f.photoPrivacy : 'All Members',
      }));
      if (!first) {
        setPrivacySheetOpen(false);
      }
      return compacted;
    });
  };

  // Handle Photo Selection with instant Client-Side AI Face Check
  // Blocks non-images, screenshots, scenery, animals, fruits, cars, group photos
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Block non-image documents, archives, and executables
    const fileName = (file.name || '').toLowerCase();
    const forbiddenExts = [
      '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt',
      '.zip', '.rar', '.7z', '.tar', '.gz', '.iso', '.exe', '.apk', '.bat',
      '.cmd', '.bin', '.msi', '.dmg'
    ];
    if (forbiddenExts.some(ext => fileName.endsWith(ext))) {
      toast.error('Documents (PDF, Word, etc.) and archive files are not allowed. Please choose a photo.', { id: 'nq-toast' });
      return;
    }

    const isImageMime = file.type ? file.type.startsWith('image/') : false;
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif', '.jfif', '.bmp', '.gif', '.tiff'];
    const isImageExt = allowedExts.some(ext => fileName.endsWith(ext));

    if (!isImageMime && !isImageExt) {
      toast.error('Please choose a valid photo file (JPG, PNG, WEBP, etc.)', { id: 'nq-toast' });
      return;
    }

    const slotIdx = activeSlotIndex;
    setValidatingSlotIndex(slotIdx);

    try {
      const compressed = await compressPhoto(file);
      const previewUrl = URL.createObjectURL(compressed);
      const dataUrl = await fileToDataUrl(compressed);

      // 1. Run Client-Side Face Verification (supports blur, zoom, far away, side pose)
      const faceResult = await clientValidateSingleFace(dataUrl, file.name);

      if (!faceResult.isValid) {
        setValidatingSlotIndex(null);
        setRejectedModal({
          open: true,
          previewUrl,
          errorCode: faceResult.errorCode || 'NO_FACE',
          message: faceResult.message || 'No human face detected! Screenshots, animals, objects, and scenery photos are strictly not allowed.',
          slotIndex: slotIdx,
        });
        return;
      }

      setValidatingSlotIndex(null);
      setFailedPhotoSlot((prev) => (prev && prev.index === slotIdx ? null : prev));

      setPhotoSlots((prev) => {
        const next = [...prev];
        next[slotIdx] = { file: compressed, previewUrl, dataUrl };
        // Ensure compact ordering so Slot 0 is always Main
        const compacted: Array<{ file: File; previewUrl: string; dataUrl: string; descriptor?: number[] } | null> = next.filter((p) => p !== null);
        while (compacted.length < 4) compacted.push(null);
        const first = compacted[0];
        setFormData((f) => ({
          ...f,
          photo: first ? first.file : null,
          photoUrl: first ? first.previewUrl : '',
        }));
        return compacted;
      });

      toast.success(slotIdx === 0 ? 'Main photo added!' : `Photo #${slotIdx + 1} added!`, { id: 'nq-toast' });
    } catch (err) {
      setValidatingSlotIndex(null);
      toast.error('Unable to verify photo. Please try another image.', { id: 'nq-toast' });
    }
  };

  const [selfieScannerOpen, setSelfieScannerOpen] = useState(false);
  const [selfieVerifying, setSelfieVerifying] = useState(false);
  const [selfieVerified, setSelfieVerified] = useState(false);
  const [failedPhotoSlot, setFailedPhotoSlot] = useState<{ index: number; message: string } | null>(null);

  // Final Profile Submit:
  // 1. Selfie is ALWAYS captured once during Complete Profile (whether 0 or 1..4 photos uploaded).
  // 2. Selfie is saved immediately even if a photo mismatches, so user never has to retake selfie.
  // 3. On subsequent Submit (after replacing/removing photos), every remaining photo is matched against saved Master Vector;
  //    if all photos are removed (0 left), profile submits cleanly without photos!
  const handleFinalSubmit = async () => {
    if (loading || validatingSlotIndex !== null || selfieVerifying) return;
    const token = getAuthToken();
    if (!token) {
      handleSilentSessionExpiry();
      return;
    }

    setPrivacySheetOpen(false);
    setGuidelinesOpen(false);

    // Instant 0ms processing feedback on button click
    setLoading(true);
    setSubmitStatus("Preparing verification...");

    // Check if this account already has a saved Master Selfie
    let isVerified = selfieVerified;
    if (!isVerified) {
      const { getFaceStatusApi } = await import("@/lib/api");
      isVerified = await getFaceStatusApi(token);
      if (isVerified) setSelfieVerified(true);
    }

    // First-time user: ALWAYS open clean white Live Blink Selfie screen (even with 0 photos!)
    if (!isVerified) {
      setLoading(false);
      setSubmitStatus("");
      setSelfieScannerOpen(true);
      return;
    }

    // Selfie already saved! If 0 photos remain, submit cleanly without photos.
    const selectedPhotos = photoSlots.filter((p): p is { file: File; previewUrl: string; dataUrl: string } => p !== null);
    if (selectedPhotos.length === 0) {
      await executeFinalProfileSave();
      return;
    }

    // Selfie already saved + 1..4 photos present: verify every photo against saved Master Vector
    setSelfieVerifying(true);
    setSubmitStatus("Verifying photos against your saved selfie...");
    try {
      const { validatePhotoAgainstMasterApi } = await import("@/lib/api");
      for (let i = 0; i < selectedPhotos.length; i++) {
        const res = await validatePhotoAgainstMasterApi(selectedPhotos[i].file, token);
        if (!res.success) {
          setSelfieVerifying(false);
          setLoading(false);
          setSubmitStatus("");
          const msg = res.message || `Photo #${i + 1} doesn't match your verified selfie. Please replace or remove it.`;
          setFailedPhotoSlot({ index: i, message: msg });
          toast.error(msg, { id: 'nq-toast' });
          return;
        }
      }
      setFailedPhotoSlot(null);
      setSelfieVerifying(false);
      await executeFinalProfileSave();
    } catch {
      setSelfieVerifying(false);
      setLoading(false);
      setSubmitStatus("");
      toast.error("Could not verify photos. Please try again.", { id: 'nq-toast' });
    }
  };

  const handleSelfieCapturedForCompleteProfile = async (selfieDataUrl: string) => {
    const token = getAuthToken();
    if (!token) {
      setSelfieScannerOpen(false);
      handleSilentSessionExpiry();
      return;
    }

    const selectedPhotos = photoSlots.filter((p): p is { file: File; previewUrl: string; dataUrl: string } => p !== null);

    setSelfieVerifying(true);
    setSubmitStatus(selectedPhotos.length > 0 ? "Matching selfie with your photos..." : "Verifying your identity...");
    try {
      const res = await verifySelfieFaceMatchApi(
        selfieDataUrl,
        token,
        selectedPhotos.length > 0 ? selectedPhotos.map((p) => p.dataUrl) : undefined
      );

      // Even if a photo mismatched, the live selfie is saved so camera never reopens!
      if (res.selfieSaved) {
        setSelfieVerified(true);
      }

      if (!res.success) {
        setSelfieVerifying(false);
        setSelfieScannerOpen(false);
        setLoading(false);
        setSubmitStatus("");
        if (selectedPhotos.length > 0) {
          const failedIdx = res.failedIndex && res.failedIndex > 0 ? res.failedIndex - 1 : 0;
          const msg = res.message || `Photo #${failedIdx + 1} doesn't match your verified selfie. Please replace or remove it.`;
          setFailedPhotoSlot({ index: failedIdx, message: msg });
          toast.error(msg, { id: 'nq-toast' });
        } else {
          toast.error(res.message || "Could not verify selfie. Please try again.", { id: 'nq-toast' });
        }
        return;
      }

      // Match succeeded! Auto-save profile immediately right inside the white screen — NO extra click needed!
      setFailedPhotoSlot(null);
      setSelfieVerified(true);
      setSubmitStatus("Verified! Saving your profile...");
      await executeFinalProfileSave();
      setSelfieVerifying(false);
      setSelfieScannerOpen(false);
    } catch {
      setSelfieVerifying(false);
      setSelfieScannerOpen(false);
      setLoading(false);
      setSubmitStatus("");
      toast.error("Verification failed. Please try again.", { id: 'nq-toast' });
    }
  };

  const executeFinalProfileSave = async () => {
    const token = getAuthToken();
    if (!token) {
      handleSilentSessionExpiry();
      return;
    }

    setLoading(true);
    setSubmitStatus("Saving your profile...");

    let userData: any = null;
    const session = typeof window !== 'undefined' ? localStorage.getItem('user_session') || localStorage.getItem('user_details') : null;
    if (session) {
      try { userData = JSON.parse(session); } catch (e) {}
    }

    const fd = new FormData();
    fd.append("UserId", String(userData?.userId || 0));
    const finalFullName = formData.fullName || userData?.fullName || "";
    if (finalFullName && finalFullName !== "User" && finalFullName !== "New Member") {
      fd.append("FullName", finalFullName);
    }
    if (formData.email) fd.append("Email", formData.email);
    if (formData.gender) fd.append("Gender", formData.gender);
    if (formData.profileCreatedFor) fd.append("ProfileCreatedFor", String(formData.profileCreatedFor));
    if (formData.dob) fd.append("DateOfBirth", formData.dob);
    if (formData.height) fd.append("Height", formData.height);
    if (formData.weight) fd.append("Weight", formData.weight);
    if (formData.complexionId) fd.append("Complexion", String(formData.complexionId));
    if (formData.maritalStatusId) fd.append("MaritalStatus", String(formData.maritalStatusId));
    if (formData.religionId) fd.append("Religion", String(formData.religionId));
    if (formData.sectId) fd.append("Sect", String(formData.sectId));
    if (formData.maslakId) fd.append("Maslak", String(formData.maslakId));
    if (formData.casteId) fd.append("Caste", String(formData.casteId));
    if (formData.motherTongueId) fd.append("MotherTongue", String(formData.motherTongueId));
    if (formData.countryId) fd.append("CurrentCountryId", String(formData.countryId));
    if (formData.stateId) fd.append("CurrentStateId", String(formData.stateId));
    if (formData.cityId) fd.append("CurrentCityId", String(formData.cityId));
    if (formData.educationId) fd.append("HighestDegree", String(formData.educationId));
    if (formData.employmentSectorId) fd.append("EmploymentSector", String(formData.employmentSectorId));
    if (formData.occupationId) fd.append("Designation", String(formData.occupationId));
    if (formData.income) fd.append("AnnualIncome", formData.income);
    if (formData.familyTypeId) fd.append("FamilyType", String(formData.familyTypeId));
    if (formData.familyStatusId) fd.append("FamilyStatus", String(formData.familyStatusId));
    if (formData.fatherOccupation) fd.append("FatherOccupation", formData.fatherOccupation);
    if (formData.motherOccupation) fd.append("MotherOccupation", formData.motherOccupation);
    if (formData.totalBrothers !== undefined && formData.totalBrothers !== null && String(formData.totalBrothers).trim() !== '') {
      fd.append("TotalBrothers", String(formData.totalBrothers));
    }
    if (formData.marriedBrothers !== undefined && formData.marriedBrothers !== null && String(formData.marriedBrothers).trim() !== '') {
      fd.append("MarriedBrothers", String(formData.marriedBrothers));
    }
    if (formData.totalSisters !== undefined && formData.totalSisters !== null && String(formData.totalSisters).trim() !== '') {
      fd.append("TotalSisters", String(formData.totalSisters));
    }
    if (formData.marriedSisters !== undefined && formData.marriedSisters !== null && String(formData.marriedSisters).trim() !== '') {
      fd.append("MarriedSisters", String(formData.marriedSisters));
    }
    if (formData.namazHabit) fd.append("NamazHabit", formData.namazHabit);
    if (formData.hijabOrBeard) fd.append("HijabOrBeard", formData.hijabOrBeard);
    if (formData.aboutMe) fd.append("AboutMe", formData.aboutMe);

    const selectedPhotos = photoSlots.filter((p): p is { file: File; previewUrl: string; dataUrl: string } => p !== null);

    // Strictly enforce: if 0 photos are uploaded, PhotoPrivacy MUST default to "All Members"
    const effectivePhotoPrivacy = selectedPhotos.length > 0 ? (formData.photoPrivacy || "All Members") : "All Members";
    fd.append("PhotoPrivacy", effectivePhotoPrivacy);

    // Send compressed main photo directly in the single update-profile request
    // (.NET API uploads & optimizes to Cloudflare R2 natively and returns PhotoUrl)
    if (selectedPhotos.length > 0) {
      fd.append("Photo", selectedPhotos[0].file);
    }

    try {
      setSubmitStatus(selectedPhotos.length > 0 ? "Uploading photo & saving profile..." : "Saving profile details...");
      const res = await updateProfileApi(fd, token);

      if (res.success) {
        const resAny = res as any;
        const returnedMainPhotoUrl =
          resAny?.photoUrl ||
          resAny?.PhotoUrl ||
          resAny?.data?.photoUrl ||
          resAny?.data?.PhotoUrl ||
          "";

        // Upload any additional gallery photos (Slots 2, 3, 4) in PARALLEL for maximum speed
        if (selectedPhotos.length > 1) {
          setSubmitStatus(`Uploading ${selectedPhotos.length - 1} additional photo${selectedPhotos.length > 2 ? 's' : ''}...`);
          await Promise.allSettled(
            selectedPhotos.slice(1).map((slotPhoto) => {
              const gfd = new FormData();
              gfd.append("Photo", slotPhoto.file);
              gfd.append("Privacy", effectivePhotoPrivacy);
              return uploadGalleryPhotoApi(gfd, token);
            })
          );
        }

        let updatedSessionData: any = session ? JSON.parse(session) : {};
        updatedSessionData.isProfileCompleted = true;
        if (finalFullName) { updatedSessionData.fullName = finalFullName; updatedSessionData.FullName = finalFullName; }
        if (formData.email) { updatedSessionData.email = formData.email; updatedSessionData.Email = formData.email; }
        if (formData.gender) { updatedSessionData.gender = formData.gender; updatedSessionData.Gender = formData.gender; }
        if (formData.profileCreatedFor) { updatedSessionData.profileCreatedFor = formData.profileCreatedFor; }

        const canonicalMainPhoto = returnedMainPhotoUrl || selectedPhotos[0]?.previewUrl || "";
        if (canonicalMainPhoto) {
          updatedSessionData.photoUrl = canonicalMainPhoto;
          updatedSessionData.PhotoUrl = canonicalMainPhoto;
          syncUserProfilePhoto(canonicalMainPhoto);
        }

        if (typeof window !== "undefined") {
          localStorage.setItem('user_session', JSON.stringify(updatedSessionData));
          localStorage.setItem('user_details', JSON.stringify(updatedSessionData));
          localStorage.setItem('is_profile_completed', '1');
        }

        const expires = new Date(Date.now() + 14 * 864e5).toUTCString();
        const isSecure = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `is_profile_completed=1; expires=${expires}; path=/; SameSite=Lax${isSecure}`;

        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("user_photo_updated"));
        }

        toast.success("Profile completed successfully! Welcome to your Dashboard.", { id: 'nq-toast' });
        router.replace('/dashboard');
      } else {
        toast.error(res.message || "Unable to save profile. Please try again.", { id: 'nq-toast' });
      }
    } catch (e: any) {
      toast.error(e?.message || "Network error. Please try again.", { id: 'nq-toast' });
    } finally {
      setLoading(false);
      setSubmitStatus("");
    }
  };

  const progressPercent = Math.round((step / totalSteps) * 100);

  // Filtered lists for search slides
  const filteredCountries = (countries || []).filter(c =>
    c.value.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const filteredStates = (countryStates || []).filter(s =>
    s.value.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const filteredCities = (cities || []).filter(c =>
    c.value.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const filteredCastes = (masterData.CASTES || []).filter(c =>
    c.value.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col justify-between selection:bg-[#e21e5b] selection:text-white">
      {/* Global iOS Dynamic Island Toast is mounted in root layout.tsx */}

      {/* 🌟 TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-100 px-4 py-2.5 sm:py-3 flex items-center justify-between max-w-md mx-auto w-full">
        {step > 1 ? (
          <button 
            type="button"
            onClick={prevStep}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-90"
            aria-label="Previous step"
          >
            <ArrowLeft size={16} className="stroke-[2.5]" />
          </button>
        ) : (
          <div className="w-9" />
        )}

        {/* STEP BADGE */}
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#e21e5b]">
            Step {step} of {totalSteps}
          </span>
          <span className="text-[10px] text-slate-400 font-bold">
            {progressPercent}% Completed
          </span>
        </div>

        {/* Spacer */}
        <div className="w-9" />
      </header>

      {/* PROGRESS BAR */}
      <div className="w-full bg-slate-200 h-1 max-w-md mx-auto">
        <motion.div 
          className="bg-gradient-to-r from-[#e21e5b] via-[#ce1b53] to-[#e21e5b] h-full"
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.25 }}
        />
      </div>

      {/* 🌟 MAIN CONTAINER (TOP-ALIGNED) */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 pt-3 pb-8 flex flex-col justify-start">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: slideDirection === 'forward' ? 25 : -25 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: slideDirection === 'forward' ? -25 : 25 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="w-full space-y-4"
          >

            {/* =========================================================
                SLIDE 1: PROFILE CREATED FOR ONLY
                ========================================================= */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Basic Identity</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Who are you creating this profile for?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select relationship to get started</p>
                </div>

                {/* Profile Created For Options */}
                <div className="space-y-2 pt-1">
                  {(masterData.PROFILE_CREATED_FOR && masterData.PROFILE_CREATED_FOR.length > 0 ? masterData.PROFILE_CREATED_FOR : [
                    { id: 1, value: "Self" },
                    { id: 2, value: "Son" },
                    { id: 3, value: "Daughter" },
                    { id: 4, value: "Brother" },
                    { id: 5, value: "Sister" },
                    { id: 6, value: "Relative" },
                    { id: 7, value: "Friend" }
                  ]).map((opt) => {
                    const isSelected = formData.profileCreatedFor === opt.id;
                    const optLower = (opt.value || '').toLowerCase();
                    const autoGender = optLower.includes('son') || optLower.includes('brother')
                      ? 'male'
                      : optLower.includes('daughter') || optLower.includes('sister')
                      ? 'female'
                      : formData.gender;
                    const isGenderPreset = optLower.includes('son') || optLower.includes('brother') || optLower.includes('daughter') || optLower.includes('sister') || [2, 3, 4, 5].includes(Number(opt.id));

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            profileCreatedFor: Number(opt.id),
                            profileCreatedForText: opt.value,
                            gender: autoGender,
                          }));
                          if (isGenderPreset) {
                            setStep(3);
                          } else {
                            setStep(2);
                          }
                        }}
                        className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${isSelected ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'}`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'}`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 2: GENDER (ONLY FOR SELF / FRIEND)
                ========================================================= */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Gender</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your Gender?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select gender to help find the right matches</p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  {[
                    { id: 'male', label: 'Male (Groom)', icon: '👨' },
                    { id: 'female', label: 'Female (Bride)', icon: '👩' }
                  ].map((g) => {
                    const isSelected = formData.gender === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, gender: g.id }));
                          // Auto advance to Full Name (Step 3)
                          setTimeout(() => setStep(3), 150);
                        }}
                        className={`p-5 rounded-3xl text-xs font-bold transition-all border cursor-pointer flex flex-col items-center justify-center gap-2 active:scale-95 ${
                          isSelected
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-md shadow-rose-500/10'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-3xl">{g.icon}</span>
                        <span className="text-sm font-bold">{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 3: FULL NAME
                ========================================================= */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Full Name</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your Full Name?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Enter the name as it appears on official records</p>
                </div>

                <div className="space-y-1 pt-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. Mohammad Tariq"
                      value={formData.fullName}
                      maxLength={60}
                      autoFocus
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^a-zA-Z\s.']/g, '').slice(0, 60);
                        setFormData(prev => ({ ...prev, fullName: clean }));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          nextStep();
                        }
                      }}
                      className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 outline-none focus:border-[#e21e5b] shadow-2xs"
                    />
                  </div>
                  <div className="flex justify-end pr-1">
                    <span className="text-[10px] font-bold text-slate-400">{formData.fullName.length}/60</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={nextStep}
                  className="w-full py-3.5 bg-[#e21e5b] hover:bg-[#ce1b53] text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md shadow-rose-500/20 transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Continue</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            {/* =========================================================
                SLIDE 4: EMAIL ADDRESS
                ========================================================= */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Contact</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your Email Address?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Used for match proposals and security alerts</p>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      placeholder="e.g. tariq@gmail.com"
                      value={formData.email}
                      maxLength={100}
                      autoFocus
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, email: e.target.value.slice(0, 100) }));
                        setEmailStatus({ available: null, message: '' });
                      }}
                      onBlur={handleEmailBlur}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          nextStep();
                        }
                      }}
                      className="w-full pl-11 pr-10 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 outline-none focus:border-[#e21e5b] shadow-2xs"
                    />
                    {emailChecking && (
                      <Loader2 size={16} className="animate-spin text-[#e21e5b] absolute right-3.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  <div className="flex justify-end pr-1">
                    <span className="text-[10px] font-bold text-slate-400">{formData.email.length}/100</span>
                  </div>
                  {emailStatus.message && (
                    <p className={`text-[11px] font-bold ${emailStatus.available ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {emailStatus.message}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={nextStep}
                  className="w-full py-3.5 bg-[#e21e5b] hover:bg-[#ce1b53] text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-md shadow-rose-500/20 transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Continue</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            {/* =========================================================
                SLIDE 5: MARITAL STATUS (AUTO-ADVANCE)
                ========================================================= */}
            {step === 5 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Personal Background</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your marital status?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your current marital status</p>
                </div>

                <div className="space-y-2 pt-1">
                  {(masterData.MARITAL_STATUS || []).map((opt) => {
                    const isSelected = formData.maritalStatusId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAutoAdvance('maritalStatusId', opt.id, 'maritalStatusText', opt.value)}
                        className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 6: DATE OF BIRTH (EXACT APP & SCREENSHOT DESIGN)
                ========================================================= */}
            {step === 6 && (
              <div className="space-y-5">
                <div className="text-left space-y-1">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    When is your birthday?
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Your age helps us find the right matches
                  </p>
                </div>

                {/* 1. Tap to select birthday Card */}
                <div
                  onClick={() => {
                    setTempDobDay(dobDay || '01');
                    setTempDobMonth(dobMonth || '01');
                    setTempDobYear(dobYear || '2000');
                    setDobPickerOpen(true);
                  }}
                  className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex items-center justify-between cursor-pointer hover:border-[#ff3366]/40 transition-all active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-[#ff3366] shrink-0">
                      <Calendar size={22} className="stroke-[2.2]" />
                    </div>
                    <div>
                      {dobDay && dobMonth && dobYear ? (
                        <>
                          <h4 className="text-sm sm:text-base font-bold text-slate-900">
                            {Number(dobDay)} {MONTHS.find(m => m.id === dobMonth)?.name} {dobYear}
                          </h4>
                          {calculatedAge !== null && (
                            <p className="text-xs text-slate-500 font-medium">Age: {calculatedAge} years</p>
                          )}
                        </>
                      ) : (
                        <h4 className="text-sm font-semibold text-slate-400">
                          Tap to select your birthday
                        </h4>
                      )}
                    </div>
                  </div>
                  <ChevronRight size={20} className="text-slate-400" />
                </div>

                {/* 2. Minimum Age Info Box */}
                <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-3.5 flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-[#ff3366] text-white flex items-center justify-center shrink-0">
                    <span className="text-xs font-black">!</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    You must be at least {formData.gender === 'male' ? MIN_MALE_AGE : MIN_FEMALE_AGE} years old to register
                  </span>
                </div>

                {/* 3. Continue Button */}
                <div className="pt-8">
                  <button
                    type="button"
                    onClick={nextStep}
                    className="w-full py-4 bg-gradient-to-r from-[#ff3366] to-[#e21e5b] text-white font-bold text-sm tracking-wide rounded-full shadow-lg shadow-rose-500/25 transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Continue</span>
                    <ChevronRight size={18} />
                  </button>
                </div>

                {/* 🌟 DATE PICKER BOTTOM SHEET MODAL (MATCHING SCREENSHOT 2) */}
                <AnimatePresence>
                  {dobPickerOpen && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
                      {/* Backdrop */}
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setDobPickerOpen(false)}
                        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                      />

                      {/* Sheet Content */}
                      <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="relative z-10 w-full max-w-md bg-white rounded-t-[32px] sm:rounded-3xl p-5 shadow-2xl space-y-4"
                      >
                        {/* Header */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <h3 className="text-base font-black text-slate-900">
                            Select Date of Birth
                          </h3>
                          <button
                            type="button"
                            onClick={() => setDobPickerOpen(false)}
                            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
                          >
                            <X size={16} />
                          </button>
                        </div>

                        {/* Three Picker Columns (Day, Month, Year) */}
                        <div className="grid grid-cols-3 gap-2 text-center py-2">
                          {/* Day Column */}
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                              Day
                            </span>
                            <div className="h-52 overflow-y-auto no-scrollbar space-y-1 py-1">
                              {Array.from({ length: daysInMonth }, (_, i) => {
                                const valStr = String(i + 1).padStart(2, '0');
                                const isCurrent = tempDobDay === valStr;
                                return (
                                  <button
                                    key={valStr}
                                    type="button"
                                    onClick={() => setTempDobDay(valStr)}
                                    className={`w-full py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                                      isCurrent
                                        ? 'bg-[#ff3366] text-white shadow-md shadow-rose-500/25'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                    }`}
                                  >
                                    {i + 1}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Month Column */}
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                              Month
                            </span>
                            <div className="h-52 overflow-y-auto no-scrollbar space-y-1 py-1">
                              {MONTHS.map((m) => {
                                const isCurrent = tempDobMonth === m.id;
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setTempDobMonth(m.id)}
                                    className={`w-full py-2 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer truncate ${
                                      isCurrent
                                        ? 'bg-[#ff3366] text-white shadow-md shadow-rose-500/25'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                    }`}
                                  >
                                    {m.name}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Year Column */}
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                              Year
                            </span>
                            <div className="h-52 overflow-y-auto no-scrollbar space-y-1 py-1">
                              {dobYears.map((yr) => {
                                const isCurrent = tempDobYear === yr;
                                return (
                                  <button
                                    key={yr}
                                    type="button"
                                    onClick={() => setTempDobYear(yr)}
                                    className={`w-full py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                                      isCurrent
                                        ? 'bg-[#ff3366] text-white shadow-md shadow-rose-500/25'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                    }`}
                                  >
                                    {yr}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Confirm Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setDobDay(tempDobDay);
                            setDobMonth(tempDobMonth);
                            setDobYear(tempDobYear);
                            setDobSelected(true);
                              setFormData(prev => ({
                                ...prev,
                                dob: `${tempDobYear}-${tempDobMonth}-${tempDobDay}`
                              }));
                            setDobPickerOpen(false);
                          }}
                          className="w-full py-3.5 bg-gradient-to-r from-[#ff3366] to-[#e21e5b] text-white font-bold text-sm uppercase tracking-wider rounded-full shadow-lg shadow-rose-500/25 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          CONFIRM
                        </button>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* =========================================================
                SLIDE 7: HEIGHT (AUTO-ADVANCE)
                ========================================================= */}
            {step === 7 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Physical Attributes</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your height?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your approximate height</p>
                </div>

                <div className="max-h-[56vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {HEIGHT_OPTIONS.map((hStr) => {
                    const isSelected = formData.height === hStr;
                    return (
                      <button
                        key={hStr}
                        type="button"
                        onClick={() => handleSimpleAdvance('height', hStr)}
                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs font-semibold">{hStr}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 8: SECT (AUTO-ADVANCE)
                ========================================================= */}
            {step === 8 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Community</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Which sect do you follow?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Tap your sect to continue</p>
                </div>

                <div className="space-y-2 pt-1">
                  {(masterData.SECTS || []).map((opt) => {
                    const isSelected = formData.sectId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAutoAdvance('sectId', opt.id, 'sectText', opt.value)}
                        className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 9: MASLAK (AUTO-ADVANCE)
                ========================================================= */}
            {step === 9 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Community</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Which maslak do you follow?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your school of thought</p>
                </div>

                <div className="max-h-[56vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {(masterData.MASLAKS || []).map((opt) => {
                    const isSelected = formData.maslakId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAutoAdvance('maslakId', opt.id, 'maslakText', opt.value)}
                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 10: CASTE / BIRADARI (AUTO-ADVANCE WITH SEARCH)
                ========================================================= */}
            {step === 10 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Roots & Heritage</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your caste / biradari?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Search or select your biradari</p>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search caste / biradari..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#e21e5b]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="max-h-[50vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {filteredCastes.map((opt) => {
                    const isSelected = formData.casteId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAutoAdvance('casteId', opt.id, 'casteText', opt.value)}
                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 11: COUNTRY (SEPARATE PAGE WITH SEARCH & AUTO-ADVANCE)
                ========================================================= */}
            {step === 11 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Location Details</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Which country do you live in?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">
                    Search or select your country of residence
                  </p>
                </div>

                {/* Country Search Bar */}
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search country..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#e21e5b]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="max-h-[52vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {countries.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                      <Loader2 size={24} className="animate-spin text-[#e21e5b]" />
                      <p className="text-xs font-bold">Loading countries...</p>
                    </div>
                  ) : filteredCountries.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 space-y-1">
                      <p className="text-xs font-bold">No countries found.</p>
                    </div>
                  ) : (
                    filteredCountries.map((cnt) => {
                      const isSelected = String(formData.countryId) === String(cnt.id);
                      return (
                        <button
                          key={String(cnt.id)}
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              stateId: '',
                              stateText: '',
                              cityId: '',
                              cityText: '',
                            }));
                            setSearchQuery('');
                            handleAutoAdvance('countryId', cnt.id, 'countryText', cnt.value);
                          }}
                          className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                            isSelected
                              ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <MapPin size={15} className={isSelected ? 'text-[#e21e5b]' : 'text-slate-400'} />
                            <span className="text-xs tracking-wide">{cnt.value}</span>
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                            isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                          }`}>
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 12: STATE (SEPARATE PAGE WITH SEARCH & AUTO-ADVANCE)
                ========================================================= */}
            {step === 12 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Location Details</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Which state in {formData.countryText || 'your country'}?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">
                    Search or select your residential state
                  </p>
                </div>

                {/* State Search Bar */}
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search state..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#e21e5b]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="max-h-[52vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {loadingStates ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                      <Loader2 size={24} className="animate-spin text-[#e21e5b]" />
                      <p className="text-xs font-bold">Loading states...</p>
                    </div>
                  ) : filteredStates.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 space-y-1">
                      <p className="text-xs font-bold">No states found.</p>
                      <p className="text-[11px] text-slate-400">Try searching or go back to select another country.</p>
                    </div>
                  ) : (
                    filteredStates.map((st) => {
                      const isSelected = String(formData.stateId) === String(st.id);
                      return (
                        <button
                          key={String(st.id)}
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, cityId: '', cityText: '' }));
                            setSearchQuery('');
                            handleAutoAdvance('stateId', st.id, 'stateText', st.value);
                          }}
                          className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                            isSelected 
                              ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <MapPin size={15} className={isSelected ? 'text-[#e21e5b]' : 'text-slate-400'} />
                            <span className="text-xs uppercase tracking-wide">{st.value}</span>
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                            isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                          }`}>
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 13: CITY (SEPARATE PAGE WITH SEARCH & AUTO-ADVANCE)
                ========================================================= */}
            {step === 13 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Location Details</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Which city in {formData.stateText || 'your state'}?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your current residential city</p>
                </div>

                {/* City Search Bar */}
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search city..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#e21e5b]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="max-h-[52vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {loadingCities ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                      <Loader2 size={24} className="animate-spin text-[#e21e5b]" />
                      <p className="text-xs font-bold">Loading cities...</p>
                    </div>
                  ) : filteredCities.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 space-y-1">
                      <p className="text-xs font-bold">No cities found.</p>
                      <p className="text-[11px] text-slate-400">Try searching or go back to re-select state.</p>
                    </div>
                  ) : (
                    filteredCities.map((ct) => {
                      const isSelected = String(formData.cityId) === String(ct.id);
                      return (
                        <button
                          key={String(ct.id)}
                          type="button"
                          onClick={() => handleAutoAdvance('cityId', ct.id, 'cityText', ct.value)}
                          className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                            isSelected 
                              ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <MapPin size={15} className={isSelected ? 'text-[#e21e5b]' : 'text-slate-400'} />
                            <span className="text-xs uppercase tracking-wide">{ct.value}</span>
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                            isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                          }`}>
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 14: EDUCATION LEVEL (AUTO-ADVANCE)
                ========================================================= */}
            {step === 14 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Education</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your highest qualification?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your highest degree</p>
                </div>

                <div className="max-h-[56vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {(masterData.EDUCATIONS || []).map((opt) => {
                    const isSelected = formData.educationId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAutoAdvance('educationId', opt.id, 'educationText', opt.value)}
                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 15: EMPLOYMENT SECTOR (AUTO-ADVANCE)
                ========================================================= */}
            {step === 15 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Career</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    Where do you work?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your employment sector</p>
                </div>

                <div className="space-y-2 pt-1">
                  {(masterData.EMPLOYMENT_SECTORS || []).map((opt) => {
                    const isSelected = formData.employmentSectorId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAutoAdvance('employmentSectorId', opt.id, 'employmentSectorText', opt.value)}
                        className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 16: PROFESSION / OCCUPATION (AUTO-ADVANCE)
                ========================================================= */}
            {step === 16 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Career</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your profession?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your job role / occupation</p>
                </div>

                <div className="max-h-[56vh] overflow-y-auto space-y-1.5 pr-1 no-scrollbar pt-1">
                  {(masterData.OCCUPATIONS || []).map((opt) => {
                    const isSelected = formData.occupationId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAutoAdvance('occupationId', opt.id, 'occupationText', opt.value)}
                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 17: ANNUAL INCOME (AUTO-ADVANCE)
                ========================================================= */}
            {step === 17 && (
              <div className="space-y-3">
                <div className="text-left space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#e21e5b]">Financials</span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    What is your annual income?
                  </h2>
                  <p className="text-[11px] text-slate-500 font-normal">Select your approximate income range</p>
                </div>

                <div className="space-y-2 pt-1">
                  {(masterData.INCOME_RANGES || []).map((opt) => {
                    const isSelected = formData.income === opt.value;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSimpleAdvance('income', opt.value)}
                        className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all active:scale-[0.99] cursor-pointer ${
                          isSelected 
                            ? 'border-[#e21e5b] bg-rose-50/70 text-[#e21e5b] font-bold shadow-2xs' 
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium'
                        }`}
                      >
                        <span className="text-xs uppercase tracking-wide">{opt.value}</span>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          isSelected ? 'bg-[#e21e5b] text-white shadow-2xs' : 'border border-slate-300'
                        }`}>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================
                SLIDE 18: DESIGN 3 — ROYAL PEARL PHOTO UPLOAD, INLINE MISMATCH & 1-LINE PRIVACY
                ========================================================= */}
            {step === 18 && (() => {
              const privacyOptions = (masterData.PHOTO_PRIVACY && masterData.PHOTO_PRIVACY.length > 0
                ? masterData.PHOTO_PRIVACY.map((opt: any) => {
                    const val = String(opt.value || opt.Value || opt.displayName || opt.id || 'All Members').trim();
                    return { id: String(opt.id || val), value: val, label: val };
                  })
                : [
                    { id: '1', value: 'All Members', label: 'All Members' },
                    { id: '2', value: 'Premium Only', label: 'Premium Only' },
                    { id: '3', value: 'Only Approved', label: 'Only Approved' },
                  ]
              ).slice(0, 3);

              return (
                <div className="space-y-4">
                  {/* Royal Pearl Header */}
                  <div className="text-left space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#e21e5b]">
                        Final Step • Optional
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold tracking-tight">
                        <Sparkles size={10} />
                        +20% Matches
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                      Add your profile photos
                    </h2>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <p className="text-[11.5px] text-slate-500 font-medium">
                        Upload up to 4 clear solo photos ({activePhotosList.length}/4 added), or skip for now.
                      </p>
                      <button
                        type="button"
                        onClick={() => setGuidelinesOpen(true)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-rose-200/80 text-[10.5px] font-bold text-[#e21e5b] hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Info size={11} strokeWidth={2.5} />
                        <span>Guidelines</span>
                      </button>
                    </div>
                  </div>

                  {/* HIDDEN FILE PICKER */}
                  <input
                    type="file"
                    id="final-photo-picker"
                    hidden
                    accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.jfif,.bmp,.gif,.tiff"
                    onChange={handlePhotoSelect}
                  />

                  {/* ROYAL PEARL 2x2 PHOTO UPLOAD CARD */}
                  <div className={`bg-[#FFFDFB] rounded-[24px] p-4 border border-[#FDE4EC] shadow-[0_8px_30px_rgba(226,30,91,0.06)] space-y-3.5 text-center transition-opacity ${loading ? 'pointer-events-none select-none opacity-75' : ''}`}>

                    {/* Inline Red Mismatch Banner (shown when ArcFace rejects a slot) */}
                    {failedPhotoSlot && (
                      <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-left">
                        <div className="w-7 h-7 rounded-full bg-[#E11D48] text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-black">
                          !
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[12px] font-extrabold text-[#9F1239] leading-snug">
                            Photo #{failedPhotoSlot.index + 1} doesn&apos;t match your selfie
                          </div>
                          <p className="text-[11px] text-[#BE123C] font-medium leading-snug mt-0.5">
                            {failedPhotoSlot.message}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => triggerSlotPicker(failedPhotoSlot.index)}
                          className="shrink-0 px-2.5 py-1 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white text-[10.5px] font-extrabold transition-colors cursor-pointer"
                        >
                          Replace
                        </button>
                      </div>
                    )}

                    {/* DESIGN 3: COMPACT MAIN PHOTO PREVIEW + 4-SLOT HORIZONTAL STRIP */}
                    {(() => {
                      const mainSlot = photoSlots[0];
                      const isMainValidating = validatingSlotIndex === 0;
                      const isMainFailed = failedPhotoSlot?.index === 0 && !!mainSlot;
                      return (
                        <div className="space-y-2.5">
                          {/* Compact Main Photo Upload Box */}
                          <div
                            onClick={() => !loading && !isMainValidating && triggerSlotPicker(0)}
                            className={`relative w-full h-[155px] sm:h-[175px] rounded-2xl overflow-hidden cursor-pointer transition-all flex flex-col items-center justify-center ${
                              isMainFailed
                                ? 'border-2 border-[#E11D48] bg-slate-900'
                                : mainSlot
                                  ? 'border-2 border-[#e21e5b] bg-slate-900'
                                  : 'border-[1.5px] border-dashed border-[#F4A6BE] bg-[#FFF7FA] hover:border-[#e21e5b]'
                            }`}
                          >
                            {isMainValidating ? (
                              <div className="flex flex-col items-center gap-1.5">
                                <Loader2 size={22} className="animate-spin text-[#e21e5b]" />
                                <span className="text-[11px] font-extrabold text-[#e21e5b]">Scanning Face...</span>
                              </div>
                            ) : mainSlot ? (
                              <>
                                <img
                                  src={mainSlot.previewUrl}
                                  alt="Main profile photo"
                                  className={`w-full h-full object-cover object-top ${isMainFailed ? 'brightness-75' : ''}`}
                                />
                                <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-white/95 text-emerald-700 text-[10px] font-extrabold shadow-xs">
                                  Main Photo
                                </span>
                                <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[10.5px] font-bold">
                                  Change photo
                                </span>
                              </>
                            ) : (
                              <div className="flex flex-col items-center gap-1.5 px-4">
                                <div className="w-11 h-11 rounded-full bg-[#e21e5b]/10 text-[#e21e5b] flex items-center justify-center">
                                  <Camera size={22} />
                                </div>
                                <span className="text-[12.5px] font-extrabold text-[#e21e5b]">
                                  Tap to Upload Main Photo
                                </span>
                                <span className="text-[10.5px] text-slate-500">
                                  Upload up to 4 clear solo photos
                                </span>
                              </div>
                            )}
                          </div>

                          {/* 4 Compact Square Slots in 1 Row */}
                          <div className="grid grid-cols-4 gap-2">
                            {[0, 1, 2, 3].map((slotIdx) => {
                              const slotItem = photoSlots[slotIdx];
                              const isValidating = validatingSlotIndex === slotIdx;
                              const isFailed = failedPhotoSlot?.index === slotIdx && !!slotItem;
                              return (
                                <div
                                  key={slotIdx}
                                  onClick={() => !loading && !isValidating && triggerSlotPicker(slotIdx)}
                                  className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer transition-all flex flex-col items-center justify-center ${
                                    isFailed
                                      ? 'border-2 border-[#E11D48] bg-slate-900'
                                      : slotItem
                                        ? slotIdx === 0
                                          ? 'border-2 border-[#e21e5b] bg-slate-900'
                                          : 'border border-rose-200 bg-slate-900'
                                        : 'border border-dashed border-[#F4A6BE] bg-[#FFF8FA] hover:border-[#e21e5b]'
                                  }`}
                                >
                                  {isValidating ? (
                                    <Loader2 size={16} className="animate-spin text-[#e21e5b]" />
                                  ) : slotItem ? (
                                    <>
                                      <img
                                        src={slotItem.previewUrl}
                                        alt={`Photo ${slotIdx + 1}`}
                                        className="w-full h-full object-cover object-top"
                                      />
                                      <button
                                        type="button"
                                        disabled={loading}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRemoveSlotPhoto(slotIdx);
                                        }}
                                        className="absolute top-1 right-1 z-20 w-5 h-5 rounded-full bg-black/70 text-white hover:bg-rose-600 flex items-center justify-center cursor-pointer"
                                        title="Remove photo"
                                      >
                                        <X size={11} />
                                      </button>
                                      {slotIdx === 0 && (
                                        <span className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[9px] font-bold py-0.5 text-center">
                                          Main
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <div className="flex flex-col items-center justify-center text-[#e21e5b]">
                                      <Plus size={18} strokeWidth={2.4} />
                                      {slotIdx === 0 && (
                                        <span className="text-[9px] font-extrabold leading-none mt-0.5">Main</span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* DESIGN 2: SELECT PICTURE PRIVACY (3 Sleek Rounded Radio Cards) */}
                    <div className="pt-1 space-y-2 text-left">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 px-0.5">
                        SELECT PICTURE PRIVACY
                      </div>
                      <div className="space-y-2">
                        {privacyOptions.map((opt) => {
                          const curLower = String(formData.photoPrivacy || '').trim().toLowerCase();
                          const optLower = opt.value.toLowerCase();
                          const isSel = curLower === optLower || curLower === opt.id.toLowerCase();
                          const isPremium = optLower.includes('premium') || optLower.includes('vip');
                          const isApproved = optLower.includes('approve') || optLower.includes('request') || optLower.includes('only');
                          const icon = isPremium ? '👑' : isApproved ? '🔒' : '🌐';
                          const subtitle = isPremium
                            ? 'Blurred for free users'
                            : isApproved
                              ? 'Blurred until you approve'
                              : 'Visible to everyone';
                          const displayLabel = isPremium
                            ? 'Premium Members'
                            : isApproved
                              ? 'Members I Approve'
                              : 'All Members';

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setFormData((p) => ({ ...p, photoPrivacy: opt.value }))}
                              className={`w-full px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                                isSel
                                  ? 'bg-[#FFF1F5] border-[1.6px] border-[#e21e5b] shadow-2xs'
                                  : 'bg-white border-slate-200 hover:border-rose-200'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className={`text-[13px] font-extrabold flex items-center gap-1.5 leading-tight ${isSel ? 'text-[#be123c]' : 'text-slate-900'}`}>
                                  <span>{icon}</span>
                                  <span>{opt.label || displayLabel}</span>
                                </div>
                                <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                                  {subtitle}
                                </div>
                              </div>
                              <span
                                className={`w-[18px] h-[18px] rounded-full border-[1.8px] flex items-center justify-center shrink-0 ${
                                  isSel ? 'border-[#e21e5b]' : 'border-slate-300'
                                }`}
                              >
                                {isSel && <span className="w-2.5 h-2.5 rounded-full bg-[#e21e5b]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Final Submit Button (Safe-Area Bottom Padding so Mobile Nav Bar NEVER covers it!) */}
                    <div className="pt-1 pb-[max(env(safe-area-inset-bottom,20px),24px)] space-y-2">
                      <button
                        type="button"
                        onClick={handleFinalSubmit}
                        disabled={loading || validatingSlotIndex !== null}
                        className="w-full py-3.5 bg-[#e21e5b] hover:bg-[#ce1b53] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-[0_10px_22px_rgba(226,30,91,0.28)] transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin text-white" />
                            <span>{submitStatus || "Saving..."}</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={15} className="text-amber-300" />
                            <span>Finish Profile</span>
                          </>
                        )}
                      </button>

                      <span className="text-[10px] text-slate-400 font-medium block">
                        🔒 Mobile OTP Screened &amp; Privacy-First Matrimony Network
                      </span>
                    </div>

                  </div>
                </div>
              );
            })()}

          </motion.div>
        </AnimatePresence>
      </main>

      {/* 🌟 PRIVACY BOTTOM SHEET / MODAL */}
      <AnimatePresence>
        {privacySheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5 shadow-2xl text-left"
            >
              <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">Who can see my photo</h3>
                <button
                  type="button"
                  onClick={() => setPrivacySheetOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2.5">
                {(masterData.PHOTO_PRIVACY && masterData.PHOTO_PRIVACY.length > 0 ? masterData.PHOTO_PRIVACY.map((opt: any) => {
                  const val = String(opt.value || opt.Value || opt.displayName || opt.id || 'All Members').trim();
                  const lower = val.toLowerCase();
                  const desc = opt.description || (
                    lower.includes('premium') || lower.includes('vip') || lower.includes('connected') || lower.includes('accepted')
                      ? 'Visible only to verified paid VIP / accepted connections'
                      : lower.includes('approved') || lower.includes('request') || lower.includes('parda')
                        ? 'Photos stay blurred until you approve a photo request'
                        : 'Visible to all registered members (Recommended for faster proposals)'
                  );
                  return { ...opt, id: String(opt.id || val), value: val, displayName: val, description: desc };
                }) : [
                  { id: '1', value: 'All Members', displayName: 'All Members', description: 'Visible to all registered members (Recommended for faster proposals)' },
                  { id: '2', value: 'Premium Only', displayName: 'Premium Only', description: 'Visible only to verified paid VIP subscribers' },
                  { id: '3', value: 'Only Approved', displayName: 'Only Approved', description: 'Photos stay blurred until you approve a photo request' }
                ]).map((opt: any) => {
                  const optVal = String(opt.value || opt.displayName || '').trim();
                  const optId = String(opt.id || '').trim();
                  const optTitle = String(opt.displayName || optVal).trim();
                  const optDesc = String(opt.description || 'Photo privacy setting');
                  const curLower = String(formData.photoPrivacy || '').trim().toLowerCase();
                  const isSel = curLower === optVal.toLowerCase() || curLower === optId.toLowerCase();
                  return (
                    <button
                      key={opt.id || optVal}
                      type="button"
                      onClick={() => {
                        setFormData(p => ({ ...p, photoPrivacy: optVal }));
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        isSel ? 'border-[#e21e5b] bg-rose-50/50 shadow-sm' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className={`text-sm font-bold ${isSel ? 'text-[#e21e5b]' : 'text-slate-800'}`}>
                          {optTitle}
                        </div>
                        <div className="text-xs text-slate-500">
                          {optDesc}
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                        isSel ? 'border-[#e21e5b] bg-[#e21e5b]' : 'border-slate-300'
                      }`}>
                        {isSel && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-400 text-center pt-1">
                You can change this later in your privacy settings
              </p>

              <button
                type="button"
                onClick={() => setPrivacySheetOpen(false)}
                className="w-full py-3 rounded-full bg-[#e21e5b] hover:bg-[#c9184e] text-white font-bold text-sm shadow-md transition-all cursor-pointer active:scale-98"
              >
                Save
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 🌟 AI PHOTO GUIDELINES & REJECTION MODALS */}
      <PhotoGuidelinesModal
        open={guidelinesOpen}
        onClose={() => setGuidelinesOpen(false)}
      />

      <LiveOvalSelfieScannerModal
        open={selfieScannerOpen}
        verifying={selfieVerifying}
        statusText="Matching live selfie with your photos..."
        onCaptureSelfie={handleSelfieCapturedForCompleteProfile}
        onClose={() => !selfieVerifying && setSelfieScannerOpen(false)}
      />

      <PhotoRejectedModal
        open={rejectedModal.open}
        photoPreviewUrl={rejectedModal.previewUrl}
        errorCode={rejectedModal.errorCode}
        message={rejectedModal.message}
        onClose={() => setRejectedModal((p) => ({ ...p, open: false }))}
        onChangePhoto={() => {
          const slotToPick = rejectedModal.slotIndex;
          setRejectedModal((p) => ({ ...p, open: false }));
          setTimeout(() => triggerSlotPicker(slotToPick), 150);
        }}
      />

      {/* 🔒 FULL-SCREEN SUBMIT LOCK OVERLAY (Prevents ANY edits/deletes while saving) */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-white/85 backdrop-blur-xs flex items-center justify-center p-6 select-none"
          >
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_16px_45px_rgba(15,23,42,0.12)] px-7 py-6 max-w-xs w-full text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF1F5] text-[#e21e5b] flex items-center justify-center mx-auto">
                <Loader2 size={24} className="animate-spin" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {submitStatus || 'Saving your profile...'}
                </h3>
                <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                  Please wait a moment. Do not refresh or close this screen.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="h-4" />
    </div>
  );
}
