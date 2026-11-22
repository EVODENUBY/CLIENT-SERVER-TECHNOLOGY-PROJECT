import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, LogIn, Mail, ShieldCheck, Sparkles, UserPlus, UserRound } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { errorMessage } from '../../lib/api';
import { loginSchema, registerSchema, type LoginValues, type RegisterValues } from '../../schemas';

type Tab = 'login' | 'signup';

interface GoogleCredentialResponse {
  credential: string;
}

type GoogleWindow = Window & {
  google?: {
    accounts: {
      id: {
        initialize: (options: {
          client_id: string;
          callback: (response: GoogleCredentialResponse) => void;
          auto_select: boolean;
        }) => void;
        renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
      };
    };
  };
};

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

function GoogleIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="h-[18px] w-[18px] shrink-0">
    <path fill="#4285F4" d="M21.35 12.2c0-.74-.07-1.45-.19-2.13H12v4.03h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.29z"/>
    <path fill="#34A853" d="M12 21.5c2.63 0 4.83-.87 6.44-2.36l-3.14-2.45c-.87.58-1.98.92-3.3.92-2.54 0-4.69-1.72-5.46-4.03H3.29v2.53A9.74 9.74 0 0 0 12 21.5z"/>
    <path fill="#FBBC05" d="M6.54 13.58a5.85 5.85 0 0 1 0-3.16V7.89H3.29a9.74 9.74 0 0 0 0 8.22l3.25-2.53z"/>
    <path fill="#EA4335" d="M12 6.39c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.83 3.46 14.63 2.5 12 2.5a9.74 9.74 0 0 0-8.71 5.39l3.25 2.53C7.31 8.11 9.46 6.39 12 6.39z"/>
  </svg>;
}

