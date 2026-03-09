import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChevronRight, ChevronLeft, Globe, BookOpen, Users, Map, CheckCircle, Circle,
  ArrowRight, MapPin, Mic, Languages, FileText, Volume2, Send, Download,
  Menu, X, Star, Home, Info, ClipboardList, Sparkles, Zap, Shield,
  LogIn, UserPlus, BarChart3, Activity, Target, Clock, Calendar,
  TrendingUp, Award, Settings, LogOut, User, Lock, Mail, Phone,
  Hash, ChevronDown, Check, AlertCircle, Eye, EyeOff
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────
// SPEECH RECOGNITION HOOK  (standalone — safe to use anywhere)
// ─────────────────────────────────────────────────────────────────
const useSpeechRecognition = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SR();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.onresult = (event) => {
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript + ' ';
      }
      if (final) setTranscript(final);
    };
    recognitionRef.current.onerror = () => setIsListening(false);
    return () => { if (recognitionRef.current) recognitionRef.current.stop(); };
  }, []);

  const startListening = (lang = 'en-US') => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = lang;
      recognitionRef.current.start();
      setIsListening(true);
      setTranscript('');
    }
  };
  const stopListening = () => {
    if (recognitionRef.current) { recognitionRef.current.stop(); setIsListening(false); }
  };
  return { isListening, transcript, startListening, stopListening };
};


// ─────────────────────────────────────────────────────────────────
// AUDIO RECORDER HOOK
// onSave(fieldName, {url,blob,name}) bubbles recording up to parent
// ─────────────────────────────────────────────────────────────────
const useAudioRecorder = (onSave) => {
  const [isRecording, setIsRecording] = useState(false);
  const [localRec, setLocalRec]       = useState(null);   // {url,blob,name} for this field
  const mediaRecorderRef = useRef(null);
  const chunksRef        = useRef([]);

  const startRecording = async (fieldName) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url  = URL.createObjectURL(blob);
        const name = `${fieldName}_${Date.now()}.webm`;
        const rec  = { url, blob, name, fieldName };
        setLocalRec(rec);
        if (onSave) onSave(fieldName, rec);   // ← bubble up
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      setIsRecording(true);
    } catch (err) { alert('Microphone access denied. Please allow microphone permissions.'); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const clearRec = () => setLocalRec(null);

  return { isRecording, localRec, setLocalRec, startRecording, stopRecording, clearRec };
};

