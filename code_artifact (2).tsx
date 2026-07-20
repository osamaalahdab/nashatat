<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>نظام الأنشطة المتقدم - مسجد أبو هريرة</title>
  <!-- Tailwind CSS -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- React & ReactDOM -->
  <script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <!-- Babel (لترجمة JSX في المتصفح) -->
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <!-- Lucide Icons -->
  <script src="https://unpkg.com/lucide@latest"></script>
  <style>
    @keyframes fadeInUp { from { opacity: 0; transform: translate(-50%, 10px); } to { opacity: 1; transform: translate(-50%, 0); } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-fade-in-up { animation: fadeInUp 0.3s ease-out forwards; }
    .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
  </style>
</head>
<body class="bg-gray-50 text-gray-800 font-sans pb-20">
  <div id="root"></div>

  <!-- كود التطبيق المترجم -->
  <script type="text/babel" data-type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
    import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
    import { getFirestore, collection, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

    const { useState, useEffect, useMemo } = React;

    // ==========================================
    // 1. إعدادات Firebase (هام: ضع إعدادات مشروعك هنا لتخزين البيانات دائماً)
    // ==========================================
    const firebaseConfig = {
      apiKey: "AIzaSyD-EXAMPLE-KEY",
      authDomain: "your-project.firebaseapp.com",
      projectId: "your-project",
      storageBucket: "your-project.appspot.com",
      messagingSenderId: "123456789",
      appId: "1:123456789:web:abcdef123456"
    };

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const appId = 'mosque-activity-system';

    const PREDEFINED_SHUBAHS = ['الفرقان', 'الأخيار', 'الأبرار', 'سفراء الذكر', 'رحاب القرآن', 'أبو بكر', 'الأشبال'];
    const DEFAULT_FIELDS = [
      { id: 'f_name', label: 'اسم الطالب الرباعي', type: 'text', required: true },
      { id: 'f_shubah', label: 'الشعبة التابع لها', type: 'select', options: ['الأخيار', 'الأشبال'], required: true },
      { id: 'f_approval', label: 'هل تم تسليم ورقة الموافقة؟', type: 'radio', options: ['نعم', 'لا'], required: true },
      { id: 'f_payment', label: 'هل تم الدفع؟', type: 'radio', options: ['نعم', 'لا'], required: true, hasFollowUp: true, followUpTrigger: 'نعم', followUpDefaultValue: 'كاملاً' }
    ];

    // مكون الأيقونات البسيط المتوافق مع المتصفح مباشرة
    const Icon = ({ name, size = 20, className = "" }) => {
      useEffect(() => { lucide.createIcons(); }, [name]);
      return <i data-lucide={name} width={size} height={size} className={`inline-block ${className}`}></i>;
    };

    function App() {
      const [user, setUser] = useState(null);
      const [toastMessage, setToastMessage] = useState('');
      const [events, setEvents] = useState([]);
      const [registrations, setRegistrations] = useState([]);
      const [currentView, setCurrentView] = useState('home'); 
      const [selectedEvent, setSelectedEvent] = useState(null);
      const [isAdmin, setIsAdmin] = useState(false);

      useEffect(() => {
        signInAnonymously(auth).catch(e => console.log("ملاحظة: لتفعيل الحفظ، تأكد من إعدادات Firebase", e));
        const unsubscribe = onAuthStateChanged(auth, setUser);
        return () => unsubscribe();
      }, []);

      useEffect(() => {
        if (!user) return;
        try {
          const eventsRef = collection(db, 'artifacts', appId, 'public', 'data', 'trip_events');
          const unsubEvents = onSnapshot(eventsRef, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            data.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            setEvents(data);
          });

          const regRef = collection(db, 'artifacts', appId, 'public', 'data', 'trip_registrations');
          const unsubRegs = onSnapshot(regRef, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setRegistrations(data);
          });
          return () => { unsubEvents(); unsubRegs(); };
        } catch(e) { console.error("Firebase Auth/DB Error:", e); }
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
        <div className="min-h-screen">
          <header className="bg-white shadow-sm border-b-4 border-teal-600 pb-4 pt-6 px-4 relative overflow-hidden">
            <div className="max-w-5xl mx-auto flex flex-col items-center justify-center relative z-10">
              {currentView !== 'home' && (
                <div className="w-full flex justify-start mb-2">
                  <button onClick={goBack} className="flex items-center gap-2 text-teal-700 bg-teal-50 hover:bg-teal-100 py-2 px-4 rounded-xl font-bold text-sm">
                    <Icon name="arrow-right" size={18} /> رجوع
                  </button>
                </div>
              )}
              <div className="w-24 h-24 mb-3 bg-teal-50 rounded-2xl flex flex-col items-center justify-center border-2 border-teal-100 shadow-sm text-teal-700">
                 <Icon name="shield-check" size={36} className="mb-1 text-teal-600" />
                 <span className="text-xs font-bold text-center">مسجد<br/>أبو هريرة</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-teal-800 text-center tracking-tight">نظام الأنشطة المتقدم</h1>
            </div>
          </header>

          <main className="max-w-5xl mx-auto p-4 md:p-6">
            {currentView === 'home' && (
              <div className="flex flex-col md:flex-row gap-6 mt-8">
                <button onClick={() => setCurrentView('visitor_events')} className="flex-1 bg-white border border-gray-200 rounded-3xl p-8 flex flex-col items-center justify-center gap-4 hover:shadow-xl hover:border-teal-400 transition-all group">
                  <div className="p-5 bg-teal-50 text-teal-600 rounded-2xl group-hover:bg-teal-600 group-hover:text-white transition-colors"><Icon name="users" size={48} /></div>
                  <h2 className="text-2xl font-extrabold">بوابة التسجيل</h2>
                  <p className="text-gray-500 text-center font-medium">تسجيل الطلاب في الأنشطة وعرض الجداول المتاحة.</p>
                </button>
                <button onClick={() => setCurrentView('admin_login')} className="flex-1 bg-white border border-gray-200 rounded-3xl p-8 flex flex-col items-center justify-center gap-4 hover:shadow-xl hover:border-gray-400 transition-all group">
                  <div className="p-5 bg-gray-50 text-gray-600 rounded-2xl group-hover:bg-gray-800 group-hover:text-white transition-colors"><Icon name="settings" size={48} /></div>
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

          {toastMessage && (
            <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-fade-in-up">
              <div className={`flex items-center gap-3 px-6 py-3 rounded-2xl shadow-xl text-white font-bold text-sm ${toastMessage.type === 'error' ? 'bg-red-500' : 'bg-teal-600'}`}>
                <Icon name={toastMessage.type === 'error' ? 'alert-circle' : 'check-circle'} size={20} />
                {toastMessage.text}
              </div>
            </div>
          )}
        </div>
      );
    }

    function AdminLogin({ onSuccess, showToast }) {
      const [pin, setPin] = useState('');
      const handleSubmit = (e) => {
        e.preventDefault();
        if (pin === 'نشاط123') { showToast('تم تسجيل الدخول بنجاح'); onSuccess(); } 
        else { showToast('كلمة المرور غير صحيحة', 'error'); setPin(''); }
      };
      return (
        <div className="max-w-md mx-auto bg-white rounded-3xl shadow-sm border border-gray-200 p-8 mt-10 text-center">
          <div className="flex justify-center mb-6 text-gray-400"><Icon name="shield-check" size={64} /></div>
          <h2 className="text-xl font-bold mb-6">الرجاء إدخال كلمة مرور الإدارة</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="كلمة المرور..." className="w-full text-center text-xl p-4 border-2 border-gray-200 rounded-xl focus:border-teal-500 outline-none font-bold tracking-widest" autoFocus />
            <button type="submit" className="w-full py-4 bg-gray-800 hover:bg-gray-900 text-white font-bold rounded-xl transition-all shadow-md">دخول للوحة التحكم</button>
          </form>
        </div>
      );
    }

    function AdminDashboard({ events, onSelectEvent, showToast }) {
      const [isCreating, setIsCreating] = useState(false);
      return (
        <div className="space-y-8">
          <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Icon name="list-plus" className="text-teal-600" /> إدارة الفعاليات</h2>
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

    function DynamicEventBuilder({ onSuccess, showToast }) {
      const [title, setTitle] = useState('');
      const [date, setDate] = useState('');
      const [fields, setFields] = useState(JSON.parse(JSON.stringify(DEFAULT_FIELDS))); 
      const [isSubmitting, setIsSubmitting] = useState(false);

      const addField = (type) => {
        const newField = { id: 'f_' + Date.now(), label: type === 'select' ? 'اختر الشعبة أو الفئة' : 'بند جديد', type, required: true, options: type === 'select' ? [] : (type === 'radio' ? ['نعم', 'لا'] : undefined) };
        setFields([...fields, newField]);
      };
      const updateField = (id, key, value) => setFields(fields.map(f => f.id === id ? { ...f, [key]: value } : f));
      const removeField = (id) => setFields(fields.filter(f => f.id !== id));
      const toggleSelectOption = (fieldId, optionValue) => {
        setFields(fields.map(f => {
          if (f.id === fieldId) {
            const currentOptions = f.options || [];
            return currentOptions.includes(optionValue) ? { ...f, options: currentOptions.filter(o => o !== optionValue) } : { ...f, options: [...currentOptions, optionValue] };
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
        } catch (e) { showToast('خطأ أثناء الحفظ. تأكد من إعدادات Firebase', 'error'); } 
        finally { setIsSubmitting(false); }
      };

      return (
        <div className="bg-white p-6 rounded-3xl shadow-sm border-2 border-teal-100 space-y-6">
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
            <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Icon name="edit-3" size={18}/> بنود نموذج التسجيل (الفورم)</h4>
            <div className="space-y-4 mb-4">
              {fields.map((field, index) => (
                <div key={field.id} className="bg-white p-4 rounded-xl border border-gray-200 relative group">
                  <button onClick={() => removeField(field.id)} className="absolute top-4 left-4 text-gray-400 hover:text-red-500"><Icon name="trash-2" size={18}/></button>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="bg-teal-100 text-teal-800 text-xs font-bold px-2 py-1 rounded">رقم {index + 1}</span>
                    <span className="text-xs font-bold text-gray-500 uppercase">{field.type === 'text' ? 'نص' : field.type === 'select' ? 'قائمة شعب/فئات' : 'خيارات'}</span>
                  </div>
                  <input type="text" value={field.label} onChange={(e) => updateField(field.id, 'label', e.target.value)} placeholder="السؤال أو اسم البند..." className="w-full p-2 border-b-2 border-gray-200 focus:border-teal-500 outline-none font-bold text-gray-800 mb-3" />
                  {field.type === 'select' && (
                    <div className="bg-gray-50 p-3 rounded-lg mt-2">
                      <label className="block text-sm font-bold text-gray-700 mb-2">اختر الشعب:</label>
                      <div className="flex flex-wrap gap-2">
                        {PREDEFINED_SHUBAHS.map(shubah => (
                          <label key={shubah} className={`flex items-center gap-2 p-2 rounded-lg border-2 cursor-pointer text-sm font-bold ${field.options?.includes(shubah) ? 'bg-teal-50 border-teal-500 text-teal-800' : 'bg-white border-gray-200 text-gray-500'}`}>
                            <input type="checkbox" checked={field.options?.includes(shubah) || false} onChange={() => toggleSelectOption(field.id, shubah)} className="hidden" />
                            {field.options?.includes(shubah) && <Icon name="check-square" size={14} className="text-teal-600" />} {shubah}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  {field.type === 'radio' && (
                    <div className="bg-gray-50 p-3 rounded-lg mt-2 text-sm">
                      <label className="block text-xs font-bold text-gray-600 mb-1">الخيارات (افصل بينها بفاصلة أو شرطة)</label>
                      <input type="text" value={field.options.join(' - ')} onChange={(e) => updateField(field.id, 'options', e.target.value.split(/[,-]/).map(s => s.trim()).filter(s => s))} className="w-full p-2 border border-gray-300 rounded focus:border-teal-500 outline-none bg-white" />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button onClick={() => addField('text')} className="flex items-center gap-1 bg-white border border-gray-300 hover:border-teal-500 text-gray-700 px-3 py-2 rounded-lg text-sm font-bold"><Icon name="type" size={16}/> إضافة نص</button>
              <button onClick={() => addField('select')} className="flex items-center gap-1 bg-white border border-gray-300 hover:border-teal-500 text-gray-700 px-3 py-2 rounded-lg text-sm font-bold"><Icon name="list" size={16}/> إضافة قائمة (شعب)</button>
              <button onClick={() => addField('radio')} className="flex items-center gap-1 bg-white border border-gray-300 hover:border-teal-500 text-gray-700 px-3 py-2 rounded-lg text-sm font-bold"><Icon name="check-square" size={16}/> إضافة خيارات (نعم/لا)</button>
            </div>
          </div>
          <button onClick={handleSave} disabled={isSubmitting} className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md transition-all">
            {isSubmitting ? 'جاري الحفظ...' : 'حفظ الفعالية واعتماد النموذج'}
          </button>
        </div>
      );
    }

    function EventCard({ event, onSelect, isAdmin, showToast }) {
      const [showDeleteModal, setShowDeleteModal] = useState(false);
      const toggleStatus = async (e) => {
        e.stopPropagation();
        try { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_events', event.id), { isActive: !event.isActive }); showToast(`تم ${!event.isActive ? 'تفعيل' : 'إيقاف'} الفعالية`); } 
        catch (err) { showToast('حدث خطأ', 'error'); }
      };
      const confirmDeleteEvent = async (e) => {
        e.stopPropagation();
        try { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_events', event.id)); showToast('تم حذف الفعالية بنجاح.'); setShowDeleteModal(false); } 
        catch (err) { showToast('خطأ أثناء حذف الفعالية', 'error'); }
      };
      return (
        <>
          <div onClick={onSelect} className={`relative bg-white rounded-3xl p-6 border-2 transition-all cursor-pointer shadow-sm hover:shadow-md ${event.isActive ? 'border-teal-100 hover:border-teal-400' : 'border-gray-200 opacity-75'}`}>
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-xl font-bold text-gray-800 pr-2 border-r-4 border-teal-500">{event.title}</h3>
              {isAdmin && (
                <div className="flex gap-2">
                  <button onClick={(e) => { e.stopPropagation(); setShowDeleteModal(true); }} className="p-2 rounded-full bg-red-50 text-red-500 hover:bg-red-100"><Icon name="trash-2" size={18} /></button>
                  <button onClick={toggleStatus} className={`p-2 rounded-full ${event.isActive ? 'bg-orange-50 text-orange-600' : 'bg-green-50 text-green-600'}`}><Icon name="power" size={18} /></button>
                </div>
              )}
            </div>
            <p className="flex items-center gap-2 text-sm text-gray-500 font-medium mb-3"><Icon name="calendar" size={16} /> {event.date}</p>
            <div className="flex flex-wrap gap-1">
              {event.fields.filter(f => f.type === 'select').map((f, i) => f.options.slice(0,3).map(opt => <span key={`sh-${i}-${opt}`} className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">{opt}</span>))}
            </div>
            {!event.isActive && isAdmin && <div className="absolute top-0 left-0 bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-br-2xl rounded-tl-3xl">مغلق</div>}
          </div>
          {showDeleteModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50 backdrop-blur-sm" onClick={(e) => e.stopPropagation()}>
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 text-center">
                <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4"><Icon name="trash-2" size={32} /></div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">حذف الفعالية</h2>
                <p className="text-gray-500 mb-6 font-medium">هل أنت متأكد من حذف فعالية "{event.title}"؟</p>
                <div className="flex gap-3">
                  <button onClick={confirmDeleteEvent} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl">نعم، احذف</button>
                  <button onClick={() => setShowDeleteModal(false)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-3 rounded-xl">إلغاء</button>
                </div>
              </div>
            </div>
          )}
        </>
      );
    }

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

    function EventWorkspace({ event, registrations, user, showToast, isAdmin }) {
      const [activeTab, setActiveTab] = useState('form');
      return (
        <div>
          <div className="bg-teal-50 border border-teal-100 rounded-2xl p-4 mb-6 flex justify-between items-center">
            <div><span className="text-teal-600 text-xs font-bold uppercase block">الفعالية الحالية</span><h2 className="text-xl font-black text-teal-900">{event.title}</h2></div>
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

    function DynamicForm({ event, user, showToast, initialData = null, onSaveComplete = null }) {
      const [responses, setResponses] = useState(initialData ? initialData.responses : {});
      const [isSubmitting, setIsSubmitting] = useState(false);

      if (!event.isActive && !initialData) return <div className="p-10 text-center text-red-500 bg-white rounded-3xl font-bold">التسجيل مغلق لهذه الفعالية.</div>;
      const handleChange = (fieldId, value) => setResponses(prev => ({ ...prev, [fieldId]: value }));

      const handleSubmit = async (e) => {
        e.preventDefault();
        let isValid = true;
        event.fields.forEach(f => { if (f.required && !responses[f.id]) isValid = false; });
        if (!isValid) return showToast("الرجاء تعبئة جميع الحقول المطلوبة.", "error");

        setIsSubmitting(true);
        try {
          if (initialData) {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_registrations', initialData.id), { responses, lastUpdated: Date.now() });
            showToast('تم تعديل البيانات بنجاح!');
            if (onSaveComplete) onSaveComplete();
          } else {
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'trip_registrations'), { eventId: event.id, responses, timestamp: Date.now() });
            showToast('تم التسجيل بنجاح!');
            setResponses({});
          }
        } catch (err) { showToast('حدث خطأ أثناء الحفظ', 'error'); } 
        finally { setIsSubmitting(false); }
      };

      return (
        <div className={initialData ? "" : "bg-white rounded-3xl shadow-sm border border-gray-100 p-6 md:p-8"}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {event.fields.map(field => (
              <div key={field.id} className="space-y-2 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <label className="block text-sm font-bold text-gray-700">{field.label} {field.required && '*'}</label>
                {field.type === 'text' && <input type="text" value={responses[field.id] || ''} onChange={e => handleChange(field.id, e.target.value)} className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-teal-500 bg-white" />}
                {field.type === 'select' && (
                  <select value={responses[field.id] || ''} onChange={e => handleChange(field.id, e.target.value)} className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-teal-500 bg-white font-bold">
                    <option value="" disabled>-- اختر --</option>
                    {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
                {field.type === 'radio' && (
                  <div className="flex flex-wrap gap-3">
                    {field.options?.map(opt => (
                      <label key={opt} className={`flex-1 min-w-[100px] flex items-center justify-center gap-2 p-3 bg-white border-2 rounded-xl cursor-pointer ${responses[field.id] === opt ? 'border-teal-500 text-teal-800 shadow-sm font-bold' : 'border-gray-200 text-gray-600'}`}>
                        <input type="radio" name={field.id} value={opt} checked={responses[field.id] === opt} onChange={() => handleChange(field.id, opt)} className="hidden" />
                        <span>{opt}</span>
                      </label>
                    ))}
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
        try { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trip_registrations', deletingRecordId)); showToast('تم حذف السجل بنجاح.'); } 
        catch(e) { showToast('خطأ أثناء الحذف', 'error'); }
        setDeletingRecordId(null);
      };

      return (
        <div className="space-y-6">
          {filterField && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h3 className="font-bold text-gray-800 mb-3 text-sm flex items-center gap-2"><Icon name="filter" size={16}/> تصفية حسب: {filterField.label}</h3>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setFilterValue('الكل')} className={`px-4 py-1.5 rounded-xl text-sm font-bold ${filterValue === 'الكل' ? 'bg-teal-100 text-teal-800 border-2 border-teal-300' : 'bg-gray-50 border-2 border-gray-200'}`}>الكل</button>
                {filterField.options?.map(o => <button key={o} onClick={() => setFilterValue(o)} className={`px-4 py-1.5 rounded-xl text-sm font-bold ${filterValue === o ? 'bg-teal-100 text-teal-800 border-2 border-teal-300' : 'bg-gray-50 border-2 border-gray-200'}`}>{o}</button>)}
              </div>
            </div>
          )}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden p-4">
            <h2 className="font-extrabold text-gray-800 mb-4">العدد: <span className="text-teal-600">{filteredData.length}</span></h2>
            {filteredData.length === 0 ? <div className="p-10 text-center text-gray-400 font-bold">لا توجد بيانات مسجلة.</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-gray-50 border-b-2 border-gray-100 text-gray-500">
                    <tr>
                      <th className="p-3">#</th>
                      {event.fields.map(f => <th key={f.id} className="p-3 font-bold">{f.label}</th>)}
                      {isAdmin && <th className="p-3 font-bold text-center">إجراءات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredData.map((reg, idx) => (
                      <tr key={reg.id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold text-gray-400">{idx + 1}</td>
                        {event.fields.map(f => <td key={f.id} className="p-3 font-bold">{reg.responses[f.id] || '-'}</td>)}
                        {isAdmin && (
                          <td className="p-3 text-center">
                            <div className="flex justify-center gap-2">
                              <button onClick={() => setEditingRecord(reg)} className="p-1.5 bg-blue-50 text-blue-600 rounded-md"><Icon name="edit" size={16}/></button>
                              <button onClick={() => setDeletingRecordId(reg.id)} className="p-1.5 bg-red-50 text-red-600 rounded-md"><Icon name="trash-2" size={16}/></button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {isAdmin && editingRecord && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50">
              <div className="bg-white rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between mb-4 font-bold text-lg"><span>تعديل السجل</span><button onClick={() => setEditingRecord(null)}>✕</button></div>
                <DynamicForm event={event} user={user} showToast={showToast} initialData={editingRecord} onSaveComplete={() => setEditingRecord(null)} />
              </div>
            </div>
          )}
          {isAdmin && deletingRecordId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50">
              <div className="bg-white rounded-3xl p-6 max-w-md w-full text-center space-y-4">
                <h3 className="font-bold text-xl">تأكيد الحذف</h3>
                <p className="text-gray-500">هل أنت متأكد من حذف هذا السجل نهائياً؟</p>
                <div className="flex gap-2">
                  <button onClick={confirmDelete} className="flex-1 bg-red-500 text-white font-bold py-2 rounded-xl">نعم، احذف</button>
                  <button onClick={() => setDeletingRecordId(null)} className="flex-1 bg-gray-100 font-bold py-2 rounded-xl">إلغاء</button>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    ReactDOM.createRoot(document.getElementById('root')).render(<App />);
  </script>
</body>
</html>
