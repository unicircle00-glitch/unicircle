import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { GraduationCap, Users, BookOpen, ArrowLeft, Upload, X, Check } from 'lucide-react';
import ActivityRegistrationForm from '@/components/ActivityRegistrationForm';
import PrivacyTermsCheckbox from '@/components/PrivacyTermsCheckbox';
import BackButton from '@/components/BackButton';
import ProfileImageUpload from '@/components/ProfileImageUpload';


type UserType = 'student' | 'activity' | 'tutor';

interface UserTypeOption {
  value: UserType;
  label: string;
  description: string;
  icon: JSX.Element;
}

const userTypes: UserTypeOption[] = [
  {
    value: 'student',
    label: 'Studente',
    description: 'Accedi agli eventi, trova tutor e connettiti con altri studenti',
    icon: <GraduationCap className="w-8 h-8" />
  },
  {
    value: 'activity',
    label: 'Attività',
    description: 'Organizza eventi e attività per la comunità universitaria',
    icon: <Users className="w-8 h-8" />
  },
  {
    value: 'tutor',
    label: 'Tutor',
    description: 'Offri supporto e tutoraggio agli studenti',
    icon: <BookOpen className="w-8 h-8" />
  }
];

const activityCategories = [
  'Bar',
  'Ristorante', 
  'Pizzeria',
  'Pub/Birreria',
  'Club/Discoteca',
  'Palestra/Fitness',
  'Club Sportivo',
  'Centro Studi',
  'Biblioteca',
  'Coworking',
  'Negozio',
  'Servizi Universitari',
  'Altro'
];

const onlineActivityCategories = [
  'Formazione e Corsi',
  'Intrattenimento',
  'Sport Digitale', 
  'Servizi Online',
  'Community e Forum',
  'E-commerce',
  'Consulenza',
  'Tecnologia',
  'Arte e Creatività',
  'Benessere',
  'Finanza',
  'Altro'
];

const weekDays = [
  { key: 'monday', label: 'Lunedì' },
  { key: 'tuesday', label: 'Martedì' },
  { key: 'wednesday', label: 'Mercoledì' },
  { key: 'thursday', label: 'Giovedì' },
  { key: 'friday', label: 'Venerdì' },
  { key: 'saturday', label: 'Sabato' },
  { key: 'sunday', label: 'Domenica' }
];

