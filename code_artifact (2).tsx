import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { 
  CheckCircle, Copy, Users, ClipboardList, AlertCircle, PlusCircle, Filter, 
  Settings, ArrowRight, Calendar, Power, Trash2, ShieldCheck, ListPlus, Edit3, Type, List, CheckSquare, Edit, X
} from 'lucide-react';

// ==========================================
// 1. إعدادات قاعدة البيانات المشتركة (Firebase)
// ==========================================
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// ==========================================
// 2. ثوابت النظام
// ==========================================
const PREDEFINED_SHUBAHS = ['الفرقان', 'الأخيار', 'الأبرار', 'سفراء الذكر', 'رحاب القرآن', 'أبو بكر', 'الأشبال'];

const DEFAULT_FIELDS = [
  { id: 'f_name', label: 'اسم الطالب الرباعي', type: 'text', required: true },
  { id: 'f_shubah', label: 'الشعبة التابع لها', type: 'select', options: ['الأخيار', 'الأشبال'], required: true },
  { id: 'f_approval', label: 'هل تم تسليم ورقة الموافقة؟', type: 'radio', options: ['نعم', 'لا'], required: true },
  { 
    id: 'f_payment', 
    label: 'هل تم الدفع؟', 
    type: 'radio', 
    options: ['نعم', 'لا'], 
    required: true,
    hasFollowUp: true,
    followUpTrigger: 'نعم',
    followUpDefaultValue: 'كاملاً'
  }
];

