import { BarChart3, Bell, BellRing, CalendarCheck, CalendarDays, CheckCheck, ChevronDown, ClipboardList, Home, Leaf, LogOut, MapPinned, Menu, Moon, Search, Settings, Sun, Truck, UserRound, Users, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useNotificationMutations, useNotifications, useRealtimeNotifications } from '../../hooks/useNotifications';
import { cn } from '../../lib/cn';
import { Dialog } from '../ui/Dialog';
import { PwcsMark } from './PwcsMark';

interface NavItem { label:string; to:string; icon:ComponentType<{className?:string}>; }
const adminNav:NavItem[]=[{label:'Dashboard',to:'/admin',icon:Home},{label:'Zone management',to:'/admin/zones',icon:MapPinned},{label:'Truck management',to:'/admin/trucks',icon:Truck},{label:'Schedule management',to:'/admin/schedules',icon:CalendarDays},{label:'Collection monitoring',to:'/admin/collections',icon:ClipboardList},{label:'Resident management',to:'/admin/residents',icon:Users},{label:'Analytics & reports',to:'/admin/analytics',icon:BarChart3},{label:'Notifications',to:'/admin/notifications',icon:Bell},{label:'Settings',to:'/admin/settings',icon:Settings}];
const residentNav:NavItem[]=[{label:'Dashboard',to:'/resident',icon:Home},{label:'My zone',to:'/resident/zone',icon:MapPinned},{label:'Collection schedules',to:'/resident/schedules',icon:CalendarDays},{label:'Upcoming pickups',to:'/resident/pickups',icon:Truck},{label:'Collection history',to:'/resident/history',icon:ClipboardList},{label:'Notifications',to:'/resident/notifications',icon:Bell},{label:'Settings',to:'/resident/settings',icon:Settings}];
type Theme='light'|'dark';
function getInitialTheme():Theme{try{const stored=localStorage.getItem('pwcs-theme');if(stored==='light'||stored==='dark')return stored;return 'light'}catch{return 'light'}}

function categoryIcon(category:string){if(category==='COLLECTIONS')return CalendarCheck;if(category==='FLEET')return Truck;if(category==='RESIDENTS')return UserRound;if(category==='SYSTEM')return BellRing;return Bell;}
function relativeTime(value:string):string{const timestamp=new Date(value).getTime();if(Number.isNaN(timestamp))return '';const seconds=Math.max(0,Math.floor((Date.now()-timestamp)/1000));if(seconds<60)return 'Just now';const minutes=Math.floor(seconds/60);if(minutes<60)return `${minutes}m ago`;const hours=Math.floor(minutes/60);if(hours<24)return `${hours}h ago`;const days=Math.floor(hours/24);if(days<7)return `${days}d ago`;return new Date(timestamp).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}

 export function DashboardLayout(){
  const {user,logout}=useAuth();
  const queryClient=useQueryClient();
  const navigate=useNavigate();

 const location=useLocation();
 const [menuOpen,setMenuOpen]=useState(false);
 const [collapsed,setCollapsed]=useState(()=>{try{return localStorage.getItem('pwcs.sidebar.collapsed')==='1'}catch{return false}});
 const [searchOpen,setSearchOpen]=useState(false);
 const [search,setSearch]=useState('');
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const [userMenuOpen,setUserMenuOpen]=useState(false);
  const {data:notificationData}=useNotifications({limit:8});
  useRealtimeNotifications(true);
  const {markAllRead}=useNotificationMutations();
  const liveNotifications=notificationData?.items??[];
  const metaUnread=(notificationData?.meta as {unread?:number}|undefined)?.unread;
  const unreadCount=typeof metaUnread==='number'?metaUnread:liveNotifications.filter(item=>!item.read).length;
  const [theme,setTheme]=useState<Theme>(getInitialTheme);
 const [mainScrolled,setMainScrolled]=useState(false);
 const notificationsRef=useRef<HTMLDivElement>(null);
 const userMenuRef=useRef<HTMLDivElement>(null);
  const admin=user?.role==='ADMIN';
  const adminHome=location.pathname==='/admin';
  const hasTopPanel=location.pathname==='/admin'||location.pathname.startsWith('/admin/')||location.pathname==='/resident'||location.pathname.startsWith('/resident/');
  const transparentHeader=hasTopPanel&&!mainScrolled;
  const items=admin?adminNav:residentNav;
  const currentItem=items.find(item=>item.to===location.pathname)??items.find(item=>item.to&&location.pathname.startsWith(item.to))??items[0];
 const searchResults=useMemo(()=>{const query=search.trim().toLowerCase();return query?items.filter(item=>item.label.toLowerCase().includes(query)):items},[items,search]);
 const initials=user?.fullName?.split(' ').map(n=>n[0]).slice(0,2).join('').toUpperCase()||'U';

 useEffect(()=>{setMainScrolled(false)},[location.pathname]);
 useEffect(()=>{try{localStorage.setItem('pwcs.sidebar.collapsed',collapsed?'1':'0')}catch{}},[collapsed]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;try{localStorage.setItem('pwcs-theme',theme)}catch{}},[theme]);
 useEffect(()=>{const syncTheme=(event:Event)=>{const next=(event as CustomEvent<Theme>).detail;if(next==='light'||next==='dark')setTheme(next)};window.addEventListener('pwcs-theme-change',syncTheme);return()=>window.removeEventListener('pwcs-theme-change',syncTheme)},[]);
 useEffect(()=>{const onKeyDown=(event:KeyboardEvent)=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setSearchOpen(true);setNotificationsOpen(false);setUserMenuOpen(false)}if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='b'){event.preventDefault();setCollapsed(value=>!value)}if(event.key==='Escape'){setNotificationsOpen(false);setUserMenuOpen(false)}};document.addEventListener('keydown',onKeyDown);return()=>document.removeEventListener('keydown',onKeyDown)},[]);
 useEffect(()=>{const onPointerDown=(event:PointerEvent)=>{const target=event.target as Node;if(!notificationsRef.current?.contains(target))setNotificationsOpen(false);if(!userMenuRef.current?.contains(target))setUserMenuOpen(false)};document.addEventListener('pointerdown',onPointerDown);return()=>document.removeEventListener('pointerdown',onPointerDown)},[]);

  const signOut=async()=>{try{await logout.mutateAsync()}catch{queryClient.setQueryData(['auth','me'],null)}navigate('/login',{replace:true})};

 const goTo=(to?:string)=>{if(!to)return;setSearchOpen(false);setSearch('');setMenuOpen(false);navigate(to)};
 const openSearch=()=>{setSearchOpen(true);setNotificationsOpen(false);setUserMenuOpen(false)};

 return <div className="dashboard-shell h-screen overflow-hidden bg-[#f5f8f5]">
  <aside className={cn('dashboard-sidebar fixed inset-y-0 left-0 z-40 flex w-[240px] flex-col overflow-hidden transition-[width,transform] duration-300 ease-out lg:translate-x-0',collapsed&&'sidebar-collapsed lg:w-[76px]',menuOpen?'translate-x-0':'-translate-x-full')}>
   <img src="/footer-bg.png" alt="" aria-hidden="true" className="sidebar-bottom-image"/>
   <div className="sidebar-bottom-shade"/>
   <div className="sidebar-brand">
    <PwcsMark size={28} className="sidebar-brand-logo"/>
    <span className="sidebar-brand-copy">
     <b>PWCS</b>
     <small>Cleaner City, Healthier Community</small>
    </span>
    <button type="button" onClick={()=>setMenuOpen(false)} aria-label="Close navigation" className="sidebar-mobile-close lg:hidden"><X size={17}/></button>
   </div>
   <nav aria-label="Dashboard navigation" className="sidebar-nav">
     {items.map(({label,to,icon:Icon})=>(
        <NavLink key={label} to={to} end={to==='/admin'||to==='/resident'} title={label} onClick={()=>setMenuOpen(false)} className={({isActive})=>cn('sidebar-link',isActive?'sidebar-link-active':'sidebar-link-idle')}>
        <Icon className="sidebar-link-icon"/>
        <span className="sidebar-link-label">{label}</span>
        {label==='Notifications'&&unreadCount>0&&<span className="ml-auto grid h-4 min-w-4 place-items-center rounded-full bg-emerald-500 px-1 text-[9px] font-extrabold text-white">{unreadCount>99?'99+':unreadCount}</span>}
       </NavLink>

     ))}
   </nav>
   <div className="sidebar-bottom">
    <div className="sidebar-bottom-content">
     <div className="sidebar-note-title"><Leaf size={14}/><span>Cleaner communities</span></div>
     <p className="sidebar-bottom-copy">Every well-planned collection contributes to a healthier environment.</p>
     <button onClick={()=>void signOut()} disabled={logout.isPending} title="Sign out" className="sidebar-signout"><LogOut size={15}/><span className="sidebar-signout-label">{logout.isPending?'Signing out...':'Sign out'}</span></button>
    </div>
   </div>
  </aside>
  {menuOpen&&<button type="button" aria-label="Close navigation overlay" className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-[2px] lg:hidden" onClick={()=>setMenuOpen(false)}/>}
  <div className={cn('relative flex h-screen min-w-0 flex-col transition-[padding] duration-300 ease-out',collapsed?'lg:pl-[76px]':'lg:pl-[240px]')}>
   <header className={cn('dashboard-header absolute left-0 right-0 top-0 z-20 flex h-[76px] items-center gap-3 border-b px-3 sm:px-6 lg:px-8',collapsed?'lg:left-[76px]':'lg:left-[240px]',transparentHeader?'dashboard-header-transparent border-transparent bg-transparent':'border-slate-200/80 bg-white/80 backdrop-blur-xl')}>
    <div className="flex min-w-0 items-center gap-2.5">
     <button type="button" onClick={()=>setMenuOpen(v=>!v)} aria-expanded={menuOpen} aria-label={menuOpen?'Close navigation':'Open navigation'} className="navbar-icon-button inline-flex lg:hidden">{menuOpen?<X size={18}/>:<Menu size={18}/>}</button>
     <button type="button" onClick={()=>setCollapsed(v=>!v)} aria-expanded={!collapsed} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} title={collapsed?'Expand sidebar (Ctrl+B)':'Collapse sidebar (Ctrl+B)'} className="navbar-icon-button hidden lg:inline-flex"><Menu size={18}/></button>
     <span className="hidden h-7 w-px bg-slate-200 sm:block"/>
     <div className="min-w-0">
      <p className="dashboard-header-kicker hidden text-[9px] font-extrabold uppercase tracking-[.18em] text-emerald-700 sm:block">PWCS {admin?'Admin':'Resident'}</p>
      <h1 className="truncate text-sm font-extrabold tracking-tight text-slate-900">{currentItem?.label??'Dashboard'}</h1>
     </div>
    </div>
    <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:gap-3">
     <button type="button" onClick={openSearch} title="Search workspace (Ctrl+K)" className="hidden h-9 w-full max-w-[250px] items-center gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 text-left text-[11px] text-slate-500 transition hover:border-emerald-200 hover:bg-white hover:text-slate-700 lg:mr-auto lg:flex">
      <Search size={14} className="shrink-0 text-slate-400"/>
      <span className="min-w-0 flex-1 truncate">Search workspace</span>
      <kbd className="shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[8px] font-bold text-slate-400">Ctrl K</kbd>
     </button>
     <button type="button" onClick={openSearch} aria-label="Search" className="navbar-icon-button inline-flex lg:hidden"><Search size={17}/></button>
     <div ref={notificationsRef} className="relative">
       <button type="button" onClick={()=>{setNotificationsOpen(v=>!v);setUserMenuOpen(false)}} aria-label={`Notifications${unreadCount?`, ${unreadCount} unread`:''}`} aria-haspopup="true" aria-expanded={notificationsOpen} className="navbar-icon-button relative inline-flex">
        <Bell size={17}/>
        {unreadCount>0&&<span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold leading-none text-white ring-2 ring-white dark:ring-slate-900">{unreadCount>99?'99+':unreadCount}</span>}
       </button>

      {notificationsOpen&&<div role="dialog" aria-label="Notifications" className="navbar-popover fixed right-3 top-[84px] z-50 w-[min(19rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,.55)] sm:absolute sm:right-0 sm:top-[calc(100%+10px)] sm:w-[min(19rem,calc(100vw-5rem))]">
       <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div><p className="text-[11px] font-extrabold text-slate-900">Notifications</p><p className="mt-0.5 text-[9px] text-slate-400">{unreadCount?`${unreadCount} unread updates`:'All caught up'}</p></div>
         <button type="button" onClick={()=>markAllRead.mutate()} className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 transition hover:text-emerald-800"><CheckCheck size={12}/>Mark read</button>
       </div>
        <div className="max-h-72 overflow-y-auto p-1.5">
         {liveNotifications.map(({id,title,message,category,createdAt})=>{const Icon=categoryIcon(category);return <div key={id} className="flex gap-2.5 rounded-lg px-2 py-2 transition hover:bg-slate-50"><Icon size={15} className="mt-0.5 shrink-0 text-emerald-700"/><div className="min-w-0 flex-1"><p className="text-[10.5px] font-bold text-slate-800">{title}</p><p className="mt-0.5 truncate text-[9.5px] text-slate-500">{message}</p><p className="mt-1 text-[8.5px] font-semibold text-slate-400">{relativeTime(createdAt)}</p></div></div>})}
        </div>
       <Link to={admin?'/admin/notifications':'/resident/notifications'} onClick={()=>setNotificationsOpen(false)} className="block w-full border-t border-slate-100 px-4 py-2.5 text-center text-[9px] font-bold text-emerald-700 transition hover:bg-emerald-50">View all notifications</Link>
      </div>}
     </div>
     <button type="button" onClick={()=>setTheme(value=>value==='dark'?'light':'dark')} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} aria-pressed={theme==='dark'} title={theme==='dark'?'Light theme':'Dark theme'} className="navbar-icon-button inline-flex">{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button>
     {!adminHome&&<span className="hidden h-9 items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 px-3 text-[10px] font-bold text-slate-500 xl:inline-flex"><CalendarDays size={13} className="text-emerald-600"/>{new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span>}
     <div ref={userMenuRef} className="relative">
      <button type="button" onClick={()=>{setUserMenuOpen(v=>!v);setNotificationsOpen(false)}} aria-label={userMenuOpen?'Close account menu':'Open account menu'} aria-haspopup="menu" aria-expanded={userMenuOpen} className="navbar-user-button">
       <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#6CF527] text-xs font-extrabold text-[#063b24] ring-2 ring-white">{initials}</span>
       <span className="hidden min-w-0 text-left sm:block"><b className="block max-w-36 truncate text-xs font-extrabold text-slate-900">{user?.fullName}</b><small className="text-[10px] font-semibold text-green-800">{admin?'Administrator':'Resident'}</small></span>
       <ChevronDown size={14} className={cn('hidden shrink-0 text-slate-400 transition sm:block',userMenuOpen&&'rotate-180')}/>
      </button>
      {userMenuOpen&&<div role="menu" className="navbar-popover absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,.55)]">
       <div className="border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-3">
         <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#6CF527] text-xs font-extrabold text-[#063b24]">{initials}</span>
         <div className="min-w-0"><p className="truncate text-[11px] font-extrabold text-slate-900">{user?.fullName}</p><p className="mt-0.5 truncate text-[9px] text-slate-400">{user?.email}</p></div>
        </div>
       </div>
       <div className="p-1.5">
        <Link to={admin?'/admin/settings':'/resident/settings'} onClick={()=>setUserMenuOpen(false)} className="navbar-menu-item"><Settings size={14}/>Settings</Link>
        <button type="button" onClick={()=>setTheme(value=>value==='dark'?'light':'dark')} className="navbar-menu-item">{theme==='dark'?<Sun size={14}/>:<Moon size={14}/>} {theme==='dark'?'Light mode':'Dark mode'}</button>
        <button type="button" onClick={()=>void signOut()} className="navbar-menu-item navbar-menu-item-danger"><LogOut size={14}/>Sign out</button>
       </div>
      </div>}
     </div>
    </div>
   </header>
   <main onScroll={(event)=>setMainScrolled(event.currentTarget.scrollTop>12)} className="dashboard-main min-h-0 flex-1 overflow-y-auto overscroll-contain pt-[76px]"><div className="mx-auto min-h-full max-w-[1600px] px-5 py-7 sm:px-7 lg:px-9 lg:py-9"><Outlet/></div></main>
  </div>
  <Dialog open={searchOpen} onClose={()=>{setSearchOpen(false);setSearch('')}} title="Quick navigation" description="Jump to any page in your workspace.">
   <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 transition focus-within:border-emerald-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10">
    <Search size={16} className="shrink-0 text-slate-400"/>
    <input autoFocus value={search} onChange={event=>setSearch(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')goTo(searchResults[0]?.to)}} aria-label="Search pages" placeholder="Search pages..." className="w-full bg-transparent text-[13px] text-slate-800 outline-none placeholder:text-slate-400"/>
    <kbd className="shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[8px] font-bold text-slate-400">Esc</kbd>
   </div>
   <div className="mt-3 max-h-72 space-y-0.5 overflow-y-auto">
    {searchResults.map(({label,to,icon:Icon})=><button key={label} type="button" onClick={()=>goTo(to)} disabled={!to} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-45"><Icon className="h-4 w-4 shrink-0 text-emerald-700"/><span className="min-w-0 flex-1 truncate">{label}</span><span className="text-[8px] font-extrabold uppercase tracking-wider text-slate-400">Open</span></button>)}
    {!searchResults.length&&<p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-[12px] text-slate-500">No pages match "{search}".</p>}
   </div>
  </Dialog>
 </div>;
}