export function LoginPage() {
  const { login, register: registerAccount, googleLogin } = useAuth();
  const { mutateAsync: signInWithGoogle } = googleLogin;
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState<Tab>(location.pathname === '/register' ? 'signup' : 'login');
  const [showPassword, setShowPassword] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const locationState = location.state as { from?: string; notice?: string } | null;
  const [authNotice, setAuthNotice] = useState(locationState?.notice ?? '');
  const authImage = '/login.png';
  const redirectTo = locationState?.from;
  const loginForm = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  const signupForm = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' } });
  const submitLogin = async (values: LoginValues) => { try { const result = await login.mutateAsync(values); navigate(redirectTo ?? (result.data.user.role === 'ADMIN' ? '/admin' : '/resident'), { replace: true }); } catch { /* mutation exposes its error below */ } };
  const submitSignup = async (values: RegisterValues) => {
    try {
      await registerAccount.mutateAsync(values);
      setTab('login');
      setAuthNotice('Your account has been created. Please sign in.');
    } catch { /* mutation exposes its error below */ }
  };
  const handleGoogleCredential = useCallback(async (response: GoogleCredentialResponse) => {
    try {
      const result = await signInWithGoogle(response.credential);
      navigate(redirectTo ?? (result.data.user.role === 'ADMIN' ? '/admin' : '/resident'), { replace: true });
    } catch (error) {
      setAuthNotice(errorMessage(error));
    }
  }, [navigate, redirectTo, signInWithGoogle]);

  useEffect(() => {
    if (!googleClientId || !googleButtonRef.current) return;

    let cancelled = false;
    const renderButton = () => {
      const google = (window as GoogleWindow).google;
      if (!google || !googleButtonRef.current || cancelled) return false;

      googleButtonRef.current.innerHTML = '';
      google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => void handleGoogleCredential(response),
        auto_select: false
      });
      google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width: 230,
        text: 'signin_with',
        logo_alignment: 'left'
      });
      return true;
    };

    if (renderButton()) return;

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => { renderButton(); };
    document.head.appendChild(script);

    return () => { cancelled = true; };
  }, [handleGoogleCredential]);

  const error = tab === 'login' ? login.error : registerAccount.error;

  return <div className="auth-screen relative min-h-screen overflow-hidden">
    <img src={authImage} alt="" aria-hidden="true" className="auth-page-bg" fetchPriority="high"/>
    <div className="auth-page-overlay" aria-hidden="true"/>
    <div className="relative z-10 mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1.02fr_.98fr]">
    <section className="relative hidden overflow-hidden px-12 py-10 text-white lg:flex lg:flex-col xl:px-20"><Link to="/" className="relative z-10 inline-flex w-fit items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15"><img src="/favicon.png" alt="" className="h-7 w-7 object-contain"/></span><span><b className="block text-lg font-extrabold">PWCS</b><small className="text-xs text-emerald-100/85">Public Waste Collection Scheduler</small></span></Link><div className="relative z-10 mt-auto max-w-xl pb-3"><span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-2 text-[11px] font-bold tracking-[.16em]"><Sparkles size={14}/> A BETTER WAY TO STAY INFORMED</span><h1 className="mt-6 text-5xl font-extrabold leading-[1.08] tracking-tight xl:text-6xl">Together for a<br/><span className="text-emerald-200">cleaner tomorrow.</span></h1><p className="mt-5 max-w-md text-base leading-8 text-emerald-50">Your neighbourhood collection information, organised in one simple place.</p><div className="mt-9 flex flex-wrap gap-5 text-xs font-semibold text-white"><span className="flex items-center gap-2"><CheckCircle2 size={16}/> Easy zone lookup</span><span className="flex items-center gap-2"><ShieldCheck size={16}/> Resident access</span></div></div><div className="absolute -right-36 -top-36 h-[500px] w-[500px] rounded-full border border-white/10"/></section>
    <section className="auth-form-pane flex items-center justify-center px-5 py-8 sm:px-10 lg:py-12"><div className="auth-card w-full max-w-[430px] rounded-[24px] border border-white/70 bg-white/70 p-5 shadow-[0_30px_80px_-32px_rgba(5,46,32,.55)] backdrop-blur-2xl sm:p-7"><Link to="/" className="mb-5 inline-flex items-center gap-2 text-[13px] font-semibold text-slate-500 hover:text-emerald-800 lg:hidden"><ArrowLeft size={16}/> Back to homepage</Link><div className="auth-card-head mb-5 text-center"><img src="/favicon.png" alt="" className="auth-card-icon mx-auto mb-2 h-10 w-10 object-contain"/><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-700">Public Waste Collection System</p><h2 className="mt-2 text-[1.6rem] font-extrabold tracking-tight text-slate-900">{tab === 'login' ? 'Welcome Back!' : 'Create your account'}</h2><p className="mt-1.5 text-[13px] leading-5 text-slate-500">{tab === 'login' ? 'Sign in to your account to continue.' : 'Join your community and stay informed about collection days.'}</p></div>
      <div className="auth-tabs grid grid-cols-2 rounded-xl border border-white/60 bg-white/45 p-1.5 backdrop-blur"><button type="button" onClick={()=>{setTab('login');setAuthNotice('');}} className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-[13px] font-bold transition ${tab==='login'?'bg-white/90 text-emerald-800 shadow-sm':'text-slate-600 hover:text-slate-900'}`}><LogIn size={15}/> Sign in</button><button type="button" onClick={()=>{setTab('signup');setAuthNotice('');}} className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-[13px] font-bold transition ${tab==='signup'?'bg-white/90 text-emerald-800 shadow-sm':'text-slate-600 hover:text-slate-900'}`}><UserPlus size={15}/> Create account</button></div>
      {error && <div role="alert" className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage(error)}</div>}
      {tab==='login' ? <form noValidate onSubmit={loginForm.handleSubmit((v)=>void submitLogin(v))} className="auth-form mt-4"><label className="block"><span className="mb-1.5 block text-[13px] font-bold text-slate-700">Email address</span><span className="relative block"><Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input {...loginForm.register('email')} type="email" autoComplete="email" placeholder="evode.m@gmail.com" className="auth-input"/></span>{loginForm.formState.errors.email&&<small className="mt-1 block text-red-600">{loginForm.formState.errors.email.message}</small>}</label><label className="block"><span className="mb-1.5 block text-[13px] font-bold text-slate-700">Password</span><span className="relative block"><LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input {...loginForm.register('password')} type={showPassword?'text':'password'} autoComplete="current-password" placeholder="Enter your password" className="auth-input pr-12"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span>{loginForm.formState.errors.password&&<small className="mt-1 block text-red-600">{loginForm.formState.errors.password.message}</small>}</label><button disabled={login.isPending} className="auth-submit">{login.isPending?'Signing in...':'Sign in to your account'} <span className="auth-submit-icon"><ArrowRight size={15}/></span></button></form> : <form noValidate onSubmit={signupForm.handleSubmit((v)=>void submitSignup(v))} className="auth-form auth-form-signup mt-4">
  <div className="auth-form-grid">
    <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-slate-700">Full name</span><span className="relative block"><UserRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input {...signupForm.register('fullName')} autoComplete="name" placeholder="Your full name" className="auth-input"/></span>{signupForm.formState.errors.fullName&&<small className="mt-1 block text-red-600">{signupForm.formState.errors.fullName.message}</small>}</label>
    <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-slate-700">Email address</span><span className="relative block"><Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input {...signupForm.register('email')} type="email" autoComplete="email" placeholder="evode.m@gmail.com" className="auth-input"/></span>{signupForm.formState.errors.email&&<small className="mt-1 block text-red-600">{signupForm.formState.errors.email.message}</small>}</label>
    <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-slate-700">Password</span><span className="relative block"><LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input {...signupForm.register('password')} type="password" autoComplete="new-password" placeholder="At least 8 characters" className="auth-input"/></span>{signupForm.formState.errors.password&&<small className="mt-1 block text-red-600">{signupForm.formState.errors.password.message}</small>}</label>
    <label className="block"><span className="mb-1.5 block text-[13px] font-bold text-slate-700">Confirm password</span><span className="relative block"><LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input {...signupForm.register('confirmPassword')} type="password" autoComplete="new-password" placeholder="Repeat your password" className="auth-input"/></span>{signupForm.formState.errors.confirmPassword&&<small className="mt-1 block text-red-600">{signupForm.formState.errors.confirmPassword.message}</small>}</label>
  </div>
  <button disabled={registerAccount.isPending} className="auth-submit">{registerAccount.isPending?'Creating account...':'Create resident account'} <span className="auth-submit-icon"><ArrowRight size={15}/></span></button>
</form>}
      <div className="auth-oauth">
        <div className="auth-divider"><span>or continue with</span></div>
        {googleClientId ? <div ref={googleButtonRef} className="auth-google-host" aria-label="Sign in with Google"/> : <button type="button" onClick={()=>setAuthNotice('Google sign-in is not configured yet. Please continue with your email above.')} className="auth-google"><GoogleIcon/> Continue with Google</button>}
        {authNotice && <p className="auth-oauth-note" role="status">{authNotice}</p>}
      </div>
      <p className="auth-legal mt-4 text-center text-[11px] leading-5 text-slate-500">By continuing, you agree to use PWCS responsibly and provide accurate account information.</p><Link to="/" className="auth-return mt-4 hidden items-center justify-center gap-2 text-[13px] font-semibold text-slate-500 hover:text-emerald-800 lg:flex"><ArrowLeft size={15}/> Return to homepage</Link>
    </div></section></div></div>;
}