// ==========================================
// 3. المكون الرئيسي للتطبيق
// ==========================================
export default function App() {
  const [user, setUser] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  
  // البيانات القادمة من قاعدة البيانات
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  
  // حالة التنقل في الموقع
  const [currentView, setCurrentView] = useState('home'); 
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // تسجيل الدخول لقاعدة البيانات السحابية
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) { console.error("Auth Error:", error); }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // جلب البيانات بشكل لحظي (Real-time Sync)
  useEffect(() => {
    if (!user) return;
    
    // جلب الفعاليات
    const eventsRef = collection(db, 'artifacts', appId, 'public', 'data', 'trip_events');
    const unsubEvents = onSnapshot(eventsRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setEvents(data);
    });

    // جلب التسجيلات
    const regRef = collection(db, 'artifacts', appId, 'public', 'data', 'trip_registrations');
    const unsubRegs = onSnapshot(regRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRegistrations(data);
    });

    return () => { unsubEvents(); unsubRegs(); };
  }, [user]);

  const showToast = (message, type = 'success') => {
    setToastMessage({ text: message, type });
    setTimeout(() => setToastMessage(''), 3000);
  };

  const goBack = () => {
    if (currentView === 'event_workspace') {
      setCurrentView(isAdmin ? 'admin_dash' : 'visitor_events');
      setSelectedEvent(null);
    } else {
      setCurrentView('home');
      setIsAdmin(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 text-gray-800 font-sans pb-20">
      
      {/* الترويسة (Header) */}
      <header className="bg-white shadow-sm border-b-4 border-teal-600 pb-4 pt-6 px-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#0d9488 2px, transparent 2px)', backgroundSize: '30px 30px' }}></div>
        <div className="max-w-5xl mx-auto flex flex-col items-center justify-center relative z-10">
          {currentView !== 'home' && (
            <div className="w-full flex justify-start mb-2">
              <button onClick={goBack} className="flex items-center gap-2 text-teal-700 bg-teal-50 hover:bg-teal-100 py-2 px-4 rounded-xl font-bold text-sm">
                <ArrowRight size={18} /> رجوع
              </button>
            </div>
          )}
          <div className="w-24 h-24 md:w-32 md:h-32 mb-3 bg-white rounded-2xl flex items-center justify-center overflow-hidden border-2 border-teal-50 shadow-sm">
            <img src="image.png" alt="الشعار" className="object-contain w-full h-full p-2" onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} />
            <div className="hidden flex-col items-center justify-center text-teal-700 w-full h-full bg-teal-50">
               <ShieldCheck size={32} className="mb-1" />
               <span className="text-xs font-bold text-center">مسجد<br/>أبو هريرة</span>
            </div>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-teal-800 text-center tracking-tight">نظام الأنشطة المتقدم</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 md:p-6">
        {currentView === 'home' && (
          <div className="flex flex-col md:flex-row gap-6 mt-8">
            <button onClick={() => setCurrentView('visitor_events')} className="flex-1 bg-white border border-gray-200 rounded-3xl p-8 flex flex-col items-center justify-center gap-4 hover:shadow-xl hover:border-teal-400 transition-all group">
              <div className="p-5 bg-teal-50 text-teal-600 rounded-2xl group-hover:bg-teal-600 group-hover:text-white transition-colors"><Users size={48} /></div>
              <h2 className="text-2xl font-extrabold">بوابة التسجيل</h2>
              <p className="text-gray-500 text-center font-medium">تسجيل الطلاب في الأنشطة وعرض الجداول المتاحة.</p>
            </button>
            <button onClick={() => setCurrentView('admin_login')} className="flex-1 bg-white border border-gray-200 rounded-3xl p-8 flex flex-col items-center justify-center gap-4 hover:shadow-xl hover:border-gray-400 transition-all group">
              <div className="p-5 bg-gray-50 text-gray-600 rounded-2xl group-hover:bg-gray-800 group-hover:text-white transition-colors"><Settings size={48} /></div>
              <h2 className="text-2xl font-extrabold">إدارة النظام</h2>
              <p className="text-gray-500 text-center font-medium">تأسيس الفعاليات وتعديل بيانات المسجلين (للمشرفين فقط).</p>
            </button>
          </div>
        )}

        {currentView === 'admin_login' && <AdminLogin onSuccess={() => { setIsAdmin(true); setCurrentView('admin_dash'); }} showToast={showToast} />}
        {currentView === 'admin_dash' && <AdminDashboard events={events} onSelectEvent={(e) => { setSelectedEvent(e); setCurrentView('event_workspace'); }} showToast={showToast} />}
        {currentView === 'visitor_events' && <VisitorEvents events={events.filter(e => e.isActive)} onSelectEvent={(e) => { setSelectedEvent(e); setCurrentView('event_workspace'); }} />}
        {currentView === 'event_workspace' && selectedEvent && <EventWorkspace event={selectedEvent} registrations={registrations.filter(r => r.eventId === selectedEvent.id)} user={user} showToast={showToast} isAdmin={isAdmin} />}
      </main>

      {/* رسائل التنبيه العائمة */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-6 py-3 rounded-2xl shadow-xl text-white font-bold text-sm ${toastMessage.type === 'error' ? 'bg-red-500' : 'bg-teal-600'}`}>
            {toastMessage.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
            {toastMessage.text}
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// شاشة تسجيل دخول الإدارة
// ==========================================
function AdminLogin({ onSuccess, showToast }) {
  const [pin, setPin] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    if (pin === 'نشاط123') {
      showToast('تم تسجيل الدخول بنجاح');
      onSuccess();
    } else {
      showToast('كلمة المرور غير صحيحة', 'error');
      setPin('');
    }
  };
  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl shadow-sm border border-gray-200 p-8 mt-10">
      <div className="flex justify-center mb-6 text-gray-400"><ShieldCheck size={64} /></div>
      <h2 className="text-xl font-bold text-center mb-6">الرجاء إدخال كلمة مرور الإدارة</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="كلمة المرور..." className="w-full text-center text-xl p-4 border-2 border-gray-200 rounded-xl focus:border-teal-500 outline-none font-bold tracking-widest" autoFocus />
        <button type="submit" className="w-full py-4 bg-gray-800 hover:bg-gray-900 text-white font-bold rounded-xl transition-all shadow-md">دخول للوحة التحكم</button>
      </form>
    </div>
  );
}

// ==========================================
// لوحة تحكم المشرف (Dashboard)
// ==========================================
function AdminDashboard({ events, onSelectEvent, showToast }) {
  const [isCreating, setIsCreating] = useState(false);
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><ListPlus className="text-teal-600" /> إدارة الفعاليات</h2>
        <button onClick={() => setIsCreating(!isCreating)} className="bg-teal-600 hover:bg-teal-700 text-white py-2 px-5 rounded-xl font-bold text-sm shadow-sm transition-colors">
          {isCreating ? 'إلغاء' : 'تأسيس فعالية جديدة'}
        </button>
      </div>

      {isCreating && <DynamicEventBuilder onSuccess={() => setIsCreating(false)} showToast={showToast} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {events.length === 0 && !isCreating && <div className="col-span-full p-10 text-center text-gray-500 bg-white rounded-3xl border border-dashed border-gray-300">لا توجد فعاليات. قم بإنشاء الأولى!</div>}
        {events.map(event => <EventCard key={event.id} event={event} onSelect={() => onSelectEvent(event)} isAdmin={true} showToast={showToast} />)}
      </div>
    </div>
  );
}

// ==========================================
// منشئ النماذج والفعاليات الديناميكي
// ==========================================
function DynamicEventBuilder({ onSuccess, showToast }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [fields, setFields] = useState(JSON.parse(JSON.stringify(DEFAULT_FIELDS))); 
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addField = (type) => {
    const newField = { 
      id: 'f_' + Date.now(), label: type === 'select' ? 'اختر الشعبة أو الفئة' : 'بند جديد', type, required: true,
      options: type === 'select' ? [] : (type === 'radio' ? ['نعم', 'لا'] : undefined)
    };
    setFields([...fields, newField]);
  };

  const updateField = (id, key, value) => setFields(fields.map(f => f.id === id ? { ...f, [key]: value } : f));
  const removeField = (id) => setFields(fields.filter(f => f.id !== id));

  const toggleSelectOption = (fieldId, optionValue) => {
    setFields(fields.map(f => {
      if (f.id === fieldId) {
        const currentOptions = f.options || [];
        return currentOptions.includes(optionValue) 
          ? { ...f, options: currentOptions.filter(o => o !== optionValue) } 
          : { ...f, options: [...currentOptions, optionValue] };
      }
      return f;
    }));
  };

  const handleSave = async () => {
    if (!title.trim() || fields.length === 0) return showToast('الرجاء إدخال اسم الفعالية وتحديد بند واحد على الأقل.', 'error');
    const invalidSelect = fields.find(f => f.type === 'select' && (!f.options || f.options.length === 0));
    if (invalidSelect) return showToast(`الرجاء اختيار شعبة واحدة على الأقل في الحقل "${invalidSelect.label}".`, 'error');

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'trip_events'), {
        title: title.trim(), date: date || 'غير محدد', fields, isActive: true, createdAt: Date.now()
      });
      showToast('تم تأسيس الفعالية بنجاح!');
      onSuccess();
    } catch (e) { showToast('خطأ أثناء الحفظ.', 'error'); } 
    finally { setIsSubmitting(false); }
  };

  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-teal-100 animate-fade-in space-y-6">
      <h3 className="text-lg font-black text-teal-800 border-b-2 border-teal-50 pb-3">تصميم فعالية ونموذج تسجيل جديد</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1">اسم الفعالية الأساسي *</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="مثال: رحلة غمدان" className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-teal-500 font-bold" />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1">تاريخ الفعالية</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-teal-500 font-bold" />
        </div>
      </div>

      <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200">
        <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Edit3 size={18}/> بنود نموذج التسجيل (الفورم)</h4>
        <div className="space-y-4 mb-4">
          {fields.map((field, index) => (
            <div key={field.id} className="bg-white p-4 rounded-xl border border-gray-200 relative group">
              <button onClick={() => removeField(field.id)} className="absolute top-4 left-4 text-gray-400 hover:text-red-500"><Trash2 size={18}/></button>
              <div className="flex items-center gap-3 mb-3">
                <span className="bg-teal-100 text-teal-800 text-xs font-bold px-2 py-1 rounded">رقم {index + 1}</span>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">{field.type === 'text' ? 'نص' : field.type === 'select' ? 'قائمة شعب/فئات' : 'خيارات'}</span>
              </div>
              <input type="text" value={field.label} onChange={(e) => updateField(field.id, 'label', e.target.value)} placeholder="السؤال أو اسم البند..." className="w-full p-2 border-b-2 border-gray-200 focus:border-teal-500 outline-none font-bold text-gray-800 mb-3" />

              {field.type === 'select' && (
                <div className="bg-gray-50 p-3 rounded-lg mt-2">
                  <label className="block text-sm font-bold text-gray-700 mb-2">اختر الشعب التي تريد إدراجها في هذه الفعالية:</label>
                  <div className="flex flex-wrap gap-2">
                    {PREDEFINED_SHUBAHS.map(shubah => (
                      <label key={shubah} className={`flex items-center gap-2 p-2 rounded-lg border-2 cursor-pointer transition-all text-sm font-bold ${field.options?.includes(shubah) ? 'bg-teal-50 border-teal-500 text-teal-800' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                        <input type="checkbox" checked={field.options?.includes(shubah) || false} onChange={() => toggleSelectOption(field.id, shubah)} className="hidden" />
                        {field.options?.includes(shubah) && <CheckSquare size={14} className="text-teal-600" />}
                        {shubah}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {field.type === 'radio' && (
                <div className="bg-gray-50 p-3 rounded-lg mt-2 text-sm">
                  <label className="block text-xs font-bold text-gray-600 mb-1">الخيارات (افصل بينها بفاصلة , أو شرطة -)</label>
                  <input type="text" value={field.options.join(' - ')} onChange={(e) => updateField(field.id, 'options', e.target.value.split(/[,-]/).map(s => s.trim()).filter(s => s))} className="w-full p-2 border border-gray-300 rounded focus:border-teal-500 outline-none bg-white" />
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-700">
                      <input type="checkbox" checked={field.hasFollowUp || false} onChange={e => updateField(field.id, 'hasFollowUp', e.target.checked)} className="accent-teal-600 w-4 h-4" />
                      هل تريد إظهار مربع نص إضافي لتعبئته عند اختيار إجابة محددة؟
                    </label>
                    {field.hasFollowUp && (
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <input type="text" placeholder="الخيار الذي يُظهر المربع (مثال: نعم)" value={field.followUpTrigger || ''} onChange={e => updateField(field.id, 'followUpTrigger', e.target.value)} className="p-2 border rounded" />
                        <input type="text" placeholder="النص الافتراضي الجاهز (مثال: كاملاً)" value={field.followUpDefaultValue || ''} onChange={e => updateField(field.id, 'followUpDefaultValue', e.target.value)} className="p-2 border rounded font-bold text-teal-700" />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button onClick={() => addField('text')} className="flex items-center gap-1 bg-white border border-gray-300 hover:border-teal-500 text-gray-700 px-3 py-2 rounded-lg text-sm font-bold transition-colors"><Type size={16}/> إضافة نص</button>
          <button onClick={() => addField('select')} className="flex items-center gap-1 bg-white border border-gray-300 hover:border-teal-500 text-gray-700 px-3 py-2 rounded-lg text-sm font-bold transition-colors"><List size={16}/> إضافة قائمة (شعب)</button>
          <button onClick={() => addField('radio')} className="flex items-center gap-1 bg-white border border-gray-300 hover:border-teal-500 text-gray-700 px-3 py-2 rounded-lg text-sm font-bold transition-colors"><CheckSquare size={16}/> إضافة خيارات (نعم/لا)</button>
        </div>
      </div>
      <button onClick={handleSave} disabled={isSubmitting} className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md transition-all">
        {isSubmitting ? 'جاري الحفظ...' : 'حفظ الفعالية واعتماد النموذج'}
      </button>
    </div>
  );
}

// ==========================================
// كرت الفعالية (مع إمكانية الحذف للآدمن)
// ==========================================
function EventCard({ event, onSelect, isAdmin, showToast }) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const toggleStatus = async (e) => {
    e.stopPropagation();
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_events', event.id), { isActive: !event.isActive });
      showToast(`تم ${!event.isActive ? 'تفعيل' : 'إيقاف'} الفعالية`);
    } catch (err) { showToast('حدث خطأ', 'error'); }
  };

  const confirmDeleteEvent = async (e) => {
    e.stopPropagation();
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_events', event.id));
      showToast('تم حذف الفعالية بنجاح.');
      setShowDeleteModal(false);
    } catch (err) { showToast('خطأ أثناء حذف الفعالية', 'error'); }
  };

  return (
    <>
      <div onClick={onSelect} className={`relative bg-white rounded-3xl p-6 border-2 transition-all cursor-pointer shadow-sm hover:shadow-md ${event.isActive ? 'border-teal-100 hover:border-teal-400' : 'border-gray-200 opacity-75'}`}>
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-bold text-gray-800 pr-2 border-r-4 border-teal-500">{event.title}</h3>
          {isAdmin && (
            <div className="flex gap-2">
              <button onClick={(e) => { e.stopPropagation(); setShowDeleteModal(true); }} className="p-2 rounded-full bg-red-50 text-red-500 hover:bg-red-100"><Trash2 size={18} /></button>
              <button onClick={toggleStatus} className={`p-2 rounded-full ${event.isActive ? 'bg-orange-50 text-orange-600' : 'bg-green-50 text-green-600'}`} title={event.isActive ? "إيقاف التسجيل" : "تفعيل التسجيل"}><Power size={18} /></button>
            </div>
          )}
        </div>
        <p className="flex items-center gap-2 text-sm text-gray-500 font-medium mb-3"><Calendar size={16} /> {event.date}</p>
        <div className="flex flex-wrap gap-1">
          {event.fields.filter(f => f.type === 'select').map((f, i) => f.options.slice(0,3).map(opt => (
             <span key={`sh-${i}-${opt}`} className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">{opt}</span>
          )))}
        </div>
        {!event.isActive && isAdmin && <div className="absolute top-0 left-0 bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-br-2xl rounded-tl-3xl">مغلق</div>}
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50 backdrop-blur-sm animate-fade-in" onClick={(e) => e.stopPropagation()}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 size={32} /></div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">حذف الفعالية</h2>
            <p className="text-gray-500 mb-6 font-medium">هل أنت متأكد من حذف فعالية "{event.title}"؟ سيتم مسحها من النظام بالكامل.</p>
            <div className="flex gap-3">
              <button onClick={confirmDeleteEvent} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl transition-colors">نعم، احذف الفعالية</button>
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-3 rounded-xl transition-colors">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ==========================================
// قائمة فعاليات الزوار
// ==========================================
function VisitorEvents({ events, onSelectEvent }) {
  if (events.length === 0) return <div className="p-12 text-center text-gray-500 bg-white rounded-3xl">لا توجد فعاليات متاحة للتسجيل حالياً.</div>;
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold text-gray-800 px-2 border-r-4 border-teal-600">الفعاليات المتاحة:</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {events.map(e => <EventCard key={e.id} event={e} onSelect={() => onSelectEvent(e)} isAdmin={false} showToast={() => {}} />)}
      </div>
    </div>
  );
}

// ==========================================
// مساحة العمل للفعالية (تسجيل + جداول)
// ==========================================
function EventWorkspace({ event, registrations, user, showToast, isAdmin }) {
  const [activeTab, setActiveTab] = useState('form');
  return (
    <div className="animate-fade-in">
      <div className="bg-teal-50 border border-teal-100 rounded-2xl p-4 mb-6 flex justify-between items-center">
        <div><span className="text-teal-600 text-xs font-bold uppercase tracking-wider block">الفعالية الحالية</span><h2 className="text-xl font-black text-teal-900">{event.title}</h2></div>
        {!event.isActive && <span className="bg-red-100 text-red-800 text-xs font-bold px-3 py-1 rounded-full">مغلق</span>}
      </div>
      <div className="flex bg-white rounded-2xl shadow-sm mb-6 border border-gray-200 p-1.5 gap-1">
        <button onClick={() => setActiveTab('form')} className={`flex-1 py-3 font-bold rounded-xl ${activeTab === 'form' ? 'bg-teal-600 text-white' : 'text-gray-500 hover:bg-teal-50'}`}>تسجيل جديد</button>
        <button onClick={() => setActiveTab('tables')} className={`flex-1 py-3 font-bold rounded-xl ${activeTab === 'tables' ? 'bg-teal-600 text-white' : 'text-gray-500 hover:bg-teal-50'}`}>{isAdmin ? 'الجداول والتعديل' : 'جداول البيانات'}</button>
      </div>
      {activeTab === 'form' ? <DynamicForm event={event} user={user} showToast={showToast} /> : <DynamicDataViewer event={event} registrations={registrations} showToast={showToast} isAdmin={isAdmin} user={user} />}
    </div>
  );
}

// ==========================================
// نموذج التسجيل الديناميكي
// ==========================================
function DynamicForm({ event, user, showToast, initialData = null, onSaveComplete = null }) {
  const [responses, setResponses] = useState(initialData ? initialData.responses : {});
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!event.isActive && !initialData) return <div className="p-10 text-center text-red-500 bg-white rounded-3xl font-bold">التسجيل مغلق لهذه الفعالية.</div>;

  const handleChange = (fieldId, value) => setResponses(prev => ({ ...prev, [fieldId]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return showToast("انتظر قليلاً للاتصال بالقاعدة..", "error");

    let isValid = true;
    event.fields.forEach(f => { if (f.required && !responses[f.id]) isValid = false; });
    if (!isValid) return showToast("الرجاء تعبئة جميع الحقول المطلوبة.", "error");

    setIsSubmitting(true);
    try {
      if (initialData) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_registrations', initialData.id), {
          responses, lastUpdated: Date.now()
        });
        showToast('تم تعديل البيانات بنجاح!');
        if (onSaveComplete) onSaveComplete();
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'trip_registrations'), {
          eventId: event.id, responses, timestamp: Date.now()
        });
        showToast('تم التسجيل بنجاح!');
        setResponses({});
      }
    } catch (err) { showToast('حدث خطأ.', 'error'); } 
    finally { setIsSubmitting(false); }
  };

  return (
    <div className={initialData ? "" : "bg-white rounded-3xl shadow-sm border border-gray-100 p-6 md:p-8"}>
      <form onSubmit={handleSubmit} className="space-y-6">
        {event.fields.map(field => (
          <div key={field.id} className="space-y-2 bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <label className="block text-sm font-bold text-gray-700">{field.label} {field.required && '*'}</label>
            {field.type === 'text' && (
              <input type="text" value={responses[field.id] || ''} onChange={e => handleChange(field.id, e.target.value)} className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-teal-500 bg-white" />
            )}
            {field.type === 'select' && (
              <select value={responses[field.id] || ''} onChange={e => handleChange(field.id, e.target.value)} className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-teal-500 bg-white font-bold">
                <option value="" disabled>-- اختر --</option>
                {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            )}
            {field.type === 'radio' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-3">
                  {field.options?.map(opt => (
                    <label key={opt} className={`flex-1 min-w-[100px] flex items-center justify-center gap-2 p-3 bg-white border-2 rounded-xl cursor-pointer transition-all ${responses[field.id] === opt ? 'border-teal-500 text-teal-800 shadow-sm' : 'border-gray-200 text-gray-600'}`}>
                      <input type="radio" name={field.id} value={opt} checked={responses[field.id] === opt} onChange={e => { handleChange(field.id, opt); if (field.hasFollowUp) { if (opt === field.followUpTrigger) { handleChange(field.id + '_followup', field.followUpDefaultValue || ''); } else { handleChange(field.id + '_followup', ''); } } }} className="hidden" />
                      <span className="font-bold">{opt}</span>
                    </label>
                  ))}
                </div>
                {field.hasFollowUp && responses[field.id] === field.followUpTrigger && (
                  <div className="animate-fade-in pt-2">
                    <input type="text" value={responses[field.id + '_followup'] || ''} onChange={e => handleChange(field.id + '_followup', e.target.value)} className="w-full p-3 border-2 border-teal-200 rounded-xl bg-white focus:border-teal-500 font-bold text-teal-800" required />
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-lg mt-4">
          {isSubmitting ? 'جاري الحفظ...' : (initialData ? 'حفظ التعديلات' : 'تسجيل البيانات')}
        </button>
      </form>
    </div>
  );
}

// ==========================================
// عارض البيانات (الجداول + التعديل والحذف للآدمن)
// ==========================================
function DynamicDataViewer({ event, registrations, showToast, isAdmin, user }) {
  const filterField = event.fields.find(f => f.type === 'select');
  const [filterValue, setFilterValue] = useState('الكل');
  
  const [editingRecord, setEditingRecord] = useState(null);
  const [deletingRecordId, setDeletingRecordId] = useState(null);

  const filteredData = useMemo(() => {
    let data = [...registrations];
    if (filterField && filterValue !== 'الكل') data = data.filter(r => r.responses[filterField.id] === filterValue);
    return data.sort((a,b) => (b.timestamp||0) - (a.timestamp||0));
  }, [registrations, filterField, filterValue]);

  const confirmDelete = async () => {
    if (!deletingRecordId) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_registrations', deletingRecordId));
      showToast('تم حذف السجل بنجاح.');
    } catch(e) { showToast('خطأ أثناء الحذف', 'error'); }
    setDeletingRecordId(null);
  };

  const generateText = () => {
    let t = `جداول: ${event.title}\n`;
    if (filterField && filterValue !== 'الكل') t += `تصنيف: ${filterValue}\n`;
    t += event.fields.map(f => f.label).join('\t') + '\n';
    filteredData.forEach(reg => {
      t += event.fields.map(f => {
        let val = reg.responses[f.id] || '-';
        if (f.hasFollowUp && val === f.followUpTrigger && reg.responses[f.id+'_followup']) val += ` (${reg.responses[f.id+'_followup']})`;
        return val;
      }).join('\t') + '\n';
    });
    return t;
  };

  const doCopy = () => {
    const t = generateText();
    if(navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(()=>showToast('تم النسخ')).catch(()=>fallbackCopy(t)); } else fallbackCopy(t);
  };
  const fallbackCopy = (t) => {
    let ta = document.createElement("textarea"); ta.value = t; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.focus(); ta.select();
    try{ document.execCommand('copy'); showToast('تم النسخ'); } catch(e){ showToast('فشل النسخ','error'); } document.body.removeChild(ta);
  };

  return (
    <div className="space-y-6">
      {filterField && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 mb-3 text-sm flex items-center gap-2"><Filter size={16}/> تصفية حسب: {filterField.label}</h3>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setFilterValue('الكل')} className={`px-4 py-1.5 rounded-xl text-sm font-bold ${filterValue === 'الكل' ? 'bg-teal-100 text-teal-800 border-2 border-teal-300' : 'bg-gray-50 border-2 border-gray-200'}`}>الكل</button>
            {filterField.options?.map(o => (
              <button key={o} onClick={() => setFilterValue(o)} className={`px-4 py-1.5 rounded-xl text-sm font-bold ${filterValue === o ? 'bg-teal-100 text-teal-800 border-2 border-teal-300' : 'bg-gray-50 border-2 border-gray-200'}`}>{o}</button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-200 p-4 flex justify-between items-center">
          <h2 className="font-extrabold text-gray-800">العدد: <span className="text-teal-600">{filteredData.length}</span></h2>
          <button onClick={doCopy} disabled={filteredData.length===0} className="flex items-center gap-1 bg-white border-2 border-teal-600 text-teal-700 px-4 py-1.5 rounded-lg font-bold text-sm disabled:opacity-50"><Copy size={16}/> نسخ الجدول</button>
        </div>
        
        {filteredData.length === 0 ? (
           <div className="p-10 text-center text-gray-400 font-bold">لا توجد بيانات مسجلة.</div>
        ) : (
          <div>
             <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-white border-b-2 border-gray-100 text-gray-500">
                  <tr>
                    <th className="p-4 border-l border-gray-50 w-12 text-center">#</th>
                    {event.fields.map(f => <th key={f.id} className="p-4 border-l border-gray-50 font-bold whitespace-nowrap">{f.label}</th>)}
                    {isAdmin && <th className="p-4 font-bold text-center w-24">إجراءات</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredData.map((reg, idx) => (
                    <tr key={reg.id} className="hover:bg-gray-50">
                      <td className="p-4 text-center font-bold text-gray-400">{idx + 1}</td>
                      {event.fields.map(f => {
                        let val = reg.responses[f.id] || '-';
                        let extra = f.hasFollowUp && val === f.followUpTrigger && reg.responses[f.id+'_followup'] ? ` (${reg.responses[f.id+'_followup']})` : '';
                        return (
                          <td key={f.id} className={`p-4 border-l border-gray-50 font-bold ${val === 'نعم' ? 'text-teal-700' : val === 'لا' ? 'text-red-500' : 'text-gray-800'}`}>
                            {val}{extra}
                          </td>
                        );
                      })}
                      {isAdmin && (
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-2">
                            <button onClick={() => setEditingRecord(reg)} className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-md transition-colors" title="تعديل"><Edit size={16}/></button>
                            <button onClick={() => setDeletingRecordId(reg.id)} className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-md transition-colors" title="حذف"><Trash2 size={16}/></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y-4 divide-gray-50 bg-gray-50">
              {filteredData.map((reg, idx) => (
                <div key={reg.id} className="p-4 bg-white relative">
                   {isAdmin && (
                     <div className="absolute top-4 left-4 flex gap-2">
                       <button onClick={() => setEditingRecord(reg)} className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Edit size={16}/></button>
                       <button onClick={() => setDeletingRecordId(reg.id)} className="p-2 bg-red-50 text-red-600 rounded-lg"><Trash2 size={16}/></button>
                     </div>
                   )}
                   <div className="text-gray-300 font-black text-xl mb-2 opacity-50">#{idx + 1}</div>
                   
                   <div className="space-y-2 mt-2">
                      {event.fields.map(f => {
                        let val = reg.responses[f.id] || '-';
                        let extra = f.hasFollowUp && val === f.followUpTrigger && reg.responses[f.id+'_followup'] ? ` (${reg.responses[f.id+'_followup']})` : '';
                        return (
                          <div key={f.id} className="flex flex-col border-b border-gray-50 pb-1">
                            <span className="text-[11px] text-gray-500 font-bold uppercase">{f.label}</span>
                            <span className={`font-bold ${val === 'نعم' ? 'text-teal-700' : val === 'لا' ? 'text-red-500' : 'text-gray-800'}`}>{val}{extra}</span>
                          </div>
                        );
                      })}
                   </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {isAdmin && editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative">
            <div className="sticky top-0 bg-white border-b border-gray-100 p-4 flex justify-between items-center z-10">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Edit3 className="text-blue-500"/> تعديل بيانات السجل</h2>
              <button onClick={() => setEditingRecord(null)} className="p-2 bg-gray-100 text-gray-600 rounded-full hover:bg-red-100 hover:text-red-600 transition-colors"><X size={20}/></button>
            </div>
            <div className="p-6">
              <DynamicForm event={event} user={user} showToast={showToast} initialData={editingRecord} onSaveComplete={() => setEditingRecord(null)} />
            </div>
          </div>
        </div>
      )}

      {isAdmin && deletingRecordId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 size={32} /></div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">تأكيد الحذف</h2>
            <p className="text-gray-500 mb-6 font-medium">هل أنت متأكد أنك تريد حذف هذا السجل نهائياً؟ لا يمكن التراجع.</p>
            <div className="flex gap-3">
              <button onClick={confirmDelete} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl transition-colors">نعم، احذف السجل</button>
              <button onClick={() => setDeletingRecordId(null)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-3 rounded-xl transition-colors">إلغاء</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ==========================================
// التنسيقات العامة للحركات (Animations)
// ==========================================
const style = document.createElement('style');
style.innerHTML = `
  @keyframes fadeInUp { from { opacity: 0; transform: translate(-50%, 10px); } to { opacity: 1; transform: translate(-50%, 0); } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  .animate-fade-in-up { animation: fadeInUp 0.3s ease-out forwards; }
  .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
`;
document.head.appendChild(style);