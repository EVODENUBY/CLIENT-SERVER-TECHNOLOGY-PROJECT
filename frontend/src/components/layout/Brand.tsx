import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';
export function Brand({to='/',compact=false}:{to?:string;compact?:boolean}){
 return <Link to={to} className="inline-flex items-center gap-2.5 no-underline"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-800 text-white shadow-sm"><Leaf size={21}/></span>{!compact&&<span className="leading-tight"><span className="block text-[15px] font-extrabold tracking-tight text-emerald-950">PWCS</span><span className="block text-[10px] font-medium text-slate-500">Waste Collection Scheduler</span></span>}</Link>;
}
