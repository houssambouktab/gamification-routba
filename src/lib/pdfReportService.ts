import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { User } from '../types/user';
import type { Task } from '../types/task';
import { supabase } from './supabase';
import { useAuthStore } from '../store/useAuthStore';

interface ReportData {
  user: User;
  tasks: Task[];
  xpHistory: any[];
  badges: any[];
  analytics: any[];
}

interface ManagerReportData {
  manager: User;
  team: User[];
  allTasks: Task[];
}

export async function fetchUserReportData(userId: string): Promise<ReportData | null> {
  const [{ data: user }, { data: tasks }, { data: xpHistory }, { data: badges }, { data: analytics }] = await Promise.all([
    supabase.from('users').select('*').eq('id', userId).single(),
    supabase.from('tasks').select('*').eq('assigned_to', userId),
    supabase.from('xp_history').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('user_badges').select('*, badges(*)').eq('user_id', userId),
    supabase.from('analytics_events').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  if (!user) return null;

  return {
    user: mapDbUser(user),
    tasks: (tasks || []).map(mapDbTask),
    xpHistory: xpHistory || [],
    badges: badges || [],
    analytics: analytics || [],
  };
}

export async function fetchManagerReportData(managerId: string): Promise<ManagerReportData | null> {
  const [{ data: manager }, { data: team }] = await Promise.all([
    supabase.from('users').select('*').eq('id', managerId).single(),
    supabase.from('users').select('*').eq('manager_id', managerId),
  ]);

  if (!manager) return null;

  const teamIds = (team || []).map((u: any) => u.id);
  
  const { data: allTasks } = await supabase.from('tasks').select('*').in('assigned_to', teamIds.length ? teamIds : ['no-users']);

  return {
    manager: mapDbUser(manager),
    team: (team || []).map(mapDbUser),
    allTasks: (allTasks || []).map(mapDbTask),
  };
}

function mapDbUser(dbUser: any): User {
  return {
    id: dbUser.id || dbUser.email,
    email: dbUser.email || '',
    name: dbUser.full_name || 'User',
    role: dbUser.role || 'user',
    requestedRole: dbUser.requested_role,
    accountStatus: dbUser.account_status === 'approved' ? 'active' : (dbUser.account_status || 'pending'),
    managerId: dbUser.manager_id,
    approvedBy: dbUser.approved_by,
    approvedAt: dbUser.approved_at,
    xp: dbUser.total_xp || 0,
    level: dbUser.level || 1,
    streak: dbUser.streak || 0,
    createdAt: dbUser.created_at || new Date().toISOString(),
    avatarUrl: dbUser.avatar_url,
    avatarColor: '#4cd7f6',
  };
}

function mapDbTask(dbTask: any): Task {
  return {
    id: dbTask.id,
    title: dbTask.title,
    description: dbTask.description,
    type: dbTask.type,
    status: dbTask.status,
    priority: dbTask.priority,
    assignedTo: dbTask.assigned_to,
    createdBy: dbTask.created_by,
    dueDate: dbTask.due_date,
    createdAt: dbTask.created_at,
    xpReward: dbTask.xp_reward,
    comment: dbTask.comment,
    validatedBy: dbTask.validated_by,
    validatedAt: dbTask.validated_at,
    feedback: dbTask.feedback,
    isArchived: dbTask.is_archived,
    archivedAt: dbTask.archived_at,
    archivedBy: dbTask.archived_by,
  };
}

const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getBase64ImageFromUrl = async (imageUrl: string) => {
  try {
    const res = await fetch(imageUrl);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    return null;
  }
};

function renderHeader(doc: jsPDF, title: string, subtitle: string, rightText: string) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(13, 15, 23);
  doc.rect(0, 0, W, 42, 'F');

  doc.setFontSize(22);
  doc.setTextColor(76, 215, 246);
  doc.setFont('helvetica', 'bold');
  doc.text('Routba', 14, 16);

  doc.setFontSize(10);
  doc.setTextColor(180, 190, 210);
  doc.setFont('helvetica', 'normal');
  doc.text(subtitle, 14, 23);

  doc.setFontSize(14);
  doc.setTextColor(238, 240, 246);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 34);

  doc.setFontSize(8);
  doc.setTextColor(123, 130, 153);
  doc.setFont('helvetica', 'normal');
  doc.text(rightText, W - 14, 16, { align: 'right' });
}

function renderKPIs(doc: jsPDF, y: number, kpis: {label: string, value: string}[]) {
  const W = doc.internal.pageSize.getWidth();
  const colW = (W - 28) / Math.min(kpis.length, 4);
  kpis.slice(0, 4).forEach((kpi, i) => {
    const x = 14 + i * colW;
    doc.setFillColor(28, 32, 48);
    doc.roundedRect(x, y, colW - 3, 18, 2, 2, 'F');
    doc.setFontSize(7);
    doc.setTextColor(123, 130, 153);
    doc.setFont('helvetica', 'normal');
    doc.text(kpi.label.toUpperCase(), x + 4, y + 6);
    doc.setFontSize(14);
    doc.setTextColor(76, 215, 246);
    doc.setFont('helvetica', 'bold');
    doc.text(kpi.value, x + 4, y + 15);
  });
  return y + 26;
}

export async function generateUserReport(userId: string) {
  const data = await fetchUserReportData(userId);
  if (!data) throw new Error("User not found");

  const caller = useAuthStore.getState().user;
  const callerName = caller?.name || 'Admin';

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const { user, tasks, xpHistory, badges } = data;

  renderHeader(
    doc, 
    `User Profile: ${user.name}`, 
    'Technical Observatory — Performance Report', 
    `Generated: ${formatDate(new Date().toISOString())} | By: ${callerName}`
  );

  let y = 50;

  // Add Profile Picture & Info
  doc.setFillColor(22, 26, 35);
  doc.roundedRect(14, y, W - 28, 30, 2, 2, 'F');
  
  if (user.avatarUrl) {
    const avatarData = await getBase64ImageFromUrl(user.avatarUrl);
    if (avatarData) {
      doc.addImage(avatarData as string, 'JPEG', 20, y + 5, 20, 20);
    } else {
      doc.setFillColor(40, 46, 62);
      doc.circle(30, y + 15, 10, 'F');
    }
  } else {
    doc.setFillColor(40, 46, 62);
    doc.circle(30, y + 15, 10, 'F');
  }

  doc.setFontSize(14);
  doc.setTextColor(238, 240, 246);
  doc.setFont('helvetica', 'bold');
  doc.text(user.name, 48, y + 12);

  doc.setFontSize(9);
  doc.setTextColor(123, 130, 153);
  doc.setFont('helvetica', 'normal');
  doc.text(`Role: ${user.role.toUpperCase()}  |  Email: ${user.email}  |  Joined: ${formatDate(user.createdAt)}`, 48, y + 18);
  doc.text(`Status: ${user.accountStatus.toUpperCase()}`, 48, y + 24);

  y += 36;

  // Task Statistics
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  y = renderKPIs(doc, y, [
    { label: 'Level', value: user.level.toString() },
    { label: 'Total XP', value: user.xp.toLocaleString() },
    { label: 'Current Streak', value: `${user.streak} Days` },
    { label: 'Completion Rate', value: `${completionRate}%` }
  ]);

  // XP History
  doc.setFontSize(11);
  doc.setTextColor(238, 240, 246);
  doc.setFont('helvetica', 'bold');
  doc.text("Recent Activity & XP History", 14, y);
  y += 5;

  const xpRows = xpHistory.slice(0, 15).map(x => [
    formatDate(x.created_at),
    x.xp_change > 0 ? `+${x.xp_change}` : x.xp_change.toString(),
    x.reason || 'Unknown'
  ]);

  if (xpRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Date', 'XP Change', 'Reason']],
      body: xpRows,
      styles: { fontSize: 8.5, cellPadding: 3, textColor: [238, 240, 246], fillColor: [22, 26, 35] },
      headStyles: { fillColor: [8, 145, 178], textColor: [10, 14, 22], fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: [28, 32, 48] },
      margin: { left: 14, right: 14 },
      tableLineColor: [40, 46, 62],
      tableLineWidth: 0.1,
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  } else {
    doc.setFontSize(9);
    doc.setTextColor(123, 130, 153);
    doc.setFont('helvetica', 'normal');
    doc.text("No recent activity found.", 14, y + 5);
    y += 15;
  }

  // Badges Earned
  doc.setFontSize(11);
  doc.setTextColor(238, 240, 246);
  doc.setFont('helvetica', 'bold');
  doc.text("Unlocked Achievements", 14, y);
  y += 5;

  const badgeRows = badges.map(b => [
    b.badges?.name || 'Unknown Badge',
    b.badges?.description || 'N/A',
    formatDate(b.unlocked_at || b.created_at)
  ]);

  if (badgeRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Badge', 'Description', 'Date Unlocked']],
      body: badgeRows,
      styles: { fontSize: 8.5, cellPadding: 3, textColor: [238, 240, 246], fillColor: [22, 26, 35] },
      headStyles: { fillColor: [139, 92, 246], textColor: [10, 14, 22], fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: [28, 32, 48] },
      margin: { left: 14, right: 14 },
      tableLineColor: [40, 46, 62],
      tableLineWidth: 0.1,
    });
  } else {
    doc.setFontSize(9);
    doc.setTextColor(123, 130, 153);
    doc.setFont('helvetica', 'normal');
    doc.text("No badges earned yet.", 14, y + 5);
  }

  let finalName = `${callerName.replace(/\s+/g, '_')}-user_(${user.name.replace(/\s+/g, '_')})`;
  if (callerName === user.name) {
    finalName = `${callerName.replace(/\s+/g, '_')}-analytics`;
  }
  doc.save(`${finalName}.pdf`);
}

export async function generateManagerReport(managerId: string) {
  const data = await fetchManagerReportData(managerId);
  if (!data) throw new Error("Manager not found");

  const caller = useAuthStore.getState().user;
  const callerName = caller?.name || 'Admin';

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const { manager, team, allTasks } = data;

  renderHeader(
    doc, 
    `Manager Team Report: ${manager.name}`, 
    'Technical Observatory — Performance Report', 
    `Generated: ${formatDate(new Date().toISOString())} | By: ${callerName}`
  );

  let y = 50;

  // Add Manager Profile Picture & Info
  doc.setFillColor(22, 26, 35);
  doc.roundedRect(14, y, W - 28, 30, 2, 2, 'F');
  
  if (manager.avatarUrl) {
    const avatarData = await getBase64ImageFromUrl(manager.avatarUrl);
    if (avatarData) {
      doc.addImage(avatarData as string, 'JPEG', 20, y + 5, 20, 20);
    } else {
      doc.setFillColor(40, 46, 62);
      doc.circle(30, y + 15, 10, 'F');
    }
  } else {
    doc.setFillColor(40, 46, 62);
    doc.circle(30, y + 15, 10, 'F');
  }

  doc.setFontSize(14);
  doc.setTextColor(238, 240, 246);
  doc.setFont('helvetica', 'bold');
  doc.text(manager.name, 48, y + 12);

  doc.setFontSize(9);
  doc.setTextColor(123, 130, 153);
  doc.setFont('helvetica', 'normal');
  doc.text(`Role: ${manager.role.toUpperCase()}  |  Email: ${manager.email}  |  Joined: ${formatDate(manager.createdAt)}`, 48, y + 18);
  doc.text(`Status: ${manager.accountStatus.toUpperCase()}  |  Level: ${manager.level}  |  Total XP: ${manager.xp.toLocaleString()}`, 48, y + 24);

  y += 36;

  const doneTasks = allTasks.filter(t => t.status === 'done').length;
  const totalTasks = allTasks.length;
  const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  y = renderKPIs(doc, y, [
    { label: 'Team Size', value: team.length.toString() },
    { label: 'Total Tasks', value: totalTasks.toString() },
    { label: 'Tasks Completed', value: doneTasks.toString() },
    { label: 'Overall Completion', value: `${completionRate}%` }
  ]);

  doc.setFontSize(11);
  doc.setTextColor(238, 240, 246);
  doc.setFont('helvetica', 'bold');
  doc.text("Team Productivity Overview", 14, y);
  y += 5;

  const teamPhotos: Record<string, string | null> = {};
  for (const member of team) {
    if (member.avatarUrl) {
      teamPhotos[member.id] = await getBase64ImageFromUrl(member.avatarUrl) as string;
    }
  }

  const teamRows = team.map(member => {
    const memberTasks = allTasks.filter(t => t.assignedTo === member.id);
    const mDone = memberTasks.filter(t => t.status === 'done').length;
    const mRate = memberTasks.length > 0 ? Math.round((mDone / memberTasks.length) * 100) : 0;
    
    return [
      '', // Placeholder for photo
      member.name,
      member.level.toString(),
      member.xp.toLocaleString(),
      `${mRate}%`,
      member.accountStatus.toUpperCase()
    ];
  });

  if (teamRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['', 'Member Name', 'Level', 'Total XP', 'Completion Rate', 'Status']],
      body: teamRows,
      styles: { fontSize: 8.5, cellPadding: 4, textColor: [238, 240, 246], fillColor: [22, 26, 35], minCellHeight: 12 },
      headStyles: { fillColor: [59, 130, 246], textColor: [10, 14, 22], fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: [28, 32, 48] },
      columnStyles: { 0: { cellWidth: 14 } },
      margin: { left: 14, right: 14 },
      tableLineColor: [40, 46, 62],
      tableLineWidth: 0.1,
      didDrawCell: function(data) {
        if (data.section === 'body' && data.column.index === 0) {
          const memberId = team[data.row.index].id;
          const photoUrl = teamPhotos[memberId];
          if (photoUrl) {
             doc.addImage(photoUrl, 'JPEG', data.cell.x + 2, data.cell.y + 2, 8, 8);
          } else {
             doc.setFillColor(40, 46, 62);
             doc.circle(data.cell.x + 6, data.cell.y + 6, 4, 'F');
          }
        }
      }
    });
  } else {
    doc.setFontSize(9);
    doc.setTextColor(123, 130, 153);
    doc.setFont('helvetica', 'normal');
    doc.text("No team members found.", 14, y + 5);
  }

  const finalName = `${callerName.replace(/\s+/g, '_')}-rapport_team`;
  doc.save(`${finalName}.pdf`);
}
