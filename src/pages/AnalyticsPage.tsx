import { useState, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, Legend, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';
import { useAuthStore } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import { Card, CardHeader, CardTitle, CardSubtitle } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Zap, TrendingUp, CheckCircle2, AlertCircle, Users, Activity, Download, FileText, FileSpreadsheet, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { exportPDF, exportExcel, type ExportPayload } from '../lib/analyticsExport';

const TT = { backgroundColor:'var(--tooltip-bg,#1e1f26)', border:'1px solid rgba(76,215,246,0.15)', borderRadius:'10px', fontSize:'11px', color:'#e2e2eb' };
const GL = 'var(--app-border,#1e1f26)';
const TX = { fontSize:10, fill:'var(--app-text-muted,#869397)' };
const ML = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function weekStart(weeksAgo: number): Date {
  const now = new Date();
  const mon = new Date(now);
  mon.setDate(now.getDate() - ((now.getDay()+6)%7) - weeksAgo*7);
  mon.setHours(0,0,0,0);
  return mon;
}
function inWeek(iso: string, weeksAgo: number): boolean {
  const d = new Date(iso);
  const s = weekStart(weeksAgo);
  const e = new Date(s); e.setDate(s.getDate()+6); e.setHours(23,59,59,999);
  return d >= s && d <= e;
}

function ExportDropdown({ onPDF, onExcel }: { onPDF:()=>void; onExcel:()=>void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={()=>setOpen(o=>!o)} className="flex items-center gap-2 rounded-xl border border-[rgba(76,215,246,0.3)] bg-[rgba(76,215,246,0.08)] px-4 py-2 text-[13px] font-bold text-[var(--brand)] hover:bg-[rgba(76,215,246,0.15)]">
        <Download size={14}/>Export Report<ChevronDown size={12} className={open?'rotate-180':''}/>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={()=>setOpen(false)}/>
            <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.15}}
              className="absolute right-0 top-[calc(100%+6px)] z-50 w-52 rounded-2xl border border-[var(--app-border-strong)] py-1.5 shadow-[0_24px_64px_rgba(0,0,0,0.6)]" style={{background:'var(--app-surface-elevated)'}}>
              <button onClick={()=>{onPDF();setOpen(false);}} className="flex w-full items-center gap-3 px-4 py-2.5 text-[13px] font-semibold text-[var(--app-text)] hover:bg-[var(--app-hover)]">
                <FileText size={14} className="text-[#f87171]"/>Export as PDF<span className="ml-auto text-[10px] text-[var(--app-text-muted)]">Charts</span>
              </button>
              <button onClick={()=>{onExcel();setOpen(false);}} className="flex w-full items-center gap-3 px-4 py-2.5 text-[13px] font-semibold text-[var(--app-text)] hover:bg-[var(--app-hover)]">
                <FileSpreadsheet size={14} className="text-[#34d399]"/>Export as Excel<span className="ml-auto text-[10px] text-[var(--app-text-muted)]">.xlsx</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── User Analytics ── */
function UserAnalytics() {
  const { user } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();
  useEffect(()=>{ fetchTasks(); },[fetchTasks]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const todayStr = now.toISOString().slice(0,10);
  const uid = user?.id ?? '';
  const my = tasks.filter(t=>t.assignedTo===uid && !t.isArchived);
  const done = my.filter(t=>t.status==='done');
  const overdue = my.filter(t=>t.dueDate && t.dueDate.slice(0,10)<todayStr && t.status!=='done');
  const cr = my.length ? Math.round(done.length/my.length*100) : 0;
  const or = my.length ? Math.round(overdue.length/my.length*100) : 0;

  // Tasks completed Mon-Sun this week · tasks.validated_at
  const mon = weekStart(0);
  const weekData = Array.from({length:7},(_,i)=>{
    const d = new Date(mon); d.setDate(mon.getDate()+i);
    const ds = d.toISOString().slice(0,10);
    return { name:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i], tasks: done.filter(t=>(t.validatedAt??t.createdAt??'').slice(0,10)===ds).length };
  });

  const minUserYear = user ? new Date(user.createdAt).getFullYear() : currentYear;
  const minTaskYear = done.length ? Math.min(...done.map(t=>new Date(t.validatedAt ?? t.createdAt ?? now).getFullYear())) : currentYear;
  const startYear = Math.min(minUserYear, minTaskYear, currentYear);
  const years = Array.from({length: currentYear - startYear + 1}, (_, i) => currentYear - i);

  // Generate 12 months for the selected year
  const yearMonths = Array.from({ length: 12 }, (_, i) => {
    return { year: selectedYear, month: i, label: ML[i] };
  });

  // Cumulative XP over the selected year
  const totalEarnedInOrAfter = done.reduce((s, t) => {
    const refYear = new Date(t.validatedAt ?? t.createdAt ?? now).getFullYear();
    return refYear >= selectedYear ? s + (t.xpReward ?? 0) : s;
  }, 0);
  
  let runningXp = (user?.xp ?? 0) - totalEarnedInOrAfter;
  
  const xpData = yearMonths.map(({ year, month, label }) => {
    const earned = done
      .filter(t => {
        const r = new Date(t.validatedAt ?? t.createdAt ?? now);
        return r.getFullYear() === year && r.getMonth() === month;
      })
      .reduce((s, t) => s + (t.xpReward ?? 0), 0);
    runningXp += earned;
    return { name: label, xp: runningXp };
  });

  const payload: ExportPayload = {
    reportTitle:'Personal Analytics', role:'user', generatedAt: now.toLocaleString(),
    kpis:[{label:'Completion Rate',value:`${cr}%`},{label:'Overdue Ratio',value:`${or}%`}],
    sections:[
      {title:'Tasks This Week',subtitle:'Daily',color:'#4cd7f6',headers:['Day','Tasks'],rows:weekData.map(d=>[d.name,d.tasks])},
      {title:'XP Progression',subtitle:'Cumulative XP (Full Year)',color:'#c4b5fd',headers:['Month','XP'],rows:xpData.map(d=>[d.name,d.xp])},
    ],
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-[var(--app-surface)] rounded-xl border border-[var(--app-border)] flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[rgba(76,215,246,0.1)] flex items-center justify-center shrink-0"><Zap className="text-[#4cd7f6]" size={20}/></div>
          <div><h3 className="font-semibold text-[13px] text-[var(--app-text)]">Personal Insight</h3><p className="text-[12px] text-[var(--app-text-muted)]">{done.length} completed · {overdue.length} overdue · {(user?.xp??0).toLocaleString()} XP</p></div>
        </div>
        <div className="flex items-center gap-3">
          <select 
            value={selectedYear} 
            onChange={(e)=>setSelectedYear(Number(e.target.value))}
            className="bg-[var(--app-surface-elevated)] border border-[var(--app-border-strong)] rounded-xl px-3 py-2 text-[13px] font-semibold text-[var(--app-text)] focus:outline-none focus:border-[var(--brand)] cursor-pointer"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <ExportDropdown onPDF={()=>exportPDF(payload)} onExcel={()=>exportExcel(payload)}/>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard label="Completion Rate" value={`${cr}%`} icon={CheckCircle2} variant="cyan"/>
        <StatCard label="Overdue Ratio" value={`${or}%`} icon={AlertCircle} variant="amber"/>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card>
          <CardHeader><CardTitle>Tasks Completed</CardTitle><CardSubtitle>Per day this week · tasks.validated_at</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekData} margin={{top:10,right:10,bottom:0,left:-20}}>
              <CartesianGrid strokeDasharray="3 3" stroke={GL} vertical={false}/>
              <XAxis dataKey="name" tick={TX} axisLine={false} tickLine={false}/>
              <YAxis width={60} tick={TX} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={TT} cursor={{fill:'rgba(76,215,246,0.05)'}}/>
              <Bar dataKey="tasks" fill="#4cd7f6" radius={[5,5,0,0]} barSize={28}/>
            </BarChart>
          </ResponsiveContainer></div>
        </Card>
        <Card>
          <CardHeader><CardTitle>XP Progression</CardTitle><CardSubtitle>Cumulative XP · full year</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <LineChart data={xpData} margin={{top:10,right:10,bottom:0,left:-20}}>
              <CartesianGrid strokeDasharray="3 3" stroke={GL} vertical={false}/>
              <XAxis dataKey="name" tick={TX} axisLine={false} tickLine={false}/>
              <YAxis width={60} tick={TX} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={TT}/>
              <Line type="monotone" dataKey="xp" stroke="#c4b5fd" strokeWidth={3} dot={{fill:'#c4b5fd',r:4}}/>
            </LineChart>
          </ResponsiveContainer></div>
        </Card>
      </div>
    </div>
  );
}

/* ── Manager Analytics ── */
function ManagerAnalytics() {
  const { user, allUsers, fetchAllUsers } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();
  useEffect(()=>{ fetchTasks(); fetchAllUsers(); },[fetchTasks,fetchAllUsers]);

  const now = new Date();
  const todayStr = now.toISOString().slice(0,10);
  const members = allUsers.filter(u=>u.managerId===user?.id);
  const teamIds = new Set([...members.map(u=>u.id), ...(user?.id?[user.id]:[])]);
  const tt = tasks.filter(t=>teamIds.has(t.assignedTo) && !t.isArchived);
  const done = tt.filter(t=>t.status==='done');
  const cr = tt.length ? Math.round(done.length/tt.length*100) : 0;

  // Team productivity: done tasks per week last 4 · tasks.validated_at
  const prodData = [3,2,1,0].map(ago=>({
    name:`W${4-ago}`,
    completed: done.filter(t=>inWeek(t.validatedAt??t.createdAt??'',ago)).length,
  }));
  const avgVel = Math.round(prodData.reduce((s,d)=>s+d.completed,0)/4);

  // Tasks per member · tasks table
  const activeMembers = members.filter(u => u.accountStatus !== 'terminated');
  const perMember = activeMembers
    .map(u=>({ name:u.name.split(' ')[0], tasks:tt.filter(t=>t.assignedTo===u.id).length }))
    .sort((a,b)=>b.tasks-a.tasks).slice(0,6);

  // Overdue per member · tasks.due_date < today, status != done
  const overdueData = activeMembers
    .map(u=>({ name:u.name.split(' ')[0], overdue:tt.filter(t=>t.assignedTo===u.id&&t.dueDate&&t.dueDate.slice(0,10)<todayStr&&t.status!=='done').length }));

  const payload: ExportPayload = {
    reportTitle:'Team Analytics', role:'manager', generatedAt: now.toLocaleString(),
    kpis:[{label:'Team Completion',value:`${cr}%`},{label:'Avg Velocity',value:avgVel}],
    sections:[
      {title:'Team Productivity',subtitle:'Weekly',color:'#fbbf24',headers:['Week','Completed'],rows:prodData.map(d=>[d.name,d.completed])},
      {title:'Tasks Per Member',color:'#c4b5fd',headers:['Member','Tasks'],rows:perMember.map(d=>[d.name,d.tasks])},
      {title:'Overdue by Member',color:'#f87171',headers:['Member','Overdue'],rows:overdueData.map(d=>[d.name,d.overdue])},
    ],
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-[var(--app-surface)] rounded-xl border border-[var(--app-border)] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[rgba(251,191,36,0.1)] flex items-center justify-center shrink-0"><TrendingUp className="text-[#fbbf24]" size={20}/></div>
          <div><h3 className="font-semibold text-[13px] text-[var(--app-text)]">Team Insight</h3><p className="text-[12px] text-[var(--app-text-muted)]">{members.length} members · {done.length} done · {tt.filter(t=>t.dueDate&&t.dueDate.slice(0,10)<todayStr&&t.status!=='done').length} overdue</p></div>
        </div>
        <ExportDropdown onPDF={()=>exportPDF(payload)} onExcel={()=>exportExcel(payload)}/>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard label="Team Completion Rate" value={`${cr}%`} icon={CheckCircle2} variant="cyan"/>
        <StatCard label="Avg Weekly Velocity" value={avgVel} icon={Activity} variant="violet"/>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card>
          <CardHeader><CardTitle>Team Productivity</CardTitle><CardSubtitle>Done tasks per week · tasks.validated_at</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={prodData} margin={{top:10,right:10,bottom:0,left:-20}}>
              <CartesianGrid strokeDasharray="3 3" stroke={GL} vertical={false}/>
              <XAxis dataKey="name" tick={TX} axisLine={false} tickLine={false}/>
              <YAxis width={60} tick={TX} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={TT} cursor={{fill:'rgba(251,191,36,0.05)'}}/>
              <Bar dataKey="completed" fill="#fbbf24" radius={[5,5,0,0]} barSize={28}/>
            </BarChart>
          </ResponsiveContainer></div>
        </Card>
        <Card>
          <CardHeader><CardTitle>Tasks Per Member</CardTitle><CardSubtitle>Workload distribution · tasks table</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={perMember} layout="vertical" margin={{top:10,right:10,bottom:0,left:10}}>
              <CartesianGrid strokeDasharray="3 3" stroke={GL} horizontal={false}/>
              <XAxis type="number" tick={TX} axisLine={false} tickLine={false} allowDecimals={false}/>
              <YAxis dataKey="name" type="category" tick={TX} axisLine={false} tickLine={false} width={80}/>
              <Tooltip contentStyle={TT} cursor={{fill:'rgba(196,181,253,0.05)'}}/>
              <Bar dataKey="tasks" fill="#c4b5fd" radius={[0,5,5,0]} barSize={18}/>
            </BarChart>
          </ResponsiveContainer></div>
        </Card>
        <Card>
          <CardHeader><CardTitle>Overdue Tasks</CardTitle><CardSubtitle>By member · due_date &lt; today, status ≠ done</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={overdueData} margin={{top:10,right:10,bottom:0,left:-20}}>
              <CartesianGrid strokeDasharray="3 3" stroke={GL} vertical={false}/>
              <XAxis dataKey="name" tick={TX} axisLine={false} tickLine={false}/>
              <YAxis width={60} tick={TX} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={TT} cursor={{fill:'rgba(248,113,113,0.05)'}}/>
              <Bar dataKey="overdue" fill="#f87171" radius={[5,5,0,0]} barSize={28}/>
            </BarChart>
          </ResponsiveContainer></div>
        </Card>
      </div>
    </div>
  );
}

/* ── Admin Analytics — admin-role users excluded from all calculations ── */
function AdminAnalytics() {
  const { allUsers, fetchAllUsers } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();
  useEffect(()=>{ fetchAllUsers(); fetchTasks(); },[fetchAllUsers,fetchTasks]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);

  // Exclude admin-role users from every calculation
  const nonAdmins = allUsers.filter(u=>u.role!=='admin');
  const nonAdminIds = new Set(nonAdmins.map(u=>u.id));
  const at = tasks.filter(t=>!t.isArchived && nonAdminIds.has(t.assignedTo));
  const done = at.filter(t=>t.status==='done');
  const cr = at.length ? Math.round(done.length/at.length*100) : 0;
  const activeCount = nonAdmins.filter(u=>u.accountStatus==='active').length;

  const minUserYear = nonAdmins.length ? Math.min(...nonAdmins.map(u=>new Date(u.createdAt).getFullYear())) : currentYear;
  const minTaskYear = at.length ? Math.min(...at.map(t=>new Date(t.createdAt).getFullYear())) : currentYear;
  const startYear = Math.min(minUserYear, minTaskYear, currentYear);
  const years = Array.from({length: currentYear - startYear + 1}, (_, i) => currentYear - i);

  // Generate 12 months for the selected year
  const yearMonths = Array.from({length: 12}, (_, i) => {
    return { year: selectedYear, month: i, label: ML[i] };
  });

  // User growth cumulative · users.created_at, non-admin only
  // Starts with all users created *before* the selected year so the graph is truly cumulative
  let ug = nonAdmins.filter(u => new Date(u.createdAt).getFullYear() < selectedYear).length;
  const userGrowth = yearMonths.map(({year,month,label})=>{
    ug += nonAdmins.filter(u=>{const d=new Date(u.createdAt);return d.getFullYear()===year&&d.getMonth()===month;}).length;
    return {name:label, users:ug};
  });

  // Tasks activity · tasks.created_at (created) & tasks.validated_at (completed), non-admin users only
  const taskActivity = yearMonths.map(({year,month,label})=>({
    name:label,
    created: at.filter(t=>{const d=new Date(t.createdAt);return d.getFullYear()===year&&d.getMonth()===month;}).length,
    completed: done.filter(t=>{const d=new Date(t.validatedAt??t.createdAt);return d.getFullYear()===year&&d.getMonth()===month;}).length,
  }));

  // Role distribution: users + managers only (no admin slice)
  const roleDist = [
    {name:'Users',    value:allUsers.filter(u=>u.role==='user').length,    color:'#4cd7f6'},
    {name:'Managers', value:allUsers.filter(u=>u.role==='manager').length, color:'#fbbf24'},
  ].filter(r=>r.value>0);

  const payload: ExportPayload = {
    reportTitle:'Global Analytics', role:'admin', generatedAt: now.toLocaleString(),
    kpis:[{label:'Global Completion',value:`${cr}%`},{label:'Active Users',value:activeCount}],
    sections:[
      {title:'User Growth',subtitle:'Non-admin cumulative',color:'#c4b5fd',headers:['Month','Users'],rows:userGrowth.map(d=>[d.name,d.users])},
      {title:'Tasks Activity',subtitle:'Created vs Completed',color:'#4cd7f6',headers:['Month','Created','Completed'],rows:taskActivity.map(d=>[d.name,d.created,d.completed])},
      {title:'Role Distribution',color:'#fbbf24',headers:['Role','Count'],rows:roleDist.map(d=>[d.name,d.value])},
    ],
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-[var(--app-surface)] rounded-xl border border-[var(--app-border)] flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[rgba(196,181,253,0.1)] flex items-center justify-center shrink-0"><Users className="text-[#c4b5fd]" size={20}/></div>
          <div><h3 className="font-semibold text-[13px] text-[var(--app-text)]">Platform Insight</h3><p className="text-[12px] text-[var(--app-text-muted)]">{nonAdmins.length} users &amp; managers · {at.length} tasks · {cr}% completion</p></div>
        </div>
        <div className="flex items-center gap-3">
          <select 
            value={selectedYear} 
            onChange={(e)=>setSelectedYear(Number(e.target.value))}
            className="bg-[var(--app-surface-elevated)] border border-[var(--app-border-strong)] rounded-xl px-3 py-2 text-[13px] font-semibold text-[var(--app-text)] focus:outline-none focus:border-[var(--brand)] cursor-pointer"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <ExportDropdown onPDF={()=>exportPDF(payload)} onExcel={()=>exportExcel(payload)}/>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatCard label="Global Completion Rate" value={`${cr}%`} icon={CheckCircle2} variant="cyan"/>
        <StatCard label="Active Platform Users" value={activeCount} icon={Users} variant="violet"/>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card>
          <CardHeader><CardTitle>User Growth</CardTitle><CardSubtitle>Non-admin registrations · users.created_at</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <LineChart data={userGrowth} margin={{top:10,right:10,bottom:0,left:-20}}>
              <CartesianGrid strokeDasharray="3 3" stroke={GL} vertical={false}/>
              <XAxis dataKey="name" tick={TX} axisLine={false} tickLine={false}/>
              <YAxis width={60} tick={TX} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={TT}/>
              <Line type="monotone" dataKey="users" stroke="#c4b5fd" strokeWidth={3} dot={{fill:'#c4b5fd',r:4}}/>
            </LineChart>
          </ResponsiveContainer></div>
        </Card>
        <Card>
          <CardHeader><CardTitle>Tasks Activity</CardTitle><CardSubtitle>Created vs Completed · non-admin users only</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={taskActivity} margin={{top:10,right:10,bottom:0,left:-20}}>
              <CartesianGrid strokeDasharray="3 3" stroke={GL} vertical={false}/>
              <XAxis dataKey="name" tick={TX} axisLine={false} tickLine={false}/>
              <YAxis width={60} tick={TX} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={TT} cursor={{fill:'rgba(76,215,246,0.03)'}}/>
              <Legend iconType="circle" wrapperStyle={{fontSize:'11px'}}/>
              <Bar dataKey="created" fill="#fbbf24" radius={[5,5,0,0]} barSize={14}/>
              <Bar dataKey="completed" fill="#4cd7f6" radius={[5,5,0,0]} barSize={14}/>
            </BarChart>
          </ResponsiveContainer></div>
        </Card>
        <Card>
          <CardHeader><CardTitle>Role Distribution</CardTitle><CardSubtitle>Users &amp; managers only · users.role</CardSubtitle></CardHeader>
          <div className="h-64"><ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={roleDist} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={4} dataKey="value"
                label={({name,percent})=>`${name} ${((percent||0)*100).toFixed(0)}%`} labelLine={false}>
                {roleDist.map((e,i)=><Cell key={i} fill={e.color}/>)}
              </Pie>
              <Tooltip contentStyle={TT}/>
              <Legend iconType="circle" wrapperStyle={{fontSize:'11px'}}/>
            </PieChart>
          </ResponsiveContainer></div>
        </Card>
      </div>
    </div>
  );
}

/* ── Main page ── */
export default function AnalyticsPage() {
  const { user } = useAuthStore();
  const role = (user?.role ?? 'user') as 'admin'|'manager'|'user';
  const titles = { admin:'Global Analytics', manager:'Team Analytics', user:'Personal Analytics' };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <p className="section-label mb-1">Analytics</p>
        <h1 className="text-xl font-extrabold text-[var(--app-text)] tracking-tight">{titles[role]}</h1>
        <p className="text-[12px] text-[var(--app-text-muted)] mt-0.5">
          {role==='admin' ? 'Platform-wide metrics · admin accounts excluded from calculations.' :
           role==='manager' ? "Your team's performance, velocity, and task health." :
           'Your personal productivity and XP growth trends.'}
        </p>
      </div>
      {role==='admin'   && <AdminAnalytics   />}
      {role==='manager' && <ManagerAnalytics />}
      {role==='user'    && <UserAnalytics    />}
    </div>
  );
}
