import React, { useState } from 'react';
import { Briefcase, Lock, Key, LayoutGrid, CheckCircle2, UserPlus, Info } from 'lucide-react';
import { alertService } from '../utils';

interface AuthProps {
  onLoginSuccess: (userName: string, companyName: string) => void;
}

export default function Auth({ onLoginSuccess }: AuthProps) {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  
  // Login form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('p1');

  // Register form states
  const [regUserName, setRegUserName] = useState('');
  const [regCompanyName, setRegCompanyName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const usersPresets = [
    { id: 'p1', name: 'محمد کریمی (حسابدار ارشد)', email: 'fzakradi@gmail.com', company: 'شرکت فناوری اطلاعات کسری نوین', role: 'مدیر ارشد مالی' },
    { id: 'p2', name: 'خانم علوی (حسابرس مستقل)', email: 'alavi@audit.com', company: 'فروشگاه الکترونیک جهان بخش', role: 'مأمور مالياتی' },
  ];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = usersPresets.find(u => u.id === selectedPresetId);
    if (preset) {
      onLoginSuccess(preset.name, preset.company);
      alertService.success('ورود موفقیت‌آمیز', `به سامانه حسابداری حسابفا خوش آمدید، همکار گرامی «${preset.name}».`);
    } else {
      if (!email.trim() || !password.trim()) {
        alertService.error('خطای ورود', 'وارد کردن شناسه و رمز عبور دفتر مالی الزامی است.');
        return;
      }
      onLoginSuccess(email.split('@')[0], 'دفتر تجاری شخصی جدید');
      alertService.success('ورود موفق', 'دفتر تجاری شخصی جدید با موفقیت بارگذاری شد.');
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUserName.trim() || !regCompanyName.trim() || !regEmail.trim() || !regPassword.trim()) {
      alertService.error('خطای ثبت نام', 'لطفاً تمامی فیلدهای الزامی برای قفل امنیتی را پر کنید.');
      return;
    }

    onLoginSuccess(regUserName, regCompanyName);
    alertService.success('دفتر مالی راه‌اندازی شد!', `دفتر مالی جدید به نام شرکت «${regCompanyName}» با ترازنامه افتتاحیه صفر با موفقیت تاسیس شد.`);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      
      {/* Visual background glow elements */}
      <div className="absolute top-1/4 left-1/4 h-96 w-96 bg-sky-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 h-96 w-96 bg-indigo-500/10 rounded-full blur-3xl"></div>

      {/* Main card box Container */}
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-15 animate-in fade-in zoom-in-95 duration-300">
        
        {/* Company Header Branding */}
        <div className="flex flex-col items-center text-center space-y-3 pb-6 border-b border-slate-800/60">
          <div className="h-14 w-14 bg-gradient-to-tr from-sky-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-sky-500/20">
            <Briefcase className="h-8 w-8 text-slate-950" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">سامانه حسابرسی حسابفا</h1>
            <p className="text-[11px] text-slate-400 font-medium mt-1">نسخه دسکتاپ چندکاربره مجهز به انبارداری و تراز مالی دوطرفه</p>
          </div>
        </div>

        {/* Auth Body Forms selection */}
        {!isRegisterMode ? (
          /* LOGIN FORM DESK */
          <form onSubmit={handleLogin} className="space-y-5 pt-6 text-right">
            
            {/* Select account profile preset */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400 block">انتخاب کاربر و دفتر مالی جهت ورود:</label>
              <div className="space-y-2">
                {usersPresets.map((preset) => (
                  <label 
                    key={preset.id}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                      selectedPresetId === preset.id 
                        ? 'bg-slate-800/80 border-sky-500/50 text-white shadow-lg shadow-sky-500/5' 
                        : 'bg-slate-900 border-slate-800 text-slate-350 hover:bg-slate-800/40 hover:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="preset"
                        checked={selectedPresetId === preset.id}
                        onChange={() => setSelectedPresetId(preset.id)}
                        className="accent-sky-400 h-4 w-4"
                      />
                      <div className="space-y-0.5 text-right">
                        <span className="text-xs font-bold block">{preset.name}</span>
                        <span className="text-[10px] text-slate-400 block font-light">{preset.role} • {preset.company}</span>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Custom inputs optional fallback */}
            {selectedPresetId === '' && (
              <div className="space-y-3.5 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 block">پست الکترونیکی دفتری:</label>
                  <input
                    type="email"
                    placeholder="example@yourfirm.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400 font-mono"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 block">رمز عبور امنیتی:</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400 font-mono"
                  />
                </div>
              </div>
            )}

            {/* Selector toggle for custom inputs */}
            <div className="flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={() => setSelectedPresetId(selectedPresetId ? '' : 'p1')}
                className="text-sky-400 hover:text-sky-300 font-semibold transition"
              >
                {selectedPresetId ? '🚪 ورود با حساب کاربری شخصی دیگر' : '🔙 بازگشت به لیست پیش‌فرض کاربران'}
              </button>
            </div>

            {/* Submit button login */}
            <button
              type="submit"
              id="auth-login-submit-btn"
              className="w-full py-3 mt-1 bg-gradient-to-l from-sky-400 to-indigo-500 hover:opacity-90 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-sky-500/10 cursor-pointer text-center flex items-center justify-center gap-1.5"
            >
              <Key className="h-4 w-4" />
              تایید هویت و بارگذاری پرونده مالی
            </button>

            {/* Toggle registration */}
            <div className="text-center pt-4">
              <span className="text-[11px] text-slate-500">مخاطب جدید هستید؟ </span>
              <button
                type="button"
                onClick={() => setIsRegisterMode(true)}
                className="text-[11px] text-sky-450 hover:text-sky-400 font-black underline"
              >
                تاسیس شعبه و دفتر جدید (ثبت نام)
              </button>
            </div>

          </form>
        ) : (
          /* REGISTRATION FORM DESK */
          <form onSubmit={handleRegister} className="space-y-4 pt-6 text-right">
            
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 block">نام کامل حسابدار ارشد دفتر: <span className="text-red-500">*</span></label>
              <input
                type="text"
                required
                placeholder="مثال: علیرضا شاکری"
                value={regUserName}
                onChange={(e) => setRegUserName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 block">نام کامل شرکت یا فروشگاه تجاری: <span className="text-red-500">*</span></label>
              <input
                type="text"
                required
                placeholder="مثال: پخش پوشاک زاگرس"
                value={regCompanyName}
                onChange={(e) => setRegCompanyName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 block">ایمیل ثبت نام:</label>
              <input
                type="email"
                required
                placeholder="example@gmail.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 block">رمز عبور امنیتی پنل دסקتاپ:</label>
              <input
                type="password"
                required
                placeholder="حداقل ۶ کاراکتر"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-sky-400 font-mono"
              />
            </div>

            {/* Submit button register */}
            <button
              type="submit"
              className="w-full py-3 mt-1 bg-gradient-to-l from-sky-400 to-indigo-500 hover:opacity-90 text-slate-950 font-black rounded-xl text-xs transition shadow-lg "
            >
              🔧 تاسیس و افتتاح دفتر کل جدید
            </button>

            {/* Return to login */}
            <div className="text-center pt-3">
              <button
                type="button"
                onClick={() => setIsRegisterMode(false)}
                className="text-[11px] text-slate-400 hover:text-white underline transition"
              >
                بازگشت به ورود امن کارت
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