const Auth = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'register' | 'select-type' | 'forgot-password' | 'resend-confirmation'>('login');
  const [selectedType, setSelectedType] = useState<UserType>('student');
  const [activitySubtype, setActivitySubtype] = useState<'physical' | 'online'>('physical');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [confirmationEmail, setConfirmationEmail] = useState('');
  
  // Privacy and terms acceptance
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [privacyError, setPrivacyError] = useState('');
  
  // Student-specific fields
  const [nickname, setNickname] = useState('');
  const [nicknameAvailable, setNicknameAvailable] = useState<boolean | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [university, setUniversity] = useState('');
  const [faculty, setFaculty] = useState('');
  const [enrollmentYear, setEnrollmentYear] = useState('');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState('');
  const [socialContact, setSocialContact] = useState('');
  const [city, setCity] = useState('');
  const [cities, setCities] = useState<Array<{ id: string; name: string }>>([]);
  
  // Profile image states
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string>('');
  const [profileImagePreview, setProfileImagePreview] = useState<string>('');
  
  // Privacy settings
  const [privacySettings, setPrivacySettings] = useState({
    show_full_name: true,
    show_university: true,
    show_faculty: true,
    show_enrollment_year: true,
    show_bio: true,
    show_interests: true,
    show_social_contact: false,
    show_city: true
  });
  
  // Activity-specific fields
  const [activityName, setActivityName] = useState('');
  const [activityNameAvailable, setActivityNameAvailable] = useState<boolean | null>(null);
  const [activityCategory, setActivityCategory] = useState('');
  const [activityDescription, setActivityDescription] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [addressCoordinates, setAddressCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [addressCity, setAddressCity] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [openingHours, setOpeningHours] = useState({
    monday: { open: '', close: '', closed: false },
    tuesday: { open: '', close: '', closed: false },
    wednesday: { open: '', close: '', closed: false },
    thursday: { open: '', close: '', closed: false },
    friday: { open: '', close: '', closed: false },
    saturday: { open: '', close: '', closed: false },
    sunday: { open: '', close: '', closed: false }
  });
  const [socialLinks, setSocialLinks] = useState({
    instagram: '',
    facebook: '',
    tiktok: '',
    linkedin: ''
  });
  
  // Tutor-specific fields
  const [subjectsTaught, setSubjectsTaught] = useState<string[]>([]);
  const [newSubject, setNewSubject] = useState('');
  const [tutorUniversity, setTutorUniversity] = useState('');
  const [tutorDegree, setTutorDegree] = useState('');
  const [tutorBio, setTutorBio] = useState('');
  const [experienceCertifications, setExperienceCertifications] = useState('');
  const [tutorHourlyRate, setTutorHourlyRate] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [availabilitySchedule, setAvailabilitySchedule] = useState({
    monday: { available: false, from: '', to: '' },
    tuesday: { available: false, from: '', to: '' },
    wednesday: { available: false, from: '', to: '' },
    thursday: { available: false, from: '', to: '' },
    friday: { available: false, from: '', to: '' },
    saturday: { available: false, from: '', to: '' },
    sunday: { available: false, from: '', to: '' }
  });
  const [tutorSocialContact, setTutorSocialContact] = useState('');
  const [tutorWebsite, setTutorWebsite] = useState('');
  
  const { signIn, signUp, user, resetPasswordForEmail } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  // Check for URL parameters to set initial mode
  useEffect(() => {
    const modeParam = searchParams.get('mode');
    const typeParam = searchParams.get('type');
    const subtypeParam = searchParams.get('subtype');
    
    if (modeParam === 'register') {
      setMode('select-type');
      
      // Pre-select user type if specified
      if (typeParam === 'student' || typeParam === 'activity' || typeParam === 'tutor') {
        setSelectedType(typeParam as UserType);
        
        // Pre-select activity subtype if specified
        if (typeParam === 'activity' && (subtypeParam === 'physical' || subtypeParam === 'online')) {
          setActivitySubtype(subtypeParam);
        }
      }
    }
  }, [searchParams]);

  // Fetch cities for the dropdown
  useEffect(() => {
    const fetchCities = async () => {
      try {
        const { data, error } = await supabase
          .from('cities')
          .select('id, name')
          .order('name');
        
        if (error) throw error;
        setCities(data || []);
      } catch (error) {
        console.error('Error fetching cities:', error);
        toast.error('Errore nel caricamento delle città');
      }
    };

    fetchCities();
  }, []);

  // Check nickname availability
  const checkNicknameAvailability = async (nicknameValue: string): Promise<boolean | null> => {
    if (!nicknameValue || nicknameValue.length < 3) {
      setNicknameAvailable(null);
      return null;
    }
    
    try {
      const { data, error } = await supabase.rpc('is_nickname_available', {
        nickname_to_check: nicknameValue
      });
      
      if (error) throw error;
      setNicknameAvailable(data);
      return data;
    } catch (error) {
      console.error('Error checking nickname:', error);
      setNicknameAvailable(null);
      return null;
    }
  };

  // Check activity name availability
  const checkActivityNameAvailability = async (activityNameValue: string): Promise<boolean | null> => {
    if (!activityNameValue || activityNameValue.length < 2) {
      setActivityNameAvailable(null);
      return null;
    }
    
    try {
      const { data, error } = await supabase.rpc('is_activity_name_available', {
        activity_name_to_check: activityNameValue
      });
      
      if (error) throw error;
      setActivityNameAvailable(data);
      return data;
    } catch (error) {
      console.error('Error checking activity name:', error);
      setActivityNameAvailable(null);
      return null;
    }
  };

  const handleProfileImageUpload = (imageUrl: string) => {
    console.log('✅ Profile image uploaded:', imageUrl);
    setProfileImageUrl(imageUrl);
    setProfileImagePreview(imageUrl);
  };

  const handleProfileImageError = (error: string) => {
    console.error('❌ Profile image upload error:', error);
    toast.error(error);
  };

  // Legacy support removed - use ProfileImageUpload component instead

  // Handle subjects for tutors
  const addSubject = () => {
    if (newSubject.trim() && !subjectsTaught.includes(newSubject.trim())) {
      setSubjectsTaught([...subjectsTaught, newSubject.trim()]);
      setNewSubject('');
    }
  };

  const removeSubject = (subject: string) => {
    setSubjectsTaught(subjectsTaught.filter(s => s !== subject));
  };

  const handleKeyPressSubject = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSubject();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await signIn(email, password);
    
    if (error) {
      // Check if error is related to email confirmation
      if (error.message?.includes('Email not confirmed') || error.message?.includes('email_not_confirmed')) {
        toast.error('Devi confermare la tua email per accedere.', {
          action: {
            label: 'Rimanda email di conferma',
            onClick: () => setMode('resend-confirmation'),
          },
        });
      } else {
        toast.error('Errore durante il login: ' + error.message);
      }
    } else {
      toast.success('Login effettuato con successo!');
      navigate('/');
    }
    
    setLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      toast.error('Inserisci il tuo indirizzo email');
      return;
    }

    setLoading(true);

    const { error } = await resetPasswordForEmail(resetEmail);

    if (error) {
      toast.error('Errore durante il reset della password: ' + error.message);
    } else {
      toast.success('Se l\'email è registrata, riceverai le istruzioni per reimpostare la password');
      setMode('login');
      setResetEmail('');
    }

    setLoading(false);
  };

  const handleResendConfirmation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationEmail) {
      toast.error('Inserisci il tuo indirizzo email');
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: confirmationEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
      }
    });

    if (error) {
      toast.error('Errore durante l\'invio dell\'email: ' + error.message);
    } else {
      toast.success('Email di conferma inviata! Controlla la tua casella di posta');
      setMode('login');
      setConfirmationEmail('');
    }

    setLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate privacy acceptance for registration
    if (!privacyAccepted) {
      setPrivacyError('Devi accettare i Termini e Condizioni, Privacy Policy e Cookie Policy per registrarti');
      return;
    }
    
    setPrivacyError('');
    setLoading(true);

    // Validate required fields for students
    if (selectedType === 'student') {
      if (!nickname || !firstName || !lastName || !university || !faculty || !city) {
        toast.error('Compila tutti i campi obbligatori');
        setLoading(false);
        return;
      }

      if (!city || city === '') {
        toast.error('Seleziona una città per continuare');
        setLoading(false);
        return;
      }
      
      if (nicknameAvailable === false) {
        toast.error('Il nickname scelto non è disponibile');
        setLoading(false);
        return;
      }
      
      if (nicknameAvailable === null) {
        const availability = await checkNicknameAvailability(nickname);
        if (availability === false) {
          toast.error('Il nickname scelto non è disponibile');
          setLoading(false);
          return;
        }
        if (availability === null) {
          toast.error('Impossibile verificare la disponibilità del nickname');
          setLoading(false);
          return;
        }
      }
    }

    // Validate required fields for activities
    if (selectedType === 'activity') {
      if (activitySubtype === 'physical') {
        // Physical activity validation
        if (!activityName || !activityCategory || !fullAddress || !addressCity || !contactEmail || !contactPhone) {
          toast.error('Compila tutti i campi obbligatori per l\'attività fisica');
          setLoading(false);
          return;
        }
      } else {
        // Online activity validation
        if (!activityName || !activityCategory || !activityDescription || !website || !contactEmail) {
          toast.error('Compila tutti i campi obbligatori per l\'attività online');
          setLoading(false);
          return;
        }
        
        // Validate website URL format
        const urlRegex = /^https?:\/\/.+/;
        if (!urlRegex.test(website)) {
          toast.error('Inserisci un URL valido per il sito web (deve iniziare con http:// o https://)');
          setLoading(false);
          return;
        }
      }

      if (!profileImageUrl && !profileImagePreview) {
        toast.error('È richiesto caricare il logo dell\'attività');
        setLoading(false);
        return;
      }
      
      if (activityNameAvailable === false) {
        toast.error('Il nome attività scelto non è disponibile');
        setLoading(false);
        return;
      }
      
      if (activityNameAvailable === null) {
        const availability = await checkActivityNameAvailability(activityName);
        if (availability === false) {
          toast.error('Il nome attività scelto non è disponibile');
          setLoading(false);
          return;
        }
        if (availability === null) {
          toast.error('Impossibile verificare la disponibilità del nome attività');
          setLoading(false);
          return;
        }
      }

      // Validate email format for activities
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contactEmail)) {
        toast.error('Inserisci un indirizzo email valido');
        setLoading(false);
        return;
      }

      // Validate phone format for physical activities only
      if (activitySubtype === 'physical') {
        const phoneRegex = /^[\d\s\-\+\(\)]+$/;
        if (!phoneRegex.test(contactPhone)) {
          toast.error('Inserisci un numero di telefono valido');
          setLoading(false);
          return;
        }
      }
    }

    // Validate required fields for tutors
    if (selectedType === 'tutor') {
      if (!fullName || !tutorUniversity || !tutorDegree || !tutorBio) {
        toast.error('Compila tutti i campi obbligatori per il tutor');
        setLoading(false);
        return;
      }

      if (subjectsTaught.length === 0) {
        toast.error('Aggiungi almeno una materia insegnata');
        setLoading(false);
        return;
      }

      if (!tutorHourlyRate && !priceRange) {
        toast.error('Inserisci il prezzo orario o un range di prezzo');
        setLoading(false);
        return;
      }
    }

    let avatarUrl = profileImageUrl;

    const userData: any = {
      user_type: selectedType,
      display_name: selectedType === 'student' ? nickname : (selectedType === 'activity' ? activityName : fullName.split(' ')[0]),
      avatar_url: avatarUrl
    };

    // Add student-specific data
    if (selectedType === 'student') {
      userData.nickname = nickname;
      userData.first_name = firstName;
      userData.last_name = lastName;
      userData.university = university;
      userData.faculty = faculty;
      userData.enrollment_year = enrollmentYear ? parseInt(enrollmentYear) : null;
      userData.bio = bio;
      userData.interests = interests;
      userData.social_contact = socialContact;
      userData.city = city;
      userData.privacy_settings = JSON.stringify(privacySettings);
    } else if (selectedType === 'activity') {
      // Add activity-specific data
      userData.activity_name = activityName;
      userData.activity_description = activityDescription;
      userData.activity_category = activityCategory;
      userData.activity_type = activitySubtype;
      userData.contact_email = contactEmail;
      userData.website = website;
      userData.social_links = JSON.stringify(socialLinks);
      
      // Physical activity specific fields
      if (activitySubtype === 'physical') {
        userData.full_address = fullAddress;
        userData.address_coordinates = addressCoordinates;
        userData.address_city = addressCity;
        userData.contact_phone = contactPhone;
        userData.opening_hours = JSON.stringify(openingHours);
      }
    } else if (selectedType === 'tutor') {
      // Add tutor-specific data
      userData.full_name = fullName;
      userData.subjects_taught = subjectsTaught.join(',');
      userData.tutor_university = tutorUniversity;
      userData.tutor_degree = tutorDegree;
      userData.tutor_bio = tutorBio;
      userData.experience_certifications = experienceCertifications;
      userData.tutor_hourly_rate = tutorHourlyRate ? parseFloat(tutorHourlyRate) : null;
      userData.price_range = priceRange;
      userData.availability_schedule = JSON.stringify(availabilitySchedule);
      userData.tutor_social_contact = tutorSocialContact;
      userData.tutor_website = tutorWebsite;
      userData.is_tutor_active = true;
    } else {
      userData.full_name = fullName;
    }

    const { error } = await signUp(email, password, userData);
    
    if (error) {
      toast.error('Errore durante la registrazione: ' + error.message);
    } else {
      // Record privacy acceptance after successful signup
      try {
        await supabase.rpc('accept_privacy_terms');
      } catch (acceptanceError) {
        console.error('Error recording privacy acceptance:', acceptanceError);
      }
      
      // Upload pending profile image if available
      try {
        const pendingImageFile = (window as any).pendingProfileImageFile;
        if (pendingImageFile) {
          console.log('📤 Processing pending profile image after registration');
          
          // Get user from the signup response
          const { data: userData } = await supabase.auth.getUser();
          if (userData.user?.id) {
            const fileExtension = pendingImageFile.name.split('.').pop() || 'jpg';
            const uuid = crypto.randomUUID();
            const filePath = `profile-logos/${userData.user.id}/${uuid}.${fileExtension}`;

            // Upload the file to the user's folder
            const { error: uploadError } = await supabase.storage
              .from('profile-logos')
              .upload(filePath, pendingImageFile, {
                cacheControl: '3600',
                upsert: false
              });

            if (!uploadError) {
              const { data: { publicUrl } } = supabase.storage
                .from('profile-logos')
                .getPublicUrl(filePath);

              // Update profile with the new image URL
              await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl })
                .eq('user_id', userData.user.id);

              console.log('✅ Profile image uploaded successfully after registration');
              
              // Moderate the image after upload
              try {
                const { data: moderationData, error: moderationError } = await supabase.functions.invoke('moderate-image', {
                  body: {
                    imageUrl: publicUrl,
                    context: 'profile_image',
                    userId: userData.user.id
                  }
                });

                if (moderationData?.isBlocked) {
                  // Delete the image if blocked
                  await supabase.storage.from('profile-logos').remove([filePath]);
                  await supabase
                    .from('profiles')
                    .update({ avatar_url: null })
                    .eq('user_id', userData.user.id);
                  
                  toast.error('L\'immagine caricata non rispetta le linee guida e è stata rimossa. Puoi caricare una nuova immagine dal tuo profilo.');
                }
              } catch (moderationError) {
                console.error('Error moderating uploaded image:', moderationError);
                // Don't fail registration for moderation errors
              }
            } else {
              console.error('Error uploading profile image:', uploadError);
            }
          }
          
          // Clean up
          delete (window as any).pendingProfileImageFile;
        }
      } catch (imageError) {
        console.error('Error processing pending profile image:', imageError);
        // Don't show error to user as registration was successful
      }
      
      toast.success('Registrazione completata! Controlla la tua email per confermare l\'account.');
      setMode('login');
    }
    
    setLoading(false);
  };

  // Show user type selection first
  if (mode === 'select-type') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
        <div className="absolute top-4 left-4">
          <BackButton />
        </div>
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl">Unisciti a UniCircle</CardTitle>
            <CardDescription>
              Scegli il tuo ruolo per creare un account personalizzato
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {userTypes.map((type) => (
                <Card 
                  key={type.value}
                  className={`cursor-pointer transition-all hover:shadow-elegant ${
                    selectedType === type.value ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => setSelectedType(type.value)}
                >
                  <CardContent className="flex items-center p-6">
                    <div className="mr-4 text-primary">
                      {type.icon}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{type.label}</h3>
                      <p className="text-sm text-muted-foreground">{type.description}</p>
                    </div>
                    <div className="ml-4">
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        selectedType === type.value 
                          ? 'bg-primary border-primary' 
                          : 'border-muted-foreground'
                      }`} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {selectedType === 'activity' && (
              <div className="mt-6">
                <Label className="text-base font-medium">Tipo di attività</Label>
                <RadioGroup
                  value={activitySubtype}
                  onValueChange={(value: 'physical' | 'online') => setActivitySubtype(value)}
                  className="mt-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="physical" id="physical" />
                    <Label htmlFor="physical">Attività Fisica (Locale, Bar, Palestra, ecc.)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="online" id="online" />
                    <Label htmlFor="online">Attività Online (Piattaforma, Servizi digitali, ecc.)</Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            <Button 
              onClick={() => setMode('register')} 
              className="w-full mt-6 bg-gradient-hero hover:shadow-elegant"
              disabled={!selectedType}
            >
              Continua con {userTypes.find(t => t.value === selectedType)?.label}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
      <Button 
        variant="ghost" 
        size="icon"
        onClick={() => setMode('select-type')}
        className="absolute top-4 left-4"
      >
        <ArrowLeft className="h-4 w-4" />
      </Button>
      
      <Card className={`w-full ${mode === 'register' && selectedType === 'student' ? 'max-w-2xl' : 'max-w-md'}`}>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {mode === 'login' ? 'Accedi' : 
             mode === 'forgot-password' ? 'Recupera Password' :
             mode === 'resend-confirmation' ? 'Rimanda Email di Conferma' : 
             'Completa la registrazione'}
          </CardTitle>
          <CardDescription>
            {mode === 'login' ? 'Accedi al tuo account UniCircle' : 
             mode === 'forgot-password' ? 'Inserisci la tua email per ricevere le istruzioni di recupero' :
             mode === 'resend-confirmation' ? 'Inserisci la tua email per ricevere una nuova email di conferma' :
             `Crea il tuo account come ${userTypes.find(t => t.value === selectedType)?.label}`
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <>
            {/* Forgot Password Form */}
            {mode === 'forgot-password' && (
              <div className="space-y-6">
                <form onSubmit={handleForgotPassword} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="resetEmail">Email</Label>
                    <Input
                      id="resetEmail"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      placeholder="la-tua-email@studenti.unimi.it"
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-hero hover:shadow-elegant"
                    disabled={loading}
                  >
                    {loading ? 'Invio in corso...' : 'Invia Email di Recupero'}
                  </Button>
                  
                  <div className="mt-6 text-center text-sm">
                    <Button
                      variant="link"
                      className="p-0"
                      onClick={() => setMode('login')}
                    >
                      ← Torna al login
                    </Button>
                  </div>
                </form>
                
                {/* Debugging Component */}
              </div>
            )}

            {/* Resend Confirmation Form */}
            {mode === 'resend-confirmation' && (
              <form onSubmit={handleResendConfirmation} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="confirmationEmail">Email</Label>
                  <Input
                    id="confirmationEmail"
                    type="email"
                    value={confirmationEmail}
                    onChange={(e) => setConfirmationEmail(e.target.value)}
                    required
                    placeholder="la-tua-email@studenti.unimi.it"
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-gradient-hero hover:shadow-elegant"
                  disabled={loading}
                >
                  {loading ? 'Invio in corso...' : 'Rimanda Email di Conferma'}
                </Button>
                
                <div className="mt-6 text-center text-sm">
                  <Button
                    variant="link"
                    className="p-0"
                    onClick={() => setMode('login')}
                  >
                    ← Torna al login
                  </Button>
                </div>
              </form>
            )}

            {/* Login and Register Forms */}
            {(mode === 'login' || mode === 'register') && (
              <>
                <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-6">
                  {/* Email and Password fields for both login and register */}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="la-tua-email@studenti.unimi.it"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Almeno 6 caratteri"
                      minLength={6}
                    />
                  </div>

                  {/* Forgot password link for login mode */}
                  {mode === 'login' && (
                    <div className="text-center">
                      <Button
                        type="button"
                        variant="link"
                        className="text-sm p-0"
                        onClick={() => setMode('forgot-password')}
                      >
                        Hai dimenticato la password?
                      </Button>
                    </div>
                  )}

            {/* Additional fields for registration based on user type */}
            {mode === 'register' && selectedType === 'student' && (
              <>
                {/* Profile Image Upload */}
                <div className="space-y-2">
                  <Label>Immagine profilo (opzionale)</Label>
                  <ProfileImageUpload
                    currentImageUrl={profileImagePreview}
                    onUploadComplete={handleProfileImageUpload}
                    onUploadError={handleProfileImageError}
                    disabled={loading}
                    size="md"
                    showProgress={true}
                    className="w-full"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {/* Nickname with availability check */}
                  <div className="space-y-2">
                    <Label htmlFor="nickname">Nickname *</Label>
                    <div className="relative">
                      <Input
                        id="nickname"
                        type="text"
                        value={nickname}
                        onChange={(e) => {
                          setNickname(e.target.value);
                          checkNicknameAvailability(e.target.value);
                        }}
                        required
                        placeholder="Il tuo nickname unico"
                        minLength={3}
                      />
                      {nickname.length >= 3 && nicknameAvailable !== null && (
                        <div className="absolute right-2 top-2">
                          {nicknameAvailable ? (
                            <Check className="w-5 h-5 text-green-500" />
                          ) : (
                            <X className="w-5 h-5 text-red-500" />
                          )}
                        </div>
                      )}
                    </div>
                    {nickname.length >= 3 && nicknameAvailable === false && (
                      <p className="text-sm text-red-500">Nickname non disponibile</p>
                    )}
                    {nickname.length >= 3 && nicknameAvailable === true && (
                      <p className="text-sm text-green-500">Nickname disponibile!</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="firstName">Nome *</Label>
                    <Input
                      id="firstName"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                      placeholder="Il tuo nome"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Cognome *</Label>
                    <Input
                      id="lastName"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                      placeholder="Il tuo cognome"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="university">Università *</Label>
                    <Input
                      id="university"
                      type="text"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      required
                      placeholder="La tua università"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="faculty">Facoltà / Corso di studi *</Label>
                    <Input
                      id="faculty"
                      type="text"
                      value={faculty}
                      onChange={(e) => setFaculty(e.target.value)}
                      required
                      placeholder="Es. Ingegneria Informatica"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="city">Città *</Label>
                    <Select value={city} onValueChange={setCity} required>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Seleziona la tua città..." />
                      </SelectTrigger>
                      <SelectContent>
                        {cities.map((cityItem) => (
                          <SelectItem key={cityItem.id} value={cityItem.name}>
                            {cityItem.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="enrollmentYear">Anno di iscrizione (opzionale)</Label>
                    <Input
                      id="enrollmentYear"
                      type="number"
                      value={enrollmentYear}
                      onChange={(e) => setEnrollmentYear(e.target.value)}
                      placeholder="Es. 2022"
                      min="2000"
                      max={new Date().getFullYear()}
                    />
                  </div>

                  <div></div> {/* Empty div for grid spacing */}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio">Bio (opzionale)</Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Breve presentazione (2-3 righe)"
                    rows={3}
                    maxLength={200}
                  />
                  <p className="text-xs text-muted-foreground text-right">{bio.length}/200</p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="interests">Interessi / Hobby (opzionale)</Label>
                    <Input
                      id="interests"
                      type="text"
                      value={interests}
                      onChange={(e) => setInterests(e.target.value)}
                      placeholder="Es. Calcio, Fotografia, Coding"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="socialContact">Contatto social (opzionale)</Label>
                    <Input
                      id="socialContact"
                      type="text"
                      value={socialContact}
                      onChange={(e) => setSocialContact(e.target.value)}
                      placeholder="Es. @instagram o linkedin.com/in/..."
                    />
                  </div>
                </div>

                {/* Privacy Settings */}
                <div className="space-y-4 border-t pt-4">
                  <Label className="text-base font-medium">Impostazioni Privacy</Label>
                  <p className="text-sm text-muted-foreground">Scegli quali informazioni rendere visibili agli altri studenti</p>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show_full_name"
                          checked={privacySettings.show_full_name}
                          onCheckedChange={(checked) => 
                            setPrivacySettings(prev => ({ ...prev, show_full_name: !!checked }))
                          }
                        />
                        <Label htmlFor="show_full_name" className="text-sm">Mostra nome e cognome</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show_university"
                          checked={privacySettings.show_university}
                          onCheckedChange={(checked) => 
                            setPrivacySettings(prev => ({ ...prev, show_university: !!checked }))
                          }
                        />
                        <Label htmlFor="show_university" className="text-sm">Mostra università</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show_faculty"
                          checked={privacySettings.show_faculty}
                          onCheckedChange={(checked) => 
                            setPrivacySettings(prev => ({ ...prev, show_faculty: !!checked }))
                          }
                        />
                        <Label htmlFor="show_faculty" className="text-sm">Mostra facoltà</Label>
                      </div>

                       <div className="flex items-center space-x-2">
                         <Checkbox
                           id="show_enrollment_year"
                           checked={privacySettings.show_enrollment_year}
                           onCheckedChange={(checked) => 
                             setPrivacySettings(prev => ({ ...prev, show_enrollment_year: !!checked }))
                           }
                         />
                         <Label htmlFor="show_enrollment_year" className="text-sm">Mostra anno di iscrizione</Label>
                       </div>

                       <div className="flex items-center space-x-2">
                         <Checkbox
                           id="show_city"
                           checked={privacySettings.show_city}
                           onCheckedChange={(checked) => 
                             setPrivacySettings(prev => ({ ...prev, show_city: !!checked }))
                           }
                         />
                         <Label htmlFor="show_city" className="text-sm">Mostra città</Label>
                       </div>
                     </div>

                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show_bio"
                          checked={privacySettings.show_bio}
                          onCheckedChange={(checked) => 
                            setPrivacySettings(prev => ({ ...prev, show_bio: !!checked }))
                          }
                        />
                        <Label htmlFor="show_bio" className="text-sm">Mostra bio</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show_interests"
                          checked={privacySettings.show_interests}
                          onCheckedChange={(checked) => 
                            setPrivacySettings(prev => ({ ...prev, show_interests: !!checked }))
                          }
                        />
                        <Label htmlFor="show_interests" className="text-sm">Mostra interessi</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="show_social_contact"
                          checked={privacySettings.show_social_contact}
                          onCheckedChange={(checked) => 
                            setPrivacySettings(prev => ({ ...prev, show_social_contact: !!checked }))
                          }
                        />
                        <Label htmlFor="show_social_contact" className="text-sm">Mostra contatto social</Label>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {mode === 'register' && selectedType === 'activity' && (
              <ActivityRegistrationForm
                activitySubtype={activitySubtype}
                setActivitySubtype={setActivitySubtype}
                activityName={activityName}
                setActivityName={setActivityName}
                activityNameAvailable={activityNameAvailable}
                checkActivityNameAvailability={checkActivityNameAvailability}
                activityCategory={activityCategory}
                setActivityCategory={setActivityCategory}
                activityDescription={activityDescription}
                setActivityDescription={setActivityDescription}
                fullAddress={fullAddress}
                setFullAddress={setFullAddress}
                addressCoordinates={addressCoordinates}
                setAddressCoordinates={setAddressCoordinates}
                addressCity={addressCity}
                setAddressCity={setAddressCity}
                contactEmail={contactEmail}
                setContactEmail={setContactEmail}
                contactPhone={contactPhone}
                setContactPhone={setContactPhone}
                website={website}
                setWebsite={setWebsite}
                socialLinks={socialLinks}
                setSocialLinks={setSocialLinks}
                profileImagePreview={profileImagePreview}
                onProfileImageUpload={handleProfileImageUpload}
                onProfileImageError={handleProfileImageError}
                disabled={loading}
              />
            )}

            {mode === 'register' && selectedType === 'tutor' && (
              <>
                {/* Profile Image Upload for Tutor */}
                <div className="space-y-2">
                  <Label>Immagine profilo (opzionale)</Label>
                  <ProfileImageUpload
                    currentImageUrl={profileImagePreview}
                    onUploadComplete={handleProfileImageUpload}
                    onUploadError={handleProfileImageError}
                    disabled={loading}
                    size="md"
                    className="w-full"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tutorFullName">Nome completo *</Label>
                    <Input
                      id="tutorFullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      placeholder="Il tuo nome completo"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutorUniversity">Università *</Label>
                    <Input
                      id="tutorUniversity"
                      type="text"
                      value={tutorUniversity}
                      onChange={(e) => setTutorUniversity(e.target.value)}
                      required
                      placeholder="Es. Università Bocconi"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tutorDegree">Titolo di studio *</Label>
                  <Input
                    id="tutorDegree"
                    type="text"
                    value={tutorDegree}
                    onChange={(e) => setTutorDegree(e.target.value)}
                    required
                    placeholder="Es. Laurea Magistrale in Economia"
                  />
                </div>

                {/* Subjects Taught */}
                <div className="space-y-2">
                  <Label>Materie insegnate *</Label>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      value={newSubject}
                      onChange={(e) => setNewSubject(e.target.value)}
                      onKeyPress={handleKeyPressSubject}
                      placeholder="Es. Matematica, Fisica..."
                    />
                    <Button type="button" onClick={addSubject} variant="outline">
                      Aggiungi
                    </Button>
                  </div>
                  {subjectsTaught.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {subjectsTaught.map((subject, index) => (
                        <div key={index} className="flex items-center bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm">
                          {subject}
                          <button
                            type="button"
                            onClick={() => removeSubject(subject)}
                            className="ml-2 hover:text-red-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {subjectsTaught.length === 0 && (
                    <p className="text-sm text-muted-foreground">Aggiungi almeno una materia che insegni</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tutorBio">Bio e metodo di insegnamento *</Label>
                  <Textarea
                    id="tutorBio"
                    value={tutorBio}
                    onChange={(e) => setTutorBio(e.target.value)}
                    required
                    placeholder="Presentati e descrivi il tuo metodo di insegnamento..."
                    rows={4}
                    maxLength={500}
                  />
                  <p className="text-xs text-muted-foreground text-right">{tutorBio.length}/500</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="experienceCertifications">Esperienza e certificazioni (opzionale)</Label>
                  <Textarea
                    id="experienceCertifications"
                    value={experienceCertifications}
                    onChange={(e) => setExperienceCertifications(e.target.value)}
                    placeholder="Es. 3 anni di esperienza, Certificazione IELTS C1, Master in..."
                    rows={2}
                    maxLength={300}
                  />
                  <p className="text-xs text-muted-foreground text-right">{experienceCertifications.length}/300</p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tutorHourlyRate">Prezzo orario (€)</Label>
                    <Input
                      id="tutorHourlyRate"
                      type="number"
                      value={tutorHourlyRate}
                      onChange={(e) => setTutorHourlyRate(e.target.value)}
                      placeholder="Es. 25"
                      min="5"
                      max="200"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="priceRange">Range di prezzo (alternativo)</Label>
                    <Input
                      id="priceRange"
                      type="text"
                      value={priceRange}
                      onChange={(e) => setPriceRange(e.target.value)}
                      placeholder="Es. 20-30€/h"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tutorSocialContact">Contatto social (opzionale)</Label>
                    <Input
                      id="tutorSocialContact"
                      type="text"
                      value={tutorSocialContact}
                      onChange={(e) => setTutorSocialContact(e.target.value)}
                      placeholder="Es. @linkedin/in/nome o @instagram"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutorWebsite">Sito web personale (opzionale)</Label>
                    <Input
                      id="tutorWebsite"
                      type="url"
                      value={tutorWebsite}
                      onChange={(e) => setTutorWebsite(e.target.value)}
                      placeholder="https://www.tuosito.com"
                    />
                  </div>
                </div>

                {/* Availability Schedule */}
                <div className="space-y-4">
                  <Label className="text-base font-medium">Disponibilità oraria (opzionale)</Label>
                  <p className="text-sm text-muted-foreground">Indica quando sei disponibile per le lezioni</p>
                  <div className="space-y-3">
                    {weekDays.map((day) => (
                      <div key={day.key} className="flex items-center space-x-4">
                        <div className="w-20 text-sm font-medium">{day.label}</div>
                        <Checkbox
                          checked={availabilitySchedule[day.key as keyof typeof availabilitySchedule].available}
                          onCheckedChange={(checked) => 
                            setAvailabilitySchedule(prev => ({
                              ...prev,
                              [day.key]: { ...prev[day.key as keyof typeof prev], available: !!checked }
                            }))
                          }
                        />
                        <Label className="text-sm">Disponibile</Label>
                        
                        {availabilitySchedule[day.key as keyof typeof availabilitySchedule].available && (
                          <>
                            <Input
                              type="time"
                              value={availabilitySchedule[day.key as keyof typeof availabilitySchedule].from}
                              onChange={(e) => 
                                setAvailabilitySchedule(prev => ({
                                  ...prev,
                                  [day.key]: { ...prev[day.key as keyof typeof prev], from: e.target.value }
                                }))
                              }
                              className="w-24"
                            />
                            <span className="text-sm">-</span>
                            <Input
                              type="time"
                              value={availabilitySchedule[day.key as keyof typeof availabilitySchedule].to}
                              onChange={(e) => 
                                setAvailabilitySchedule(prev => ({
                                  ...prev,
                                  [day.key]: { ...prev[day.key as keyof typeof prev], to: e.target.value }
                                }))
                              }
                              className="w-24"
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            
                  {mode === 'register' && (
                    <PrivacyTermsCheckbox
                      checked={privacyAccepted}
                      onCheckedChange={setPrivacyAccepted}
                      error={privacyError}
                    />
                  )}
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-hero hover:shadow-elegant"
                    disabled={loading || (mode === 'register' && !privacyAccepted)}
                  >
                    {loading ? 'Caricamento...' : (mode === 'login' ? 'Accedi' : 'Registrati')}
                  </Button>
                </form>

                <div className="mt-6 text-center text-sm space-y-2">
                  {mode === 'login' ? (
                    <>
                      <div>
                        Non hai un account?{' '}
                        <Button
                          variant="link"
                          className="p-0"
                          onClick={() => setMode('select-type')}
                        >
                          Registrati
                        </Button>
                      </div>
                      <div>
                        <Button
                          variant="link"
                          className="text-sm p-0"
                          onClick={() => setMode('resend-confirmation')}
                        >
                          Non hai ricevuto l'email di conferma? Clicca qui per inviarla di nuovo
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      Hai già un account?{' '}
                      <Button
                        variant="link"
                        className="p-0"
                        onClick={() => setMode('login')}
                      >
                        Accedi
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