// ─────────────────────────────────────────────────────────────────
// SHARED FIELD COMPONENTS  (defined at module level — never re-created)
// ─────────────────────────────────────────────────────────────────
const InputField = ({ label, name, type = 'text', required = false, value, onChange, placeholder, enableSpeech = true, onAudioSave, audioLabel }) => {
  const { transcript, startListening, stopListening } = useSpeechRecognition();
  const { isRecording, localRec, setLocalRec, startRecording, stopRecording, clearRec } = useAudioRecorder(onAudioSave);
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [active, setActive] = useState(false);

  // Reset recording display when question/field changes
  useEffect(() => {
    setLocalRec(null);
    if (active) { stopListening(); stopRecording(); setActive(false); }
  }, [name]); // eslint-disable-line

  useEffect(() => {
    if (transcript && active) onChange({ target: { name, value: (value || '') + transcript } });
  }, [transcript]); // eslint-disable-line

  // ONE button: start → both speech-to-text + audio recording simultaneously
  const toggle = () => {
    if (active) {
      stopListening();
      stopRecording();
      setActive(false);
    } else {
      startListening(selectedLanguage === 'pa-ur-PK' ? 'ur-PK' : selectedLanguage);
      startRecording(audioLabel || name);
      setActive(true);
    }
  };

  return (
    <div className="relative group">
      <label className="block text-sm font-bold text-slate-700 mb-2.5 tracking-wide">
        {label} {required && <span className="text-amber-500">*</span>}
      </label>
      <div className="relative">
        <input
          type={type} name={name} value={value || ''} onChange={onChange}
          placeholder={placeholder}
          className="w-full px-5 py-3.5 bg-white border border-blue-200 rounded-2xl focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-200/40 transition-all hover:border-sky-300 shadow-sm hover:shadow-md pr-28"
          required={required}
        />
        {enableSpeech && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
            <select value={selectedLanguage} onChange={(e) => setSelectedLanguage(e.target.value)}
              className="text-xs border border-gray-300 rounded px-1 py-0.5 bg-white" onClick={(e) => e.stopPropagation()}>
              <option value="en-US">EN</option>
              <option value="ur-PK">اردو</option>
              <option value="pa-ur-PK">پنجابی</option>
            </select>
            <button type="button" onClick={toggle}
              title={active ? 'Stop (speech + recording)' : 'Start speech-to-text + record audio'}
              className={`flex items-center space-x-0.5 px-2 py-1.5 rounded-lg transition-all font-bold text-xs ${active ? 'bg-red-500 text-white animate-pulse shadow-lg' : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600 shadow'}`}>
              <Mic className="w-3.5 h-3.5" />
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
      {/* Playback — no individual download, bulk download on complete */}
      {localRec && (
        <div className="mt-1.5 flex items-center space-x-2 p-2 bg-purple-50 border border-purple-200 rounded-xl">
          <span className="text-xs text-purple-600 font-semibold flex-shrink-0">🎙 Saved</span>
          <audio src={localRec.url} controls className="flex-1" style={{height:'28px'}} />
          <button type="button" onClick={clearRec} title="Delete this recording"
            className="p-1 bg-red-400 text-white rounded-lg hover:bg-red-500 transition-all flex-shrink-0">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};

const SelectField = ({ label, name, options, required = false, value, onChange }) => (
  <div className="relative group">
    <label className="block text-sm font-bold text-slate-700 mb-2.5 tracking-wide">
      {label} {required && <span className="text-amber-500">*</span>}
    </label>
    <select name={name} value={value || ''} onChange={onChange}
      className="w-full px-5 py-3.5 bg-white border border-blue-200 rounded-2xl focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-200/40 transition-all hover:border-sky-300 appearance-none cursor-pointer shadow-sm hover:shadow-md"
      required={required}>
      <option value="">Select...</option>
      {options.map((opt, idx) => <option key={idx} value={opt}>{opt}</option>)}
    </select>
  </div>
);

const TextAreaField = ({ label, name, required = false, value, onChange, rows = 4, placeholder, enableSpeech = true, onAudioSave, audioLabel }) => {
  const { transcript, startListening, stopListening } = useSpeechRecognition();
  const { isRecording, localRec, setLocalRec, startRecording, stopRecording, clearRec } = useAudioRecorder(onAudioSave);
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [active, setActive] = useState(false);

  // Reset recording display when question/field changes
  useEffect(() => {
    setLocalRec(null);
    if (active) { stopListening(); stopRecording(); setActive(false); }
  }, [name]); // eslint-disable-line

  useEffect(() => {
    if (transcript && active) onChange({ target: { name, value: (value || '') + transcript } });
  }, [transcript]); // eslint-disable-line

  const toggle = () => {
    if (active) {
      stopListening();
      stopRecording();
      setActive(false);
    } else {
      startListening(selectedLanguage === 'pa-ur-PK' ? 'ur-PK' : selectedLanguage);
      startRecording(audioLabel || name);
      setActive(true);
    }
  };

  return (
    <div className="relative group">
      {label && (
        <label className="block text-sm font-bold text-slate-700 mb-2.5 tracking-wide">
          {label} {required && <span className="text-amber-500">*</span>}
        </label>
      )}
      <div className="relative">
        <textarea
          name={name} value={value || ''} onChange={onChange} rows={rows} placeholder={placeholder}
          className="w-full px-5 py-3.5 bg-white border border-blue-200 rounded-2xl focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-200/40 transition-all hover:border-sky-300 resize-none shadow-sm hover:shadow-md pr-28"
          required={required}
        />
        {enableSpeech && (
          <div className="absolute right-2 top-3 flex flex-col items-end space-y-1">
            <select value={selectedLanguage} onChange={(e) => setSelectedLanguage(e.target.value)}
              className="text-xs border border-gray-300 rounded px-1 py-0.5 w-16 bg-white" onClick={(e) => e.stopPropagation()}>
              <option value="en-US">EN</option>
              <option value="ur-PK">اردو</option>
              <option value="pa-ur-PK">پنجابی</option>
            </select>
            <button type="button" onClick={toggle}
              title={active ? 'Stop (speech + recording)' : 'Start speech-to-text + record audio'}
              className={`flex items-center space-x-0.5 px-1.5 py-1.5 rounded-lg transition-all ${active ? 'bg-red-500 text-white animate-pulse shadow-lg' : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600 shadow'}`}>
              <Mic className="w-4 h-4" />
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
      {localRec && (
        <div className="mt-1.5 flex items-center space-x-2 p-2 bg-purple-50 border border-purple-200 rounded-xl">
          <span className="text-xs text-purple-600 font-semibold flex-shrink-0">🎙 Saved</span>
          <audio src={localRec.url} controls className="flex-1" style={{height:'28px'}} />
          <button type="button" onClick={clearRec} title="Delete this recording"
            className="p-1 bg-red-400 text-white rounded-lg hover:bg-red-500 transition-all flex-shrink-0">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// STEP VALIDATION — returns array of missing field labels per step
// ─────────────────────────────────────────────────────────────────
const getStepValidationErrors = (step, formData) => {
  const errors = [];
  if (step === 1) {
    if (!formData.interviewNumber) errors.push('Interview Number');
    if (!formData.date)            errors.push('Date');
    if (!formData.villageTown)     errors.push('Village/Town');
    if (!formData.district)        errors.push('District');
    if (!formData.consultantName)  errors.push('Consultant Name');
    if (!formData.sex)             errors.push('Sex');
    if (!formData.ageGroup)        errors.push('Age Group');
    if (!formData.motherTongue)    errors.push('Mother Tongue');
  }
  // Add more steps as needed — currently only step 1 has hard required fields
  return errors;
};

// ─────────────────────────────────────────────────────────────────
// FORM A  (module-level component — props replace closed-over state)
// ─────────────────────────────────────────────────────────────────
const FormASection = ({ surveyData, setSurveyData, setFormAComplete, setCurrentSection, onAudioSave }) => {
  const [formData, setFormData] = useState(surveyData.formA || {});
  const [step, setStep]         = useState(1);
  const [errors, setErrors]     = useState([]);
  const totalSteps = 11;

  const hi = useCallback((e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value })), []);
  const hc = useCallback((name, value) => {
    setFormData(prev => {
      const cur = prev[name] || [];
      return { ...prev, [name]: cur.includes(value) ? cur.filter(v => v !== value) : [...cur, value] };
    });
  }, []);

  const handleNext = () => {
    const errs = getStepValidationErrors(step, formData);
    if (errs.length > 0) { setErrors(errs); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setErrors([]);
    setStep(s => Math.min(totalSteps, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => { setErrors([]); setStep(s => Math.max(1, s - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSurveyData(prev => ({ ...prev, formA: formData }));
    setFormAComplete(true);
    setCurrentSection('newSurvey');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── mini helpers ──────────────────────────────────────────────
  const FreqRow = ({ name, label }) => (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">{label}</label>
      <div className="flex flex-wrap gap-2">
        {['Always', 'Often', 'Sometimes', 'Rarely', 'Never'].map(o => (
          <label key={o} className={`px-4 py-2 rounded-xl border-2 cursor-pointer text-sm font-medium transition-all ${formData[name] === o ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-gray-200 hover:border-blue-300'}`}>
            <input type="radio" name={name} value={o} checked={formData[name] === o} onChange={hi} className="hidden" />{o}
          </label>
        ))}
      </div>
    </div>
  );

  const LangRow = ({ name, label }) => (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">{label}</label>
      <div className="flex flex-wrap gap-2">
        {['Mother tongue', 'English', 'Urdu', 'Community Language', 'Never'].map(o => (
          <label key={o} className={`px-4 py-2 rounded-xl border-2 cursor-pointer text-sm font-medium transition-all ${formData[name] === o ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-gray-200 hover:border-blue-300'}`}>
            <input type="radio" name={name} value={o} checked={formData[name] === o} onChange={hi} className="hidden" />{o}
          </label>
        ))}
      </div>
    </div>
  );

  const Chk = ({ name, value }) => (
    <label className="flex items-center space-x-3 p-3 bg-white border border-blue-100 rounded-xl hover:bg-blue-50 hover:border-blue-300 transition-all cursor-pointer">
      <input type="checkbox" checked={(formData[name] || []).includes(value)} onChange={() => hc(name, value)} className="w-4 h-4 text-blue-600 rounded" />
      <span className="text-slate-700 font-medium text-sm">{value}</span>
    </label>
  );

  const Rad = ({ name, value }) => (
    <label className="flex items-center space-x-3 p-3 bg-white border border-blue-100 rounded-xl hover:bg-blue-50 hover:border-blue-300 transition-all cursor-pointer">
      <input type="radio" name={name} value={value} checked={formData[name] === value} onChange={hi} className="w-4 h-4 text-blue-600" />
      <span className="text-slate-700 font-medium text-sm">{value}</span>
    </label>
  );

  const Sec = ({ code, title }) => (
    <div className="flex items-center space-x-3 mb-6 pb-3 border-b-2 border-blue-100">
      <span className="px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-lg">{code}</span>
      <h3 className="text-xl font-bold text-slate-800">{title}</h3>
    </div>
  );

  const steps = {
    1: (
      <div className="space-y-6">
        <Sec code="INTRO" title="Introduction & Metadata" />
        <div className="p-5 bg-blue-50 border border-blue-200 rounded-2xl italic text-sm text-blue-800">
          "My name is ………. I am from Centre for Languages and Translation Studies, Allama Iqbal Open University. I am a research assistant of the Geo Linguistic Survey of Pakistan. Are you willing to help us?"
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <InputField label="Interview Number" name="interviewNumber" value={formData.interviewNumber} onChange={hi} required enableSpeech={false} />
          <InputField label="Date" name="date" type="date" value={formData.date} onChange={hi} required enableSpeech={false} />
          <InputField label="Village/Town" name="villageTown" value={formData.villageTown} onChange={hi} required placeholder="Enter village or town" enableSpeech={false} />
          <InputField label="District" name="district" value={formData.district} onChange={hi} required enableSpeech={false} />
          <InputField label="GPS East" name="gpsEast" value={formData.gpsEast} onChange={hi} placeholder="e.g. 74.3587" enableSpeech={false} />
          <InputField label="GPS North" name="gpsNorth" value={formData.gpsNorth} onChange={hi} placeholder="e.g. 31.5204" enableSpeech={false} />
          <InputField label="Consultant Name" name="consultantName" value={formData.consultantName} onChange={hi} required enableSpeech={false} />
          <SelectField label="Sex" name="sex" value={formData.sex} onChange={hi} options={['Male', 'Female', 'Other']} required />
          <SelectField label="Age Group" name="ageGroup" value={formData.ageGroup} onChange={hi} options={['15-34', '35-60', '60+']} required />
          <SelectField label="Marital Status" name="maritalStatus" value={formData.maritalStatus} onChange={hi} options={['Married', 'Unmarried']} />
          <SelectField label="Literate?" name="literate" value={formData.literate} onChange={hi} options={['Yes', 'No']} />
          <SelectField label="Education Level" name="educationLevel" value={formData.educationLevel} onChange={hi} options={['Primary', 'Middle', 'Secondary', 'B.A/B.Sc', 'BS/M.A', 'M.Phil/PhD']} />
          <SelectField label="Children?" name="hasChildren" value={formData.hasChildren} onChange={hi} options={['Yes', 'No']} />
          <InputField label="Ethnic Group" name="ethnicGroup" value={formData.ethnicGroup} onChange={hi} enableSpeech={false} />
          <SelectField label="Religion" name="religion" value={formData.religion} onChange={hi} options={['Islam', 'Hinduism', 'Christianity', 'Sikhism', 'Other']} />
          <InputField label="Place of Birth" name="placeOfBirth" value={formData.placeOfBirth} onChange={hi} enableSpeech={false} />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <InputField label="Name of Mother Tongue" name="motherTongue" value={formData.motherTongue} onChange={hi} required enableSpeech={false} />
          <InputField label="Other name(s) for mother tongue" name="motherTongueOtherName" value={formData.motherTongueOtherName} onChange={hi} enableSpeech={false} />
          <InputField label="Mother's Mother Tongue" name="motherMotherTongue" value={formData.motherMotherTongue} onChange={hi} enableSpeech={false} />
          <InputField label="Father's Mother Tongue" name="fatherMotherTongue" value={formData.fatherMotherTongue} onChange={hi} enableSpeech={false} />
          <InputField label="Husband/Wife's Mother Tongue" name="spouseMotherTongue" value={formData.spouseMotherTongue} onChange={hi} enableSpeech={false} />
        </div>
        <TextAreaField label="Where and how long did you spend your early 15 years of life?" name="earlyLife" value={formData.earlyLife} onChange={hi} audioLabel="FormA_A1_EarlyLife" rows={2} placeholder="Place and time period..."  onAudioSave={onAudioSave} />
      </div>
    ),
    2: (
      <div className="space-y-6">
        <Sec code="A2" title="Language Resources (LR)" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LR1: What oral literature is available in your mother tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{['Folktales', 'Songs', 'Religious literature', 'Jokes', 'Idioms/Proverbs', 'Poetry', 'Riddles', 'Other'].map(o => <Chk key={o} name="oralLiterature" value={o} />)}</div>
          <InputField label="Other genres (specify)" name="oralLiteratureOther" value={formData.oralLiteratureOther} onChange={hi} enableSpeech={false} />
        </div>
        <TextAreaField label="LR2: What material is available in written form in your mother tongue?" name="writtenMaterial" value={formData.writtenMaterial} onChange={hi} audioLabel="FormA_A2_LR2_WrittenMaterial" rows={3}  onAudioSave={onAudioSave} />
        <FreqRow name="readingFrequency" label="LR3: How frequently do you read literature in your mother tongue?" />
        <TextAreaField label="LR4: Name organizations working for your mother tongue in your community" name="organizations" value={formData.organizations} onChange={hi} audioLabel="FormA_A2_LR4_Organizations" rows={2}  onAudioSave={onAudioSave} />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LR5: Which type of content is available online in your mother tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{['Humor/memes', 'Poetry', 'News', 'Religious content', 'Education', 'Daily life', 'Political content', 'Other'].map(o => <Chk key={o} name="onlineContent" value={o} />)}</div>
        </div>
      </div>
    ),
    3: (
      <div className="space-y-6">
        <Sec code="A3" title="Multilingualism (ML)" />
        <TextAreaField label="ML1: Rate the languages you are proficient in" name="proficientLanguages" value={formData.proficientLanguages} onChange={hi} audioLabel="FormA_A3_ML1_ProficientLanguages" rows={3} placeholder="e.g. Punjabi (Native), Urdu (Fluent), English (Basic)..."  onAudioSave={onAudioSave} />
        <TextAreaField label="ML2: Languages spoken by your family members (other than mother tongue)" name="familyLanguages" value={formData.familyLanguages} onChange={hi} audioLabel="FormA_A3_ML2_FamilyLanguages" rows={2}  onAudioSave={onAudioSave} />
        <FreqRow name="childrenMotherTongueFreq" label="ML3: How frequently do your children speak your mother tongue?" />
        <FreqRow name="selfMotherTongueFreq" label="ML3: How often do you use your mother tongue in daily life?" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">ML4: How would you describe mother tongue use among children & youth today?</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{['Increasing', 'Remaining the same', 'Decreasing slowly', 'Decreasing rapidly', 'Almost no longer used'].map(o => <Rad key={o} name="youthMotherTongueUse" value={o} />)}</div>
        </div>
      </div>
    ),
    4: (
      <div className="space-y-6">
        <Sec code="A4" title="Domain of Language Use (DL)" />
        <TextAreaField label="Which language do you use in the following domains? (Home, School, Work, Market, Religious, Friends)" name="languageDomains" value={formData.languageDomains} onChange={hi} audioLabel="FormA_A4_DL_LanguageDomains" rows={4} placeholder="Home: ..., School: ..., Work: ..., Market: ..., Religious: ..., Friends: ..."  onAudioSave={onAudioSave} />
        <TextAreaField label="DL9: What language do you read in?" name="readingLanguage" value={formData.readingLanguage} onChange={hi} audioLabel="FormA_A4_DL9_ReadingLanguage" rows={2}  onAudioSave={onAudioSave} />
        <TextAreaField label="DL10: What language(s) do you prefer for your children's medium of instruction?" name="childrenInstructionLanguage" value={formData.childrenInstructionLanguage} onChange={hi} audioLabel="FormA_A4_DL10_ChildrenInstruction" rows={2}  onAudioSave={onAudioSave} />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">DL11: Which social media platforms do you use in your mother tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Facebook', 'TikTok', 'YouTube', 'Instagram', 'Snapchat', 'Other'].map(o => <Chk key={o} name="socialMediaMT" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">DL13: How often do you comment/reply in mother tongue on social media?</label>
          <div className="flex flex-wrap gap-2">{['Daily', 'Weekly', 'Monthly', 'Seldom', 'Never'].map(o => (
            <label key={o} className={`px-4 py-2 rounded-xl border-2 cursor-pointer text-sm font-medium transition-all ${formData.socialMediaFreq === o ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-gray-200 hover:border-blue-300'}`}>
              <input type="radio" name="socialMediaFreq" value={o} checked={formData.socialMediaFreq === o} onChange={hi} className="hidden" />{o}
            </label>
          ))}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">DL14: Do you follow pages/channels that promote your Mother Tongue?</label>
          <div className="flex gap-3">{['Yes', 'No'].map(o => <Rad key={o} name="followsMTPages" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">DL15: Who produces digital content in Mother Tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Youth', 'Elders', 'Religious figures', 'NGOs', 'Media organizations', 'Not sure'].map(o => <Chk key={o} name="contentProducers" value={o} />)}</div>
        </div>
      </div>
    ),
    5: (
      <div className="space-y-6">
        <Sec code="A6" title="Language Maintenance (LM)" />
        <TextAreaField label="LM1: What other language communities do you marry in?" name="intermarriageCommunities" value={formData.intermarriageCommunities} onChange={hi} audioLabel="FormA_A5_LM_IntermarriageCommunities" rows={2} placeholder="(i)... (ii)... (iii)..."  onAudioSave={onAudioSave} />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LM2: What language do you speak with children in inter-marriages?</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{['Mother tongue', "Father's language", 'Dominant / national language', 'More than one language'].map(o => <Rad key={o} name="intermarriageLanguage" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LM3: If your children are offered education in your mother tongue, how will you support?</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{['By sending your children', 'By encouraging others to send their children', 'By providing financial help', 'By teaching', 'By helping with the school', 'Other'].map(o => <Chk key={o} name="MTEducationSupport" value={o} />)}</div>
        </div>
      </div>
    ),
    6: (
      <div className="space-y-6">
        <Sec code="A7" title="Language Attitudes (LA)" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LA1: How do you feel when you speak your mother tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Proud', 'Hesitant', 'Normal', 'Uneasy', 'Embarrassed'].map(o => <Rad key={o} name="feelingSpeakingMT" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LA2: Problems faced while speaking your mother tongue?</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{['Social discrimination', 'Political discrimination', 'Economic discrimination', 'Hostile confrontation', 'Discrimination in education', 'Social pressure', 'Political pressure', 'Economic pressure', 'Other'].map(o => <Chk key={o} name="MTProblems" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LA3: How would you respond if son/daughter married outside your language community?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Proud', 'Hesitant', 'Normal', 'Uneasy', 'Embarrassed'].map(o => <Rad key={o} name="intermarriageFeeling" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LA4: How do you feel seeing next generation speak your mother tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Proud', 'Bad', 'Indifferent', 'Uneasy', 'Embarrassed'].map(o => <Rad key={o} name="nextGenMTFeeling" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LA4: In what respect is your language different from your parents'/grandparents'?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Pronunciation', 'Vocabulary', 'Use of specific sentences', 'Mixing of other languages', 'Way of speaking', 'Other'].map(o => <Chk key={o} name="langDifference" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LA5: How do you feel when young people speak other languages instead of mother tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Proud', 'Bad', 'Indifferent', 'Uneasy', 'Embarrassed'].map(o => <Rad key={o} name="youthOtherLangFeeling" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LA6: Why do parents not speak mother tongue to children regularly?</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{['Children understand another language better', 'Schooling is in another language', 'Speaking MT seen as less useful for future', 'Parents themselves are not fully fluent', 'Social pressure to use another language', 'Parents do speak the MT regularly', 'Parents feel shy or derogatory about MT'].map(o => <Chk key={o} name="parentsMTReasons" value={o} />)}</div>
        </div>
        <InputField label="LA7: Among all languages you speak, which do you love the most?" name="mostLovedLang" value={formData.mostLovedLang} onChange={hi} audioLabel="FormA_A6_LA_MostLovedLang" placeholder="Language name..."  onAudioSave={onAudioSave} />
      </div>
    ),
    7: (
      <div className="space-y-6">
        <Sec code="A8" title="Technology & Digital Resources (TDR)" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">TDR1: Which AI tools are available in your Mother Tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{['ChatGPT', 'Gemini', 'Claude', 'Grok', 'Deep seek', 'Microsoft Copilot', 'Other AI tool(s)', 'Not sure'].map(o => <Chk key={o} name="aiToolsMT" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">TDR2: Do you have access to a keyboard layout in your mother tongue?</label>
          <div className="grid grid-cols-2 gap-3">{['Yes, built-in', 'Yes, custom-installed', 'Developing', 'No'].map(o => <Rad key={o} name="keyboardAccess" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">TDR3: Can you write in your mother tongue on digital platforms?</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{['Yes, easily', 'Yes, with some difficulty', 'No'].map(o => <Rad key={o} name="digitalWriting" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">TDR4: Is there any corpus available in your mother tongue?</label>
          <div className="flex gap-3">{['Yes', 'No', "Don't know"].map(o => <Rad key={o} name="corpusAvailable" value={o} />)}</div>
          {formData.corpusAvailable === 'Yes' && <InputField label="If yes, specify" name="corpusDetails" value={formData.corpusDetails} onChange={hi} enableSpeech={false} />}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">TDR5: Which of the following is available in your mother tongue?</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{['Banking App', 'Health App', 'Educational App', 'Websites', 'Machine translation', 'Speech to text', 'Text to speech'].map(o => <Chk key={o} name="digitalResourcesMT" value={o} />)}</div>
        </div>
      </div>
    ),
    8: (
      <div className="space-y-6">
        <Sec code="A9" title="Media & Social Media (MSM)" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">MSM1: Digital platforms available in your mother tongue</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['TV Dramas/Programs', 'Radio Programs', 'News Channels', 'Films', 'Documentaries', 'Other'].map(o => <Chk key={o} name="digitalPlatformsMT" value={o} />)}</div>
          <InputField label="Other (specify)" name="digitalPlatformsMTOther" value={formData.digitalPlatformsMTOther} onChange={hi} enableSpeech={false} />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">MSM2: Which social media platforms do you use in your mother tongue regularly?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Facebook', 'TikTok', 'YouTube', 'Instagram', 'Snapchat', 'Other'].map(o => <Chk key={o} name="socialMediaUsed" value={o} />)}</div>
        </div>
      </div>
    ),
    9: (
      <div className="space-y-6">
        <Sec code="A10" title="Education Policy and Language (EPL)" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">EPL1: Your Mother tongue should be officially recognized at:</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{['National level', 'Provincial government level', 'Local government level', 'Community level', 'No need'].map(o => <Rad key={o} name="officialRecognition" value={o} />)}</div>
        </div>
        <FreqRow name="MTRespected" label="EPL2: Your mother tongue is respected like other languages." />
        <InputField label="EPL3: What language were you taught in first?" name="firstTaughtLanguage" value={formData.firstTaughtLanguage} onChange={hi}  onAudioSave={onAudioSave} />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">EPL4: At what level should mother-tongue education be given?</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{['Pre-school', 'Primary', 'Middle', 'Secondary', 'College', 'University', 'Not at all'].map(o => <Chk key={o} name="MTEducationLevel" value={o} />)}</div>
        </div>
      </div>
    ),
    10: (
      <div className="space-y-6">
        <Sec code="A11" title="Language Policy Awareness (LPA)" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LPA1: Current language policies promote which language/s?</label>
          <div className="grid grid-cols-2 gap-3">{['Mother tongue', 'English', 'Urdu', 'Community Language'].map(o => <Chk key={o} name="currentPoliciesPromote" value={o} />)}</div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LPA2: Who is responsible for protecting and promoting native languages?</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{['Government', 'Communities', 'Schools', 'NGOs', 'All of the above'].map(o => <Chk key={o} name="responsibleForNativeLangs" value={o} />)}</div>
        </div>
        {[
          { name: 'childrenLearnBestIn', label: 'LPA3: In which language do children learn better?' },
          { name: 'childrenThinkIn', label: 'LPA4: In which language do children think critically?' },
          { name: 'creativityIn', label: 'LPA5: Which language enhances creativity in children?' },
          { name: 'problemSolvingIn', label: 'LPA6: In which language do children solve problems creatively?' },
          { name: 'learningEnjoyableIn', label: 'LPA7: Which language makes learning more enjoyable?' },
          { name: 'creativeQsIn', label: 'LPA8: In which language do children ask more creative questions?' },
          { name: 'storytellingIn', label: 'LPA9: Which language improves storytelling and drawing skills?' },
          { name: 'classParticipationIn', label: 'LPA10: In which language do children participate more in class?' },
          { name: 'imaginationIn', label: 'LPA11: Which language helps children imagine new things easily?' },
          { name: 'expressIdeasIn', label: 'LPA12: In which language do children express ideas more clearly?' },
          { name: 'betterUnderstandingIn', label: 'LPA13: Which language increases interest and better understanding?' },
          { name: 'dropoutLang', label: 'LPA14: Which language is linked with dropout rate at primary level?' },
          { name: 'cognitiveLang', label: 'LPA15: Which language lays cognitive foundation for learning additional languages?' },
        ].map(item => <LangRow key={item.name} name={item.name} label={item.label} />)}
      </div>
    ),
    11: (
      <div className="space-y-6">
        <Sec code="A12" title="Language Rights and Identity (LRI)" />
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">LRI1: Speaking your mother tongue creates a hurdle in getting education or jobs?</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{['To great extent', 'To some extent', 'Not at all'].map(o => <Rad key={o} name="MTHurdle" value={o} />)}</div>
        </div>
        <TextAreaField label="Additional Comments / Notes" name="additionalComments" value={formData.additionalComments} onChange={hi} audioLabel="FormA_A11_AdditionalComments" rows={4} placeholder="Any additional observations or comments..."  onAudioSave={onAudioSave} />
      </div>
    ),
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-sky-600 p-8 text-white">
            <div className="flex items-center space-x-3 mb-2">
              <span className="px-3 py-1 bg-white/20 rounded-lg text-sm font-bold">FORM A</span>
              <span className="text-blue-100 text-sm">Geo Sociolinguistic Questionnaire — CeLTS, AIOU</span>
              <button onClick={() => setCurrentSection('newSurvey')} className="ml-auto flex items-center space-x-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-xl text-white text-sm font-semibold transition-all">
                <ChevronLeft className="w-4 h-4" /><span>Back</span>
              </button>
            </div>
            <h2 className="text-3xl font-bold">Sociolinguistic Questionnaire</h2>
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-1">
                <span>Section {step} of {totalSteps}</span>
                <span>{Math.round((step / totalSteps) * 100)}% complete</span>
              </div>
              <div className="h-2 bg-blue-800/30 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-yellow-400 to-amber-500 transition-all duration-500 rounded-full" style={{ width: `${(step / totalSteps) * 100}%` }} />
              </div>
            </div>
          </div>

          {/* Validation error banner */}
          {errors.length > 0 && (
            <div className="mx-8 mt-6 p-4 bg-red-50 border-2 border-red-300 rounded-2xl flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-red-700 mb-1">Please fill in the required fields before continuing:</p>
                <ul className="list-disc list-inside text-sm text-red-600 space-y-0.5">
                  {errors.map(e => <li key={e}>{e}</li>)}
                </ul>
              </div>
            </div>
          )}

          {/* Form body */}
          <form onSubmit={handleSubmit} className="p-8 md:p-12">
            {steps[step]}
            <div className="flex justify-between items-center pt-8 mt-8 border-t border-gray-100">
              <button type="button" onClick={handlePrev} disabled={step === 1}
                className={`px-6 py-3 rounded-xl font-semibold transition-all ${step === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}>
                ← Previous
              </button>
              {/* Step dots — clicking only goes backward (completed steps) */}
              <div className="flex space-x-1">
                {Array.from({ length: totalSteps }, (_, i) => (
                  <button key={i} type="button"
                    onClick={() => { if (i + 1 < step) { setErrors([]); setStep(i + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}
                    className={`w-3 h-3 rounded-full transition-all ${i + 1 === step ? 'bg-blue-600 scale-125' : i + 1 < step ? 'bg-green-400 cursor-pointer hover:bg-green-500' : 'bg-gray-200 cursor-not-allowed'}`}
                  />
                ))}
              </div>
              {step < totalSteps
                ? <button type="button" onClick={handleNext} className="px-6 py-3 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all">Next →</button>
                : <button type="submit" className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:shadow-lg transition-all flex items-center space-x-2"><CheckCircle className="w-5 h-5" /><span>Complete Form A</span></button>
              }
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// FORM B  (module-level)
// ─────────────────────────────────────────────────────────────────
const FormBSection = ({ surveyData, setSurveyData, setFormBComplete, setCurrentSection, onAudioSave }) => {
  const [formData, setFormData] = useState(surveyData.formB || {});
  const hi = useCallback((e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value })), []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSurveyData(prev => ({ ...prev, formB: formData }));
    setFormBComplete(true);
    setCurrentSection('newSurvey');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const questions = [
    { code: 'LR', cat: 'Language Resources', q: 'In your opinion, what is the most significant challenge to keeping your mother tongue alive for the next generation, and what could be done to encourage more people to use it?', name: 'languageResources' },
    { code: 'ML', cat: 'Multilingualism', q: 'If a young person in your community exclusively speaks a language other than their mother tongue, how is that viewed by the elders and by their peers?', name: 'multilingualism' },
    { code: 'DL', cat: 'Domain of Language Use', q: "If the youth prefer to speak a different language among themselves, what do you think is the main reason, and how will this change your community in 20 years?", name: 'domainLanguageUse' },
    { code: 'LM', cat: 'Language Maintenance', q: 'If you had the power to change one thing in your local school system or media to ensure your mother tongue thrives for the next 100 years, what would you change and why?', name: 'languageMaintenance' },
    { code: 'LA', cat: 'Language Attitudes', q: "Is there a belief that speaking the mother tongue 'slows down' a child's progress in learning English/National Language? Do you believe a person can be highly successful while being fully fluent in their mother tongue?", name: 'languageAttitudes' },
    { code: 'TDR', cat: 'Technology & Digital Resources', q: 'What is the biggest technical obstacle that stops you from using your mother tongue more on your smartphone or computer?', name: 'technologyDigital' },
    { code: 'MSM', cat: 'Media & Social Media', q: 'When you see your mother tongue used in mainstream media or by Social Media influencers, do you feel it is represented with dignity or used for comedy/uneducated roles? How does this affect your desire to speak it in public?', name: 'mediaSocialMedia' },
    { code: 'EPL', cat: 'Education Policy and Language', q: "Is it possible to have a school system that protects your mother tongue without harming a child's future career? How would that school look?", name: 'educationPolicy' },
    { code: 'LPA', cat: 'Language Policy Awareness', q: "If children learn better in their mother tongue but you still prefer English or Urdu, what is the main reason? Is it lack of books, exam pressure, or fear of job prospects?", name: 'languagePolicyAwareness' },
    { code: 'LRI', cat: 'Language Rights and Identity', q: 'In which institutions (courts, hospitals, police stations, elite schools) do you feel your mother tongue is most ignored? Describe a time this caused a real-life problem.', name: 'languageRightsIdentity' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-8 text-white">
            <div className="flex items-center space-x-3 mb-2">
              <span className="px-3 py-1 bg-white/20 rounded-lg text-sm font-bold">FORM B</span>
              <span className="text-emerald-100 text-sm">Village Head / Community Leader Interview</span>
              <button onClick={() => setCurrentSection('newSurvey')} className="ml-auto flex items-center space-x-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-xl text-white text-sm font-semibold transition-all">
                <ChevronLeft className="w-4 h-4" /><span>Back</span>
              </button>
            </div>
            <h2 className="text-3xl font-bold">Questionnaire for Village Head</h2>
            <p className="text-emerald-100 mt-1">In-depth interview on language preservation and community identity</p>
          </div>
          <form onSubmit={handleSubmit} className="p-8 md:p-12 space-y-8">
            <div className="grid md:grid-cols-2 gap-4 p-6 bg-emerald-50 rounded-2xl">
              <InputField label="Village Head Name" name="headName" value={formData.headName} onChange={hi} required enableSpeech={false} />
              <InputField label="Date" name="date" type="date" value={formData.date} onChange={hi} required enableSpeech={false} />
              <InputField label="Village/Area" name="village" value={formData.village} onChange={hi} required enableSpeech={false} />
              <InputField label="District" name="district" value={formData.district} onChange={hi} required enableSpeech={false} />
              <InputField label="Mother Tongue" name="motherTongue" value={formData.motherTongue} onChange={hi} enableSpeech={false} />
              <InputField label="Years as Village Head" name="yearsAsHead" type="number" value={formData.yearsAsHead} onChange={hi} enableSpeech={false} />
            </div>
            {questions.map((q, i) => (
              <div key={q.name} className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold text-sm">{i + 1}</div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-bold rounded">{q.code}</span>
                      <span className="text-sm font-semibold text-emerald-700">{q.cat}</span>
                    </div>
                    <p className="text-slate-800 font-medium mb-3">{q.q}</p>
                    <TextAreaField label="" name={q.name} value={formData[q.name]} onChange={hi} rows={4} placeholder="Please provide a detailed response..." required={i < 3} onAudioSave={onAudioSave} audioLabel={`FormB_Q${i+1}_${q.code}_${q.name}`} />
                  </div>
                </div>
                {i < questions.length - 1 && <hr className="border-emerald-100 mt-4" />}
              </div>
            ))}
            <div className="flex justify-end pt-4">
              <button type="submit" className="px-10 py-4 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-2xl font-bold text-lg shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all flex items-center space-x-3">
                <CheckCircle className="w-6 h-6" /><span>Complete Form B</span><ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// FORM C  (module-level)
// ─────────────────────────────────────────────────────────────────
const FormCSection = ({ surveyData, setSurveyData, setFormCComplete, setCurrentSection, onAudioSave, onComplete }) => {
  const [formData, setFormData] = useState(surveyData.formC || {});
  const [activeCategory, setActiveCategory] = useState(0);
  const hi = useCallback((e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value })), []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalData = { ...surveyData, formC: formData };
    setSurveyData(finalData);
    setFormCComplete(true);
    setCurrentSection('newSurvey');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const categories = [
    { title: 'Social Media in Society', color: 'from-purple-500 to-violet-600', bg: 'bg-purple-50', border: 'border-purple-200', questions: ['What do people in your area use social media for?', 'How has social media changed daily life of people?', 'How do young people use social media?', 'How do children use social media these days?', 'How has social media changed family life?', 'Do people talk more or less because of mobile phones? Why?', 'What kind of news do people get from social media?', 'Do people trust social media news? Explain.', 'Have you seen fights or misunderstandings because of social media?', 'How does social media affect students?', 'Does social media help people learn new things? How?', 'Does social media affect culture and traditions?', 'Overall, how do you feel about social media in our society?'] },
    { title: 'Loss of Culture and Traditions', color: 'from-orange-500 to-amber-600', bg: 'bg-orange-50', border: 'border-orange-200', questions: ['How was life in the past different from today in our culture?', 'What traditions do you think people are forgetting now?', 'How have young people changed in behavior and manners?', 'Do people still respect elders like before? Why or why not?', 'What cultural values are becoming weak in society?', 'How have weddings, festivals, and family events changed?', 'Do people follow old customs or modern ways more now?', 'What role does mobile and social media play in cultural change?', 'Are children learning Pakistani culture at home? Explain.', 'What good cultural habits are disappearing?', 'What bad habits are increasing in society?', 'How has dress, language, and lifestyle changed over time?', 'Do people care less about traditions today? Why?', 'What should be done to save our culture and values?', 'In your opinion, is our culture getting better or worse? Why?'] },
    { title: 'Education in Pakistan', color: 'from-blue-500 to-indigo-600', bg: 'bg-blue-50', border: 'border-blue-200', questions: ['How do you see education in Pakistan today?', 'How was education in the past compared to now?', 'What problems do students face in schools and colleges?', 'What problems do poor families face in sending children to school?', 'Why do many children stop going to school?', 'Do government schools give good education? Why or why not?', 'How are private schools different from government schools?', "Do you agree with this education policy: Mar nai piyar? Explain.", 'Do students respect teachers like before? Why?', "What role do parents play in children's education today?", 'How does poverty affect education?', 'Are boys and girls given equal chance to study? Explain.', 'Does education help young people get jobs? Why or why not?', 'What changes are needed in our education system?', 'What is your hope for the future of education in Pakistan?'] },
    { title: 'Politics and Policies', color: 'from-red-500 to-rose-600', bg: 'bg-red-50', border: 'border-red-200', questions: ['How do you see politics in Pakistan today?', 'How was politics in the past compared to now?', 'What problems do people face because of bad policies?', 'Do government policies help common people? Why or why not?', 'What kind of leaders do people want in Pakistan?', 'Do politicians keep their promises? Explain.', 'How do political decisions affect daily life of people?', 'Do you think rich and poor are treated equally by the system?', 'What makes people unhappy with the government?', 'Do people trust political leaders today? Why?', 'How does corruption affect the country?', 'Are policies made for people or for powerful groups?', 'What changes are needed in our political system?', 'What should government do first to help people?', "How do you see Pakistan's future politics?"] },
    { title: 'Mother Tongues in Pakistan', color: 'from-teal-500 to-cyan-600', bg: 'bg-teal-50', border: 'border-teal-200', questions: ['What language do people speak at home in your area?', 'How important is mother tongue for children, in your opinion?', "What's your opinion on English as the medium of instruction in schools?", 'How do children feel when school language is different from home language?', 'What problems do students face because of language in school?', 'Do people respect local languages today? Why or why not?', 'Why do some parents prefer English or Urdu instead of mother tongue?', 'Have you seen children forget their mother language? Explain.', 'How does mother tongue affect culture and identity?', 'Do teachers support mother tongue in early education? Why or why not?', 'What good things can happen if children study in their own language?', 'What bad things happen when mother tongue is ignored?', 'Does government have clear policy about mother tongue education?', 'Do policies help local languages or harm them?', 'What should be done to save and promote mother tongues in Pakistan?'] },
    { title: 'Quality Food and Medicine', color: 'from-green-500 to-emerald-600', bg: 'bg-green-50', border: 'border-green-200', questions: ['How easy or hard is it to get good food in your area?', 'Do people get fresh and healthy food easily? Why or why not?', 'What problems do people face in buying food these days?', 'Do you think food quality is better or worse than before? Explain.', 'Have you seen fake or poor-quality food being sold?', "How does bad quality food affect people's health?", 'Is good medicine easy to find in hospitals and shops?', 'Are medicines affordable for poor people? Why or why not?', 'Have you heard about fake or expired medicines? Explain.', 'How do people suffer because of poor medical system?', 'Do government rules protect people from bad food and medicine?', 'Are shopkeepers and companies checked properly by authorities?', 'What happens when there is no strong policy or control?', 'What should government do to improve food and medicine quality?', 'What is your overall feeling about health and safety in Pakistan?'] },
    { title: 'Local Games and Sports', color: 'from-yellow-500 to-orange-500', bg: 'bg-yellow-50', border: 'border-yellow-200', questions: ['What local games did children play in your area in the past?', 'What traditional games do children play these days?', 'Have local games decreased or disappeared? Why?', 'Which traditional games are being forgotten now?', 'Why do young people prefer mobile games or TV instead of outdoor games?', 'How important were local sports for health and friendship before?', 'Do children get enough chance to play outside now a days? Explain.', 'Are there playgrounds or open spaces in your area now?', 'How has city life or population growth affected local sports?', 'Do schools promote local games and sports? Why or why not?', 'Does government support local sports at community level?', 'Have you seen any sports programs for children in your area?', 'What problems stop young people from playing sports today?', 'What should be done to save local games and promote sports?', 'Overall, do you think sports culture is getting better or worse? Why?'] },
    { title: 'Local Dastans, Stories & Cultural Events', color: 'from-pink-500 to-rose-500', bg: 'bg-pink-50', border: 'border-pink-200', questions: ['What kind of old stories or folk tales do people in your area know?', 'Who used to tell these stories in the past?', 'Do children today know these old stories? Why or why not?', 'How have these stories or dastans changed over time?', 'What cultural events or festivals were celebrated in the past?', 'Are cultural events still celebrated today? If not, why?', 'How do people react to old traditions and stories today?', 'Have modern entertainment affected these stories and events?', 'Do schools or local institutions teach or promote old stories and culture?', 'Do government or local authorities support local cultural events?', 'What problems stop people from keeping these stories and events alive?', 'How important are these stories and events for culture and community?', 'What changes have you seen in how people celebrate cultural events?', 'What should be done to save old stories and local cultural events?', 'Do grandparents narrate dastan or folktales still the same way as in olden days?', 'Overall, do you think local culture and stories are getting stronger or weaker? Why?'] },
    { title: 'Local Customs, Traditions & Cultural Events', color: 'from-indigo-500 to-blue-600', bg: 'bg-indigo-50', border: 'border-indigo-200', questions: ['What were the old customs and traditions in your area?', 'How were marriages celebrated in the olden days?', 'How are marriages celebrated now? What changes do you observe?', 'What kind of local fairs (melas) or cultural events used to happen before?', 'Are fairs and events still celebrated today? Why or why not?', 'How have traditional dances, music, or performances changed over time?', 'Do young people today take part in local customs and festivals?', 'How do modern habits, TV, or mobile phones affect these traditions?', 'Are traditional foods, clothes, or rituals still practiced?', 'Do schools, communities, or government promote local culture and customs?', 'What problems stop people from keeping these traditions alive?', 'How important are these customs and events for community life and identity?', 'Have you noticed people copying other cultures more than following local traditions?', 'What should be done to save old customs, festivals, and cultural events?', 'Overall, do you think local culture and traditions are getting stronger or weaker? Why?'] },
    { title: 'Local Economics', color: 'from-slate-500 to-gray-600', bg: 'bg-slate-50', border: 'border-slate-200', questions: ['How do people in your area earn their living?', 'What are the main jobs or businesses here?', 'Has it become easier or harder to earn money now compared to the past?', 'What problems do people face in getting work or earning enough?', 'How are prices of food, goods, and services changing?', 'Do people have enough money to meet their daily needs?', 'Are small shops and local businesses doing well? Why or why not?', 'How does inflation or rising prices affect families in your area?', 'Do government policies help local businesses and workers? Why or why not?', 'Do banks, loans, or support programs reach local people?', 'What happens when people cannot earn enough or jobs are scarce?', 'Have you noticed changes in work patterns, like more people working in cities or abroad?', 'How do young people find work today compared to the past?', 'What should government or local authorities do to improve economic conditions?', 'Overall, do you think local economy is improving or getting worse? Why?'] },
    { title: "Women's Rights", color: 'from-fuchsia-500 to-pink-600', bg: 'bg-fuchsia-50', border: 'border-fuchsia-200', questions: ['How are women treated in your community?', 'Do girls go to school like boys? Why or why not?', 'At what age do girls usually get married in your area?', 'Do you think early marriage is a problem? Why?', 'What problems do women face because of early marriage?', 'Are women allowed to work outside home? Explain.', 'Do women have equal say in family decisions? Why or why not?', 'What challenges do women face in health, education, or work?', 'Do local customs or traditions harm women? Give examples.', 'How do people in your area react if women speak up or fight for rights?', 'Do government policies help women in your area? Why or why not?', "Have you seen changes in women's rights compared to the past?", "What should be done to improve women's rights and safety?", 'Are people aware of laws that protect women? Explain.', "Overall, do you think women's position in society is improving or getting worse?"] },
  ];

  const cat = categories[activeCategory];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-8 text-white">
            <div className="flex items-center space-x-3 mb-2">
              <span className="px-3 py-1 bg-white/20 rounded-lg text-sm font-bold">FORM C</span>
              <span className="text-purple-100 text-sm">Corpus Questions — {categories.length} Topics</span>
              <button onClick={() => setCurrentSection('newSurvey')} className="ml-auto flex items-center space-x-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-xl text-white text-sm font-semibold transition-all">
                <ChevronLeft className="w-4 h-4" /><span>Back</span>
              </button>
            </div>
            <h2 className="text-3xl font-bold">Open-Ended Corpus Questions</h2>
            <p className="text-purple-100 mt-1">Please answer in your native language — voice input supported</p>
          </div>
          <div className="flex flex-col md:flex-row">
            <div className="md:w-56 bg-gray-50 border-r border-gray-100 p-4 space-y-1 flex-shrink-0">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Topics</p>
              {categories.map((c, i) => (
                <button key={i} type="button" onClick={() => setActiveCategory(i)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${activeCategory === i ? 'bg-white shadow text-gray-900 font-semibold' : 'text-gray-600 hover:bg-white hover:text-gray-900'}`}>
                  {i + 1}. {c.title}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit} className="flex-1 p-8 space-y-6">
              <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-xl ${cat.bg} border ${cat.border}`}>
                <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${cat.color}`} />
                <span className="font-bold text-gray-800">{cat.title}</span>
                <span className="text-gray-500 text-sm">({cat.questions.length} questions)</span>
              </div>
              {cat.questions.map((q, i) => {
                const fn = `cat${activeCategory}_q${i}`;
                return (
                  <div key={i} className="space-y-2">
                    <div className="flex items-start space-x-3">
                      <span className={`flex-shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br ${cat.color} flex items-center justify-center text-white text-xs font-bold`}>{i + 1}</span>
                      <p className="text-slate-800 font-medium text-sm">{q}</p>
                    </div>
                    <TextAreaField label="" name={fn} value={formData[fn]} onChange={hi} rows={3} placeholder="Answer in your native language..." enableSpeech={true} onAudioSave={onAudioSave} audioLabel={`FormC_Cat${activeCategory+1}_${cat.title.replace(/\s+/g,'_').slice(0,20)}_Q${i+1}`} />
                  </div>
                );
              })}
              <div className="flex justify-between items-center pt-6 border-t border-gray-100">
                {activeCategory > 0
                  ? <button type="button" onClick={() => { setActiveCategory(activeCategory - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="px-5 py-2 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all">← Previous Topic</button>
                  : <div />
                }
                {activeCategory < categories.length - 1
                  ? <button type="button" onClick={() => { setActiveCategory(activeCategory + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`px-5 py-2 bg-gradient-to-r ${cat.color} text-white rounded-xl font-semibold hover:shadow-lg transition-all`}>Next Topic →</button>
                  : <button type="submit" className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:shadow-lg transition-all flex items-center space-x-2"><CheckCircle className="w-5 h-5" /><span>Complete Form C</span></button>
                }
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// MAIN APP COMPONENT
// ─────────────────────────────────────────────────────────────────
const GeoLinguisticSurvey = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole]               = useState(null);
  const [currentUser, setCurrentUser]         = useState(null);
  const [showLogin, setShowLogin]             = useState(false);
  const [showRegister, setShowRegister]       = useState(false);
  const [currentSection, setCurrentSection]   = useState('home');
  const [formAComplete, setFormAComplete]     = useState(false);
  const [formBComplete, setFormBComplete]     = useState(false);
  const [formCComplete, setFormCComplete]     = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen]   = useState(false);
  const [surveyData, setSurveyData]           = useState({ formA: {}, formB: {}, formC: {} });
  const [allSurveys, setAllSurveys]           = useState([]);  // all completed surveys for bulk export
  const [audioRecordings, setAudioRecordings]   = useState({});  // { fieldName: {url,blob,name} } for current survey
  const [scrollProgress, setScrollProgress]  = useState(0);
  const [navHistory, setNavHistory]           = useState([]);

  const goTo = (section) => {
    setNavHistory(h => [...h, currentSection]);
    setCurrentSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    if (navHistory.length === 0) return;
    const prev = navHistory[navHistory.length - 1];
    setNavHistory(h => h.slice(0, -1));
    setCurrentSection(prev);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Excel Export (SheetJS) ───────────────────────────────────────
  const buildWorkbook = (data, surveyorName) => {
    const XLSX = window.XLSX;
    if (!XLSX) { alert("SheetJS not loaded yet, try again in a moment."); return null; }
    const wb = XLSX.utils.book_new();
    const fA = data.formA || {}, fB = data.formB || {}, fC = data.formC || {};

    const sheetA = [["Field","Value"],
      ["Surveyor",surveyorName||""],["Interview Number",fA.interviewNumber||""],["Date",fA.date||""],
      ["Village/Town",fA.villageTown||""],["District",fA.district||""],["GPS East",fA.gpsEast||""],["GPS North",fA.gpsNorth||""],
      ["Consultant Name",fA.consultantName||""],["Sex",fA.sex||""],["Age Group",fA.ageGroup||""],
      ["Marital Status",fA.maritalStatus||""],["Literate",fA.literate||""],["Education Level",fA.educationLevel||""],
      ["Children",fA.hasChildren||""],["Ethnic Group",fA.ethnicGroup||""],["Religion",fA.religion||""],
      ["Place of Birth",fA.placeOfBirth||""],["Mother Tongue",fA.motherTongue||""],
      ["MT Other Name",fA.motherTongueOtherName||""],["Mother MT",fA.motherMotherTongue||""],
      ["Father MT",fA.fatherMotherTongue||""],["Spouse MT",fA.spouseMotherTongue||""],
      ["Early Life",fA.earlyLife||""],["Oral Literature",(fA.oralLiterature||[]).join(", ")],
      ["Written Material",fA.writtenMaterial||""],["Reading Frequency",fA.readingFrequency||""],
      ["Organizations",fA.organizations||""],["Online Content",(fA.onlineContent||[]).join(", ")],
      ["Proficient Languages",fA.proficientLanguages||""],["Family Languages",fA.familyLanguages||""],
      ["Children MT Freq",fA.childrenMotherTongueFreq||""],["Self MT Freq",fA.selfMotherTongueFreq||""],
      ["Youth MT Use",fA.youthMotherTongueUse||""],["Language Domains",fA.languageDomains||""],
      ["Reading Language",fA.readingLanguage||""],["Children Instruction Lang",fA.childrenInstructionLanguage||""],
      ["Social Media MT",(fA.socialMediaMT||[]).join(", ")],["Social Media Freq",fA.socialMediaFreq||""],
      ["Follows MT Pages",fA.followsMTPages||""],["Content Producers",(fA.contentProducers||[]).join(", ")],
      ["Intermarriage Communities",fA.intermarriageCommunities||""],["Intermarriage Language",fA.intermarriageLanguage||""],
      ["MT Education Support",(fA.MTEducationSupport||[]).join(", ")],["Feeling Speaking MT",fA.feelingSpeakingMT||""],
      ["MT Problems",(fA.MTProblems||[]).join(", ")],["Intermarriage Feeling",fA.intermarriageFeeling||""],
      ["Next Gen MT Feeling",fA.nextGenMTFeeling||""],["Lang Difference",(fA.langDifference||[]).join(", ")],
      ["Youth Other Lang Feeling",fA.youthOtherLangFeeling||""],["Parents MT Reasons",(fA.parentsMTReasons||[]).join(", ")],
      ["Most Loved Lang",fA.mostLovedLang||""],["AI Tools MT",(fA.aiToolsMT||[]).join(", ")],
      ["Keyboard Access",fA.keyboardAccess||""],["Digital Writing",fA.digitalWriting||""],
      ["Corpus Available",fA.corpusAvailable||""],["Digital Resources MT",(fA.digitalResourcesMT||[]).join(", ")],
      ["Digital Platforms MT",(fA.digitalPlatformsMT||[]).join(", ")],["Social Media Used",(fA.socialMediaUsed||[]).join(", ")],
      ["Official Recognition",fA.officialRecognition||""],["MT Respected",fA.MTRespected||""],
      ["First Taught Language",fA.firstTaughtLanguage||""],["MT Education Level",(fA.MTEducationLevel||[]).join(", ")],
      ["Current Policies Promote",(fA.currentPoliciesPromote||[]).join(", ")],
      ["Responsible For Native Langs",(fA.responsibleForNativeLangs||[]).join(", ")],
      ["MT Hurdle",fA.MTHurdle||""],["Additional Comments",fA.additionalComments||""],
    ];
    const wsA = XLSX.utils.aoa_to_sheet(sheetA);
    wsA['!cols'] = [{wch:30},{wch:60}];
    XLSX.utils.book_append_sheet(wb, wsA, 'Form A');

    const sheetB = [["Field","Value"],
      ["Village Head Name",fB.headName||""],["Date",fB.date||""],["Village",fB.village||""],
      ["District",fB.district||""],["Mother Tongue",fB.motherTongue||""],["Years as Head",fB.yearsAsHead||""],
      ["Language Resources",fB.languageResources||""],["Multilingualism",fB.multilingualism||""],
      ["Domain Language Use",fB.domainLanguageUse||""],["Language Maintenance",fB.languageMaintenance||""],
      ["Language Attitudes",fB.languageAttitudes||""],["Technology Digital",fB.technologyDigital||""],
      ["Media Social Media",fB.mediaSocialMedia||""],["Education Policy",fB.educationPolicy||""],
      ["Language Policy Awareness",fB.languagePolicyAwareness||""],["Language Rights Identity",fB.languageRightsIdentity||""],
    ];
    const wsB = XLSX.utils.aoa_to_sheet(sheetB);
    wsB['!cols'] = [{wch:28},{wch:80}];
    XLSX.utils.book_append_sheet(wb, wsB, 'Form B');

    const catTitles = ['Social Media','Culture Loss','Education','Politics','Mother Tongues','Food Medicine','Sports','Stories','Customs','Economics','Womens Rights'];
    const sheetC = [["Category","Q#","Response"]];
    catTitles.forEach((cat,ci) => { for(let qi=0;qi<20;qi++){const k=`cat${ci}_q${qi}`;if(fC[k]!==undefined)sheetC.push([cat,qi+1,fC[k]||""]);} });
    const wsC = XLSX.utils.aoa_to_sheet(sheetC);
    wsC['!cols'] = [{wch:22},{wch:5},{wch:80}];
    XLSX.utils.book_append_sheet(wb, wsC, 'Form C');

    return wb;
  };

  // Download survey package: folder-named zip with Excel + all audio recordings
  const downloadSurveyPackage = async (data, recordings) => {
    const XLSX   = window.XLSX;
    const JSZip  = window.JSZip;
    if (!XLSX)  { alert("SheetJS not loaded yet, please wait a moment."); return; }
    if (!JSZip) { alert("JSZip not loaded yet, please wait a moment."); return; }

    const d      = data || surveyData;
    const recs   = recordings || audioRecordings;
    const name   = (d.formA && d.formA.consultantName) || currentUser?.name || 'Survey';
    const date   = (d.formA && d.formA.date) || new Date().toISOString().slice(0,10);
    const folder = `GLS_${name}_${date}`;   // ← folder name = survey identity

    const zip = new JSZip();
    const dir = zip.folder(folder);

    // 1. Excel file inside the folder
    const wb      = buildWorkbook(d, name);
    if (!wb) return;
    const wbArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    dir.file(`${folder}.xlsx`, wbArray);

    // 2. All audio recordings inside same folder
    const recEntries = Object.entries(recs);
    if (recEntries.length > 0) {
      const audioDir = dir.folder('recordings');
      await Promise.all(recEntries.map(async ([fieldName, rec]) => {
        try {
          const arrayBuf = await rec.blob.arrayBuffer();
          audioDir.file(rec.name, arrayBuf);
        } catch(e) { console.warn('Could not add audio for', fieldName, e); }
      }));
    }

    // 3. Generate zip and trigger download
    const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zipBlob);
    a.download = `${folder}.zip`;
    a.click();
  };

  // Legacy single export (used by Export All button)
  const exportToExcel = (data, sName) => {
    const XLSX = window.XLSX;
    if (!XLSX) { alert("SheetJS not loaded yet."); return; }
    const d    = data || surveyData;
    const n    = sName || (d.formA && d.formA.consultantName) || currentUser?.name || 'Survey';
    const date = (d.formA && d.formA.date) || new Date().toISOString().slice(0,10);
    const wb   = buildWorkbook(d, n);
    if (wb) XLSX.writeFile(wb, `GLS_${n}_${date}.xlsx`);
  };

  // Export ALL surveys — one row per survey in summary sheet + individual sheets per survey
  // Export All = download zip with current survey Excel + all audio recordings
  const exportAllToExcel = async () => {
    const XLSX  = window.XLSX;
    const JSZip = window.JSZip;
    if (!XLSX)  { alert("SheetJS not loaded yet, please wait a moment and try again."); return; }
    if (!JSZip) { alert("JSZip not loaded yet, please wait a moment and try again."); return; }
    const hasData = surveyData.formA?.interviewNumber || surveyData.formA?.consultantName ||
                    surveyData.formB?.headName || Object.keys(surveyData.formC || {}).length > 0;
    if (!hasData) { alert("No survey data yet. Fill in at least Form A to export."); return; }
    await downloadSurveyPackage(surveyData, audioRecordings);
  };
  const [totalSurveys, setTotalSurveys]       = useState(2847);
  const [activeSurveyors]                     = useState(156);
  const [todaysSurveys, setTodaysSurveys]     = useState(23);
  const [pendingApprovals, setPendingApprovals] = useState(5);

  const [surveyorStats, setSurveyorStats] = useState({
    todayCompleted: 3, todayTarget: 10, weeklyCompleted: 18,
    monthlyCompleted: 87, totalCompleted: 234,
    currentArea: 'Rawalpindi District',
    assignedAreas: ['Rawalpindi', 'Islamabad', 'Murree']
  });

  const [surveyors, setSurveyors] = useState([
    { id: 1, name: 'Ahmed Khan', area: 'Rawalpindi', status: 'active', todayCount: 4, totalCount: 156, approval: 'approved' },
    { id: 2, name: 'Fatima Ali', area: 'Islamabad', status: 'active', todayCount: 6, totalCount: 243, approval: 'approved' },
    { id: 3, name: 'Hassan Malik', area: 'Murree', status: 'inactive', todayCount: 0, totalCount: 89, approval: 'approved' },
    { id: 4, name: 'Ayesha Zahid', area: 'Pending', status: 'pending', todayCount: 0, totalCount: 0, approval: 'pending' },
  ]);

  useEffect(() => {
    const handleScroll = () => {
      const winH = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      setScrollProgress((window.scrollY / (docH - winH)) * 100);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Load SheetJS + JSZip
  useEffect(() => {
    if (!window.XLSX) {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      document.head.appendChild(s);
    }
    if (!window.JSZip) {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      document.head.appendChild(s);
    }
  }, []);

  const completeSurvey = (finalData) => {
    const entry = { ...finalData, completedAt: new Date().toISOString(), surveyorName: currentUser?.name || 'Unknown', id: Date.now() };
    setAllSurveys(prev => [...prev, entry]);
    setTotalSurveys(p => p + 1);
    setTodaysSurveys(p => p + 1);
    setSurveyorStats(p => ({ ...p, todayCompleted: p.todayCompleted + 1, weeklyCompleted: p.weeklyCompleted + 1, monthlyCompleted: p.monthlyCompleted + 1, totalCompleted: p.totalCompleted + 1 }));
  };

  // Called by each InputField/TextAreaField when recording finishes
  const saveAudioRecording = useCallback((fieldName, rec) => {
    setAudioRecordings(prev => ({ ...prev, [fieldName]: rec }));
  }, []);

  const startNewSurvey = () => {
    setSurveyData({ formA: {}, formB: {}, formC: {} });
    setAudioRecordings({});
    setFormAComplete(false);
    setFormBComplete(false);
    setFormCComplete(false);
    setNavHistory([]);
    setCurrentSection('newSurvey');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Login Modal ──────────────────────────────────────────────────
  const LoginModal = () => {
    const [loginType, setLoginType] = useState('surveyor');
    const [email, setEmail]         = useState('');
    const [password, setPassword]   = useState('');
    const [showPw, setShowPw]       = useState(false);
    const demo = { admin: { email: 'admin@celts.edu.pk', password: 'admin123', name: 'Dr. Admin' }, surveyor: { email: 'surveyor@celts.edu.pk', password: 'survey123', name: 'Ahmed Khan' } };

    const handleLogin = (e) => {
      e.preventDefault();
      const c = demo[loginType];
      if (email === c.email && password === c.password) {
        setIsAuthenticated(true); setUserRole(loginType);
        setCurrentUser({ name: c.name, email, role: loginType });
        setShowLogin(false);
        setCurrentSection(loginType === 'admin' ? 'adminDashboard' : 'surveyorDashboard');
      } else { alert('Invalid credentials! Please use the demo credentials shown.'); }
    };
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden relative">
          <div className="bg-gradient-to-r from-blue-600 to-sky-600 p-6 text-white">
            <h2 className="text-2xl font-bold">Welcome Back</h2>
            <p className="text-blue-100 mt-1">Login to your account</p>
          </div>
          <div className="p-8">
            <div className="flex gap-2 mb-6">
              {['surveyor', 'admin'].map(t => (
                <button key={t} onClick={() => { setLoginType(t); setEmail(''); setPassword(''); }}
                  className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${loginType === t ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {t === 'surveyor' ? <><User className="w-4 h-4 inline mr-2" />Surveyor</> : <><Shield className="w-4 h-4 inline mr-2" />Admin</>}
                </button>
              ))}
            </div>
            <div className="mb-6 p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
              <p className="text-sm font-semibold text-amber-800 mb-2">Demo Credentials:</p>
              <div className="text-xs space-y-1 text-amber-700">
                <p><strong>Email:</strong> {demo[loginType].email}</p>
                <p><strong>Password:</strong> {demo[loginType].password}</p>
              </div>
              <button type="button" onClick={() => { setEmail(demo[loginType].email); setPassword(demo[loginType].password); }}
                className="mt-2 px-3 py-1 bg-amber-500 text-white rounded-lg text-xs font-semibold hover:bg-amber-600 transition-all">
                Use Demo Credentials
              </button>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" placeholder="your@email.com" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                <div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" placeholder="••••••••" required />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">{showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
                </div>
              </div>
              <button type="submit" className="w-full py-3 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all">
                Login as {loginType === 'admin' ? 'Administrator' : 'Surveyor'}
              </button>
            </form>
            <div className="mt-6 text-center">
              <p className="text-gray-600">Don't have an account?{' '}
                <button onClick={() => { setShowLogin(false); setShowRegister(true); }} className="text-blue-600 font-semibold hover:underline">Register as Surveyor</button>
              </p>
            </div>
          </div>
          <button onClick={() => setShowLogin(false)} className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-lg p-2"><X className="w-5 h-5" /></button>
        </div>
      </div>
    );
  };

  // ── Register Modal ───────────────────────────────────────────────
  const RegisterModal = () => {
    const [fd, setFd] = useState({ fullName: '', email: '', phone: '', cnic: '', area: '', password: '' });
    const [showPw, setShowPw] = useState(false);
    const handleRegister = (e) => {
      e.preventDefault();
      setPendingApprovals(p => p + 1);
      setSurveyors(p => [...p, { id: p.length + 1, name: fd.fullName, area: 'Pending', status: 'pending', todayCount: 0, totalCount: 0, approval: 'pending' }]);
      alert('Registration successful! Please wait for admin approval.');
      setShowRegister(false);
    };
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto relative">
          <div className="bg-gradient-to-r from-blue-600 to-sky-600 p-6 text-white sticky top-0">
            <h2 className="text-2xl font-bold">Register as Surveyor</h2>
          </div>
          <div className="p-8">
            <form onSubmit={handleRegister} className="space-y-4">
              {[['Full Name', 'fullName', 'text', <User className="w-5 h-5 text-gray-400" />], ['Email', 'email', 'email', <Mail className="w-5 h-5 text-gray-400" />], ['Phone', 'phone', 'tel', <Phone className="w-5 h-5 text-gray-400" />], ['CNIC', 'cnic', 'text', <Hash className="w-5 h-5 text-gray-400" />]].map(([lbl, key, tp, icon]) => (
                <div key={key}>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{lbl}</label>
                  <div className="relative">{icon && React.cloneElement(icon, { className: 'absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400' })}
                    <input type={tp} value={fd[key]} onChange={e => setFd({ ...fd, [key]: e.target.value })} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none" required />
                  </div>
                </div>
              ))}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Preferred Area</label>
                <div className="relative"><MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <select value={fd.area} onChange={e => setFd({ ...fd, area: e.target.value })} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none appearance-none" required>
                    <option value="">Select area</option>
                    {['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Peshawar', 'Quetta'].map(a => <option key={a}>{a}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                <div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input type={showPw ? 'text' : 'password'} value={fd.password} onChange={e => setFd({ ...fd, password: e.target.value })} className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:border-blue-500 focus:outline-none" required />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">{showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
                </div>
              </div>
              <button type="submit" className="w-full py-3 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all">Submit Registration</button>
            </form>
          </div>
          <button onClick={() => setShowRegister(false)} className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-lg p-2"><X className="w-5 h-5" /></button>
        </div>
      </div>
    );
  };

  // ── Back Button ─────────────────────────────────────────────────
  const BackButton = ({ label = 'Back' }) => (
    navHistory.length > 0 ? (
      <button onClick={goBack}
        className="flex items-center space-x-2 px-4 py-2 bg-white/80 hover:bg-white border border-gray-200 rounded-xl text-slate-700 font-semibold shadow-sm hover:shadow-md transition-all group">
        <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        <span>{label}</span>
      </button>
    ) : null
  );

  // ── Navigation ───────────────────────────────────────────────────
  const Navigation = () => (
    <>
      <div className="fixed top-0 left-0 right-0 z-50">
        <div className="h-1.5 bg-gradient-to-r from-blue-500 via-sky-500 to-teal-500 shadow-lg transition-all" style={{ width: `${scrollProgress}%` }} />
        <nav className="bg-gradient-to-r from-slate-800 via-blue-900 to-slate-800 shadow-2xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-20">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-2xl blur-lg opacity-70 animate-pulse" />
                  <div className="relative bg-gradient-to-br from-yellow-400 to-amber-500 p-3 rounded-2xl shadow-xl"><Globe className="w-7 h-7 text-white" /></div>
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-white tracking-tight">Geo-Linguistic Survey</h1>
                  <p className="text-xs text-sky-300 font-semibold tracking-widest uppercase">Pakistan</p>
                </div>
              </div>
              <div className="hidden md:flex items-center space-x-2">
                {!isAuthenticated ? (
                  <>
                    {['home', 'about'].map(s => (
                      <button key={s} onClick={() => goTo(s)}
                        className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold transition-all ${currentSection === s ? 'bg-gradient-to-r from-sky-400 to-blue-500 text-white shadow-lg scale-105' : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'}`}>
                        {s === 'home' ? <Home className="w-4 h-4" /> : <Info className="w-4 h-4" />}
                        <span className="capitalize">{s}</span>
                      </button>
                    ))}
                    <button onClick={() => setShowLogin(true)} className="flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-yellow-400 to-amber-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
                      <LogIn className="w-4 h-4" /><span>Login</span>
                    </button>
                  </>
                ) : (
                  <>
                    {userRole === 'admin' ? (
                      <>
                        <button onClick={() => goTo('adminDashboard')} className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold transition-all ${currentSection === 'adminDashboard' ? 'bg-gradient-to-r from-sky-400 to-blue-500 text-white shadow-lg' : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'}`}><BarChart3 className="w-4 h-4" /><span>Dashboard</span></button>
                        <button onClick={() => goTo('manageSurveyors')} className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold transition-all ${currentSection === 'manageSurveyors' ? 'bg-gradient-to-r from-sky-400 to-blue-500 text-white shadow-lg' : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'}`}><Users className="w-4 h-4" /><span>Surveyors</span></button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => goTo('surveyorDashboard')} className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold transition-all ${currentSection === 'surveyorDashboard' ? 'bg-gradient-to-r from-sky-400 to-blue-500 text-white shadow-lg' : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'}`}><Activity className="w-4 h-4" /><span>My Dashboard</span></button>
                        <button onClick={() => goTo('newSurvey')} className="flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all"><ClipboardList className="w-4 h-4" /><span>New Survey</span></button>
                      </>
                    )}
                    <div className="w-px h-8 bg-white/20 mx-2" />
                    <div className="flex items-center space-x-3">
                      <div className="text-right"><p className="text-xs text-sky-300">Logged in as</p><p className="text-sm font-semibold text-white">{currentUser?.name}</p></div>
                      <button onClick={() => { setIsAuthenticated(false); setUserRole(null); setCurrentUser(null); setCurrentSection('home'); }} className="p-2.5 bg-red-500/20 hover:bg-red-500/30 text-white rounded-xl transition-all"><LogOut className="w-5 h-5" /></button>
                    </div>
                  </>
                )}
              </div>
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2.5 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
                {mobileMenuOpen ? <X className="w-6 h-6 text-white" /> : <Menu className="w-6 h-6 text-white" />}
              </button>
            </div>
          </div>
        </nav>
      </div>
      <div className="h-20" />
    </>
  );

  // ── New Survey Section ───────────────────────────────────────────
  const NewSurveySection = () => (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-white py-12">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-white">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-3xl font-bold">Start New Survey</h2>
              <button onClick={goBack} className="flex items-center space-x-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-white font-semibold transition-all">
                <ChevronLeft className="w-5 h-5" /><span>Back</span>
              </button>
            </div>
            <p className="text-green-100">Select survey type and begin data collection</p>
          </div>
          <div className="p-8 md:p-12">
            {/* Action buttons row */}
            <div className="flex flex-wrap gap-3 mb-6">
              <button onClick={startNewSurvey}
                className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-xl font-semibold shadow-md hover:shadow-lg transition-all">
                <ClipboardList className="w-5 h-5" /><span>Reset &amp; Start New</span>
              </button>
              <button onClick={exportAllToExcel}
                className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-semibold shadow-md hover:shadow-lg transition-all">
                <Download className="w-5 h-5" /><span>Export All ({allSurveys.length + (surveyData.formA?.interviewNumber ? 1 : 0)})</span>
              </button>
            </div>
            {/* Completion status */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { label: 'Form A', done: formAComplete, color: 'blue' },
                { label: 'Form B', done: formBComplete, color: 'emerald' },
                { label: 'Form C', done: formCComplete, color: 'purple' },
              ].map(({ label, done, color }) => (
                <div key={label} className={`p-4 rounded-2xl text-center border-2 ${done ? `bg-${color}-50 border-${color}-300` : 'bg-gray-50 border-gray-200'}`}>
                  <div className={`w-10 h-10 mx-auto mb-2 rounded-full flex items-center justify-center ${done ? `bg-${color}-500` : 'bg-gray-300'}`}>
                    {done ? <CheckCircle className="w-6 h-6 text-white" /> : <Circle className="w-6 h-6 text-white" />}
                  </div>
                  <p className={`font-bold text-sm ${done ? `text-${color}-700` : 'text-gray-500'}`}>{label}</p>
                  <p className={`text-xs mt-1 ${done ? 'text-green-600' : 'text-gray-400'}`}>{done ? '✓ Complete' : 'Pending'}</p>
                </div>
              ))}
            </div>

            <h3 className="text-xl font-bold text-slate-800 mb-6">Select Survey Type</h3>
            <div className="space-y-4">
              {[
                { label: 'Form A — Geo Sociolinguistic Questionnaire', desc: 'Individual sociolinguistic profile (CeLTS/AIOU)', icon: <FileText className="w-7 h-7" />, action: () => setCurrentSection('formA'), color: 'from-blue-500 to-sky-500', done: formAComplete },
                { label: 'Form B — Village Head Questionnaire', desc: 'Community leader interview on language preservation', icon: <Users className="w-7 h-7" />, action: () => setCurrentSection('formB'), color: 'from-emerald-500 to-teal-500', done: formBComplete },
                { label: 'Form C — Corpus Questions', desc: 'Open-ended topics on culture, society & language', icon: <BookOpen className="w-7 h-7" />, action: () => setCurrentSection('formC'), color: 'from-purple-500 to-pink-500', done: formCComplete },
              ].map((item, i) => (
                <button key={i}
                  onClick={item.action}
                  className={`w-full p-6 bg-white border-2 rounded-2xl transition-all group ${item.done ? 'border-green-300 bg-green-50 hover:border-green-400' : 'border-gray-200 hover:border-blue-400 hover:bg-blue-50 cursor-pointer'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`w-14 h-14 bg-gradient-to-br ${item.color} rounded-xl flex items-center justify-center text-white`}>{item.icon}</div>
                      <div className="text-left">
                        <h4 className="text-lg font-bold text-slate-800">{item.label}</h4>
                        <p className="text-sm text-slate-600">{item.desc}</p>
                        {item.done && <p className="text-xs text-green-600 mt-1 flex items-center"><CheckCircle className="w-3 h-3 mr-1" />Completed — click to review/edit</p>}
                      </div>
                    </div>
                    <ArrowRight className="w-6 h-6 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-2 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Home / About / Dashboards (kept inline — they have no form state) ──
  const HomeSection = () => (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-500/30 rounded-full filter blur-3xl animate-blob" />
        <div className="absolute top-40 right-10 w-96 h-96 bg-sky-500/30 rounded-full filter blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute bottom-20 left-1/2 w-96 h-96 bg-teal-500/30 rounded-full filter blur-3xl animate-blob animation-delay-4000" />
      </div>
      <div className="relative max-w-7xl mx-auto px-4 py-20">
        <div className="text-center mb-20 animate-fadeInUp">
          <span className="inline-flex items-center px-4 py-1.5 bg-gradient-to-r from-yellow-400 to-amber-500 text-white text-sm font-bold rounded-full shadow-lg mb-4">
            <Sparkles className="w-4 h-4 mr-2" />OFFICIAL SURVEY PLATFORM
          </span>
          <h1 className="text-5xl md:text-7xl font-black mb-6">
            <span className="bg-gradient-to-r from-yellow-300 via-white to-sky-300 bg-clip-text text-transparent">Geo-Linguistic Survey</span>
          </h1>
          <p className="text-2xl font-bold text-white mb-2">Islamic Republic of Pakistan</p>
          <p className="text-lg text-slate-300 max-w-3xl mx-auto mt-6 leading-relaxed">
            A comprehensive initiative to document, preserve, and celebrate the rich tapestry of languages spoken across Pakistan's diverse communities.
          </p>
          <div className="flex flex-wrap justify-center gap-6 mt-12">
            {!isAuthenticated ? (
              <>
                <button onClick={() => setShowLogin(true)} className="px-10 py-5 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-2xl font-bold text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all flex items-center space-x-3">
                  <LogIn className="w-6 h-6" /><span>Surveyor Login</span><ArrowRight className="w-6 h-6" />
                </button>
                <button onClick={() => setShowRegister(true)} className="px-10 py-5 bg-white/90 text-blue-700 border-2 border-blue-300 rounded-2xl font-bold text-lg hover:bg-sky-50 transition-all shadow-lg">
                  <UserPlus className="w-6 h-6 inline mr-2" />Register Now
                </button>
              </>
            ) : userRole === 'surveyor' ? (
              <button onClick={() => goTo('newSurvey')} className="px-10 py-5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl font-bold text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all flex items-center space-x-3">
                <ClipboardList className="w-6 h-6" /><span>Start New Survey</span><ArrowRight className="w-6 h-6" />
              </button>
            ) : (
              <button onClick={() => goTo('adminDashboard')} className="px-10 py-5 bg-gradient-to-r from-blue-600 to-sky-600 text-white rounded-2xl font-bold text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all flex items-center space-x-3">
                <BarChart3 className="w-6 h-6" /><span>Go to Dashboard</span><ArrowRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-8 mb-16">
          <h2 className="text-2xl font-bold text-center text-slate-800 mb-8">Live Survey Statistics</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[{ val: totalSurveys.toLocaleString(), label: 'Total Surveys', badge: `+${todaysSurveys} today`, color: 'blue' }, { val: activeSurveyors, label: 'Active Surveyors', badge: 'Field teams', color: 'sky' }, { val: 87, label: 'Languages Documented', badge: 'Growing daily', color: 'teal' }, { val: 142, label: 'Districts Covered', badge: 'Nationwide', color: 'cyan' }].map((s, i) => (
              <div key={i} className="text-center p-6 bg-gradient-to-br from-blue-50 to-sky-50 rounded-2xl">
                <div className="text-4xl font-black text-blue-600 mb-2">{s.val}</div>
                <p className="text-slate-600 font-semibold">{s.label}</p>
                <p className="text-green-600 text-sm font-semibold mt-2">{s.badge}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const AboutSection = () => (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-50 py-20">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-6"><BackButton label="← Back to Home" /></div>
        <div className="text-center mb-16">
          <h2 className="text-5xl font-black bg-gradient-to-r from-blue-600 to-sky-600 bg-clip-text text-transparent mb-4">About the Survey</h2>
          <p className="text-xl text-slate-700 max-w-3xl mx-auto">Understanding Pakistan's linguistic landscape through scientific documentation</p>
        </div>
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-sky-600 p-8 text-white">
            <h3 className="text-3xl font-bold mb-2">Centre for Languages and Translation Studies (CeLTS)</h3>
            <p className="text-lg opacity-90">Allama Iqbal Open University (AIOU), Islamabad</p>
          </div>
          <div className="p-10 space-y-8">
            <div>
              <h4 className="text-2xl font-bold text-slate-800 mb-4">Mission</h4>
              <p className="text-slate-700 leading-relaxed">The Geo-Linguistic Survey of Pakistan aims to create a comprehensive database of all languages spoken across Pakistan, documenting their geographic distribution, speaker populations, and sociolinguistic characteristics.</p>
            </div>
            <div>
              <h4 className="text-2xl font-bold text-slate-800 mb-4">Objectives</h4>
              <ul className="space-y-3">
                {['Document all indigenous and minority languages of Pakistan', 'Map linguistic boundaries and dialect variations', 'Assess language vitality and endangerment levels', 'Create digital resources for language preservation', 'Support mother tongue education initiatives', 'Build comprehensive linguistic corpus for research'].map((o, i) => (
                  <li key={i} className="flex items-start"><CheckCircle className="w-6 h-6 text-blue-600 mr-3 mt-0.5 flex-shrink-0" /><span className="text-slate-700">{o}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const AdminDashboard = () => (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-50 py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-black text-slate-800">Admin Dashboard</h1>
          <div className="flex items-center space-x-3">
            <button onClick={() => exportToExcel()} className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-blue-500 to-sky-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
              <Download className="w-5 h-5" /><span>Export Current</span>
            </button>
            <button onClick={exportAllToExcel} className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
              <Download className="w-5 h-5" /><span>Export All ({allSurveys.length + (surveyData.formA?.interviewNumber ? 1 : 0)})</span>
            </button>
            <BackButton />
          </div>
        </div>
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {[{ icon: ClipboardList, val: totalSurveys.toLocaleString(), label: 'Total Surveys' }, { icon: Users, val: activeSurveyors, label: 'Field Surveyors' }, { icon: Clock, val: todaysSurveys, label: "Today's Surveys" }, { icon: AlertCircle, val: pendingApprovals, label: 'Approvals Pending' }].map((m, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-lg p-6">
              <m.icon className="w-10 h-10 text-blue-600 mb-4" />
              <div className="text-3xl font-bold text-slate-800">{m.val}</div>
              <p className="text-sm text-slate-600 mt-1">{m.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const SurveyorDashboard = () => (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-white py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-4xl font-black text-slate-800">My Dashboard</h1>
          <div className="flex items-center space-x-3">
            <button onClick={() => exportToExcel()} className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-blue-500 to-sky-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
              <Download className="w-5 h-5" /><span>Export Current</span>
            </button>
            <button onClick={exportAllToExcel} className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
              <Download className="w-5 h-5" /><span>Export All ({allSurveys.length + (surveyData.formA?.interviewNumber ? 1 : 0)})</span>
            </button>
            <BackButton />
          </div>
        </div>
        <p className="text-lg text-slate-600 mb-8">Welcome back, {currentUser?.name}</p>
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-8">
          <h3 className="text-2xl font-bold text-slate-800 mb-6">Today's Progress</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-4 bg-green-50 rounded-xl"><p className="text-sm text-gray-600">Today Completed</p><p className="text-3xl font-bold text-green-700">{surveyorStats.todayCompleted} / {surveyorStats.todayTarget}</p></div>
            <div className="p-4 bg-blue-50 rounded-xl"><p className="text-sm text-gray-600">Weekly</p><p className="text-3xl font-bold text-blue-700">{surveyorStats.weeklyCompleted}</p></div>
            <div className="p-4 bg-purple-50 rounded-xl"><p className="text-sm text-gray-600">Total</p><p className="text-3xl font-bold text-purple-700">{surveyorStats.totalCompleted}</p></div>
          </div>
          <div className="flex gap-3 mt-6 flex-wrap">
            <button onClick={startNewSurvey} className="px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all">
              <ClipboardList className="w-5 h-5 inline mr-2" />New Survey (Reset)
            </button>
            <button onClick={() => goTo('newSurvey')} className="px-6 py-4 bg-gradient-to-r from-blue-500 to-sky-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all">
              <ArrowRight className="w-5 h-5 inline mr-2" />Continue Current
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const ManageSurveyors = () => (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-sky-50 py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-black text-slate-800">Manage Surveyors</h1>
          <BackButton />
        </div>
        {pendingApprovals > 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-6 mb-8">
            <h3 className="text-xl font-bold text-amber-800 mb-4"><AlertCircle className="w-6 h-6 inline mr-2" />Pending Approvals ({pendingApprovals})</h3>
            <div className="space-y-3">
              {surveyors.filter(s => s.approval === 'pending').map(sv => (
                <div key={sv.id} className="flex items-center justify-between p-4 bg-white rounded-xl">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center text-white font-bold">{sv.name.charAt(0)}</div>
                    <div><p className="font-semibold text-slate-800">{sv.name}</p><p className="text-sm text-slate-600">{sv.area}</p></div>
                  </div>
                  <div className="flex space-x-2">
                    <button onClick={() => { setSurveyors(surveyors.map(s => s.id === sv.id ? { ...s, approval: 'approved', status: 'active' } : s)); setPendingApprovals(p => p - 1); }}
                      className="px-4 py-2 bg-green-500 text-white rounded-lg font-semibold hover:bg-green-600 transition-all"><Check className="w-4 h-4 inline mr-1" />Approve</button>
                    <button className="px-4 py-2 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition-all"><X className="w-4 h-4 inline mr-1" />Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <h3 className="text-2xl font-bold text-slate-800 mb-6">Active Surveyors</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b border-gray-200">{['Name', 'Area', 'Status', 'Today', 'Total'].map(h => <th key={h} className="text-left py-3 px-4 text-sm font-semibold text-gray-700">{h}</th>)}</tr></thead>
              <tbody>
                {surveyors.filter(s => s.approval === 'approved').map(sv => (
                  <tr key={sv.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-semibold">{sv.name}</td>
                    <td className="py-3 px-4 text-sm">{sv.area}</td>
                    <td className="py-3 px-4"><span className={`px-3 py-1 rounded-full text-xs font-semibold ${sv.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{sv.status}</span></td>
                    <td className="py-3 px-4 text-sm">{sv.todayCount}</td>
                    <td className="py-3 px-4 text-sm font-semibold">{sv.totalCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Open Ended Section ───────────────────────────────────────────

  // ── Main render ──────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @keyframes blob { 0%,100%{transform:translate(0,0) scale(1)} 33%{transform:translate(30px,-50px) scale(1.1)} 66%{transform:translate(-20px,20px) scale(0.9)} }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideDown { from{opacity:0;transform:translateY(-10px)} to{opacity:1;transform:translateY(0)} }
        .animate-blob{animation:blob 7s infinite}
        .animation-delay-2000{animation-delay:2s}
        .animation-delay-4000{animation-delay:4s}
        .animate-fadeInUp{animation:fadeInUp 1s ease-out}
        .animate-slideDown{animation:slideDown 0.3s ease-out}
      `}</style>
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        {showLogin && <LoginModal />}
        {showRegister && <RegisterModal />}
        {currentSection === 'home'              && <HomeSection />}
        {currentSection === 'about'             && <AboutSection />}
        {currentSection === 'adminDashboard'    && <AdminDashboard />}
        {currentSection === 'surveyorDashboard' && <SurveyorDashboard />}
        {currentSection === 'manageSurveyors'   && <ManageSurveyors />}
        {currentSection === 'newSurvey'         && <NewSurveySection />}
        {currentSection === 'formA'             && (
          <FormASection
            surveyData={surveyData} setSurveyData={setSurveyData}
            setFormAComplete={setFormAComplete} setCurrentSection={setCurrentSection}
            onAudioSave={saveAudioRecording}
          />
        )}
        {currentSection === 'formB'             && (
          <FormBSection
            surveyData={surveyData} setSurveyData={setSurveyData}
            setFormBComplete={setFormBComplete} setCurrentSection={setCurrentSection}
            onAudioSave={saveAudioRecording}
          />
        )}
        {currentSection === 'formC'             && (
          <FormCSection
            surveyData={surveyData} setSurveyData={setSurveyData}
            setFormCComplete={setFormCComplete} setCurrentSection={setCurrentSection}
            onAudioSave={saveAudioRecording}
          />
        )}
      </div>
    </>
  );
};

export default GeoLinguisticSurvey;