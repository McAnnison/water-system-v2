import { FormEvent, useMemo, useState } from 'react'

type Role = 'CEO' | 'Admin' | 'Factory Supervisor' | 'Field Manager' | 'Staff'
type Status = 'Active' | 'Invited' | 'Suspended'
type User = { id: string; name: string; email: string; role: Role; status: Status; location: string; joined: string }

const initialUsers: User[] = [
  { id: 'SDK-001', name: 'Kwame Mensah', email: 'kwame.mensah@example.com', role: 'CEO', status: 'Active', location: 'All locations', joined: '12 Nov 2026' },
  { id: 'SDK-002', name: 'Ama Osei', email: 'ama.osei@example.com', role: 'Admin', status: 'Active', location: 'All locations', joined: '14 Nov 2026' },
  { id: 'SDK-003', name: 'Daniel Asare', email: 'daniel.asare@example.com', role: 'Factory Supervisor', status: 'Active', location: 'Primary Factory', joined: '18 Nov 2026' },
  { id: 'SDK-004', name: 'Michael Boateng', email: 'm.boateng@example.com', role: 'Field Manager', status: 'Invited', location: 'Primary Factory', joined: 'Pending' },
  { id: 'SDK-005', name: 'Akosua Mensima', email: 'akosua.m@example.com', role: 'Staff', status: 'Active', location: 'Primary Factory', joined: '20 Nov 2026' },
  { id: 'SDK-006', name: 'Yaw Frimpong', email: 'yaw.f@example.com', role: 'Staff', status: 'Suspended', location: 'Primary Factory', joined: '22 Nov 2026' },
]

const roles: Role[] = ['CEO', 'Admin', 'Factory Supervisor', 'Field Manager', 'Staff']
// The preview represents an Admin session, so only operational roles are assignable here.
const assignableRoles: Role[] = ['Factory Supervisor', 'Field Manager', 'Staff']
const roleDescriptions: Record<Role, string> = {
  CEO: 'Full system oversight, all locations and all role assignments.',
  Admin: 'Full finance and operational access; may manage operational-role accounts.',
  'Factory Supervisor': 'Manages factory operations and approves stock corrections.',
  'Field Manager': 'Manages dispatch activity within assigned locations.',
  Staff: 'Records assigned day-to-day operational activities.',
}

function Icon({ name, className = 'size-5' }: { name: string; className?: string }) {
  const paths: Record<string, string> = {
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
    users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6M23 11h-6',
    shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z M9 12l2 2 4-4',
    mail: 'M4 5h16v14H4zM4 7l8 6 8-6',
    history: 'M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5M12 7v5l3 2',
    search: 'm20 20-4.5-4.5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
    plus: 'M12 5v14M5 12h14',
    chevron: 'm9 18 6-6-6-6',
    close: 'M18 6 6 18M6 6l12 12',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    location: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    arrow: 'M5 12h14M13 6l6 6-6 6',
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}><path d={paths[name] ?? paths.grid} /></svg>
}

function StatusPill({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Invited: 'bg-amber-50 text-amber-700 ring-amber-200',
    Suspended: 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${styles[status]}`}><span className="size-1.5 rounded-full bg-current" />{status}</span>
}

function Initials({ name }: { name: string }) {
  const initials = name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf3fb] text-xs font-bold text-[#155d91]">{initials}</span>
}

export default function OrchestratorDashboard() {
  const [users, setUsers] = useState(initialUsers)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All')
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All')
  const [activeSection, setActiveSection] = useState('Users')
  const [showInvite, setShowInvite] = useState(false)
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<Role>('Staff')
  const [inviteError, setInviteError] = useState('')
  const [notice, setNotice] = useState('')

  const filteredUsers = useMemo(() => users.filter((user) => {
    const matchesQuery = [user.name, user.email, user.id].some((value) => value.toLowerCase().includes(query.toLowerCase()))
    return matchesQuery && (statusFilter === 'All' || user.status === statusFilter) && (roleFilter === 'All' || user.role === roleFilter)
  }), [users, query, statusFilter, roleFilter])

  const activeCount = users.filter((user) => user.status === 'Active').length
  const invitedCount = users.filter((user) => user.status === 'Invited').length
  const suspendedCount = users.filter((user) => user.status === 'Suspended').length

  function submitInvite(event: FormEvent) {
    event.preventDefault()
    setInviteError('')
    if (!inviteName.trim()) return setInviteError('Enter the employee’s full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) return setInviteError('Enter a valid email address.')
    if (users.some((user) => user.email.toLowerCase() === inviteEmail.trim().toLowerCase())) return setInviteError('This email already appears in the preview directory.')
    const user: User = {
      id: `DEMO-${String(users.length + 1).padStart(3, '0')}`,
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      role: inviteRole,
      status: 'Invited',
      location: 'Primary Factory',
      joined: 'Pending',
    }
    setUsers((current) => [user, ...current])
    setShowInvite(false)
    setInviteName('')
    setInviteEmail('')
    setInviteRole('Staff')
    setNotice('Demo invitation added locally. No email was sent and no account was created.')
  }

  const navItems = [
    { name: 'Overview', icon: 'grid' },
    { name: 'Users', icon: 'users' },
    { name: 'Roles & permissions', icon: 'shield' },
    { name: 'Invitations', icon: 'mail' },
    { name: 'Audit log', icon: 'history' },
  ]

  return (
    <div className="min-h-screen bg-[#f5f8fb] text-[#18344e]">
      <div className="flex min-h-screen">
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-[#e3eaf0] bg-white lg:flex">
          <div className="flex h-[76px] items-center gap-3 border-b border-[#edf1f5] px-6">
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#0868bd] text-white"><span className="text-sm font-black">SDK</span></div>
            <div><p className="text-sm font-extrabold tracking-wide text-[#103454]">SDK WATER</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#7890a4]">Digital Operations</p></div>
          </div>
          <div className="px-4 pt-7">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#94a6b5]">Workspace</p>
            <nav className="mt-3 space-y-1" aria-label="Orchestrator navigation">
              {navItems.map((item) => <button key={item.name} onClick={() => setActiveSection(item.name)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${activeSection === item.name ? 'bg-[#eaf4fc] text-[#0868bd]' : 'text-[#60798e] hover:bg-[#f5f8fb] hover:text-[#173d5b]'}`}><Icon name={item.icon} className="size-[18px]" />{item.name}{item.name === 'Invitations' && invitedCount > 0 && <span className="ml-auto rounded-full bg-[#fff3d9] px-2 py-0.5 text-[10px] text-[#986414]">{invitedCount}</span>}</button>)}
            </nav>
          </div>
          <div className="mt-auto p-4">
            <div className="rounded-xl border border-[#e5edf3] bg-[#f8fbfd] p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#36566f]"><Icon name="shield" className="size-4 text-[#0b8a91]" />Access control</div>
              <p className="mt-2 text-[11px] leading-5 text-[#72899b]">Role changes and account actions are intended to be recorded in the security audit trail.</p>
            </div>
            <div className="mt-4 flex items-center gap-3 border-t border-[#edf1f5] pt-4">
              <span className="flex size-9 items-center justify-center rounded-full bg-[#103d66] text-xs font-bold text-white">AD</span>
              <div className="min-w-0"><p className="truncate text-xs font-bold text-[#1b3b55]">Administrator preview</p><p className="text-[10px] text-[#8498a8]">Demo session · no authentication</p></div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="flex h-[76px] items-center justify-between border-b border-[#e3eaf0] bg-white px-5 sm:px-8">
            <div className="flex items-center gap-3"><div className="flex size-9 items-center justify-center rounded-xl bg-[#eaf4fc] text-[#0868bd] lg:hidden"><span className="text-xs font-black">SDK</span></div><div><p className="text-[11px] font-semibold text-[#8297a8]">SDK Digital Operations / <span className="text-[#3b5a73]">Orchestrator</span></p><h1 className="mt-0.5 text-base font-bold text-[#143653]">Access management</h1></div></div>
            <div className="flex items-center gap-3"><span className="hidden rounded-full bg-[#fff6e5] px-3 py-1.5 text-[10px] font-bold text-[#946313] sm:inline-flex">Preview environment</span><span className="flex size-9 items-center justify-center rounded-full bg-[#eaf2f8] text-xs font-bold text-[#315c7d]">AD</span></div>
          </header>

          <div className="mx-auto max-w-[1440px] p-5 sm:p-8">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#07858d]">Administration</p><h2 className="mt-2 text-[25px] font-bold tracking-[-0.03em] text-[#143653] sm:text-[29px]">{activeSection}</h2><p className="mt-1.5 max-w-2xl text-sm text-[#72899b]">Manage employee access, roles and account invitations across SDK operations.</p></div>
              <button onClick={() => { setShowInvite(true); setNotice('') }} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0868bd] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#07569b]"><Icon name="plus" className="size-4" /> Invite user</button>
            </div>

            <div className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
              <span className="mt-0.5 shrink-0">ⓘ</span><p><strong>Prototype only:</strong> this screen uses sample data and browser memory. Invitations are not emailed, accounts are not persisted, and no real access controls are enforced. Do not use it to manage actual employee access.</p>
            </div>

            {notice && <div role="status" className="mb-5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">{notice}</div>}

            {activeSection === 'Users' || activeSection === 'Overview' ? <>
              <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Total users', value: users.length, note: 'Across all roles', icon: 'users' },
                  { label: 'Active accounts', value: activeCount, note: 'Can access the platform', icon: 'shield' },
                  { label: 'Pending invitations', value: invitedCount, note: 'Awaiting activation', icon: 'mail' },
                  { label: 'Suspended accounts', value: suspendedCount, note: 'Access currently blocked', icon: 'history' },
                ].map((stat) => <div key={stat.label} className="rounded-2xl border border-[#e4ebf1] bg-white p-5 shadow-[0_3px_14px_rgba(17,55,85,0.03)]"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-[#748b9e]">{stat.label}</p><span className="flex size-9 items-center justify-center rounded-xl bg-[#edf5fb] text-[#17699f]"><Icon name={stat.icon} className="size-[18px]" /></span></div><p className="mt-3 text-[30px] font-bold tracking-tight text-[#173c5a]">{stat.value}</p><p className="mt-1 text-[11px] text-[#8a9cab]">{stat.note}</p></div>)}
              </div>

              <section className="overflow-hidden rounded-2xl border border-[#e3eaf0] bg-white shadow-[0_3px_14px_rgba(17,55,85,0.03)]">
                <div className="flex flex-col gap-4 border-b border-[#edf1f5] p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div><h3 className="text-sm font-bold text-[#1a3d59]">Employee directory</h3><p className="mt-1 text-xs text-[#8498a8]">Search and review account assignments.</p></div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="relative"><span className="sr-only">Search users</span><Icon name="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8ba0b0]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or ID" className="h-10 w-full rounded-lg border border-[#dfe7ed] bg-white pl-9 pr-3 text-xs outline-none transition placeholder:text-[#a0afba] focus:border-[#2885c3] sm:w-[220px]" /></label>
                    <select aria-label="Filter by role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as 'All' | Role)} className="h-10 rounded-lg border border-[#dfe7ed] bg-white px-3 text-xs text-[#526e83] outline-none focus:border-[#2885c3]"><option value="All">All roles</option>{roles.map((role) => <option key={role}>{role}</option>)}</select>
                    <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'All' | Status)} className="h-10 rounded-lg border border-[#dfe7ed] bg-white px-3 text-xs text-[#526e83] outline-none focus:border-[#2885c3]"><option value="All">All statuses</option><option>Active</option><option>Invited</option><option>Suspended</option></select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left">
                    <thead className="bg-[#f8fafc] text-[10px] font-bold uppercase tracking-[0.1em] text-[#8a9eae]"><tr><th className="px-5 py-3">Employee</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
                    <tbody className="divide-y divide-[#edf1f5]">
                      {filteredUsers.map((user) => <tr key={user.id} className="transition hover:bg-[#fbfdff]"><td className="px-5 py-3.5"><div className="flex items-center gap-3"><Initials name={user.name} /><div><p className="text-xs font-bold text-[#284861]">{user.name}</p><p className="mt-1 text-[11px] text-[#8a9eae]">{user.email}</p></div></div></td><td className="px-4 py-3.5"><span className="text-xs font-semibold text-[#536f84]">{user.role}</span></td><td className="px-4 py-3.5"><span className="inline-flex items-center gap-1.5 text-xs text-[#6c8498]"><Icon name="location" className="size-3.5" />{user.location}</span></td><td className="px-4 py-3.5"><StatusPill status={user.status} /></td><td className="px-4 py-3.5 text-xs text-[#8195a5]">{user.joined}</td><td className="px-4 py-3.5 text-right"><button aria-label={`More actions for ${user.name}`} title="Actions are not connected in this prototype" className="rounded-lg p-2 text-[#8298a9] hover:bg-[#f0f5f8]"><Icon name="more" className="size-4" /></button></td></tr>)}
                      {filteredUsers.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center"><p className="text-sm font-semibold text-[#58748a]">No matching users</p><p className="mt-1 text-xs text-[#92a3b0]">Try a different search term or filter.</p></td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between border-t border-[#edf1f5] px-5 py-3 text-[11px] text-[#8a9eae]"><span>Showing {filteredUsers.length} of {users.length} demo users</span><span>Preview data only</span></div>
              </section>
            </> : activeSection === 'Roles & permissions' ? <section className="rounded-2xl border border-[#e3eaf0] bg-white p-5 sm:p-7"><h3 className="text-sm font-bold text-[#1a3d59]">Role assignment policy</h3><p className="mt-1 text-xs text-[#8498a8]">Initial policy confirmed for the prototype.</p><div className="mt-5 grid gap-3 md:grid-cols-2">{roles.map((role) => <div key={role} className="rounded-xl border border-[#e7edf2] p-4"><div className="flex items-center justify-between"><p className="text-sm font-bold text-[#244760]">{role}</p><span className="rounded-full bg-[#edf5fb] px-2.5 py-1 text-[10px] font-semibold text-[#236b9d]">{role === 'CEO' || role === 'Admin' ? 'Management' : 'Operations'}</span></div><p className="mt-2 text-xs leading-5 text-[#758b9c]">{roleDescriptions[role]}</p></div>)}</div><div className="mt-5 rounded-xl bg-[#f7fafc] p-4 text-xs leading-5 text-[#6e8496]">CEO can assign every role. Admin can assign Factory Supervisor, Field Manager and Staff only. Other roles cannot manage accounts. All rules must be enforced by the API, not this interface.</div></section> : activeSection === 'Invitations' ? <section className="rounded-2xl border border-[#e3eaf0] bg-white p-6"><h3 className="text-sm font-bold text-[#1a3d59]">Invitation queue</h3><p className="mt-1 text-xs text-[#8498a8]">Pending invitations in this local preview.</p><div className="mt-5 space-y-3">{users.filter((user) => user.status === 'Invited').map((user) => <div key={user.id} className="flex flex-col justify-between gap-2 rounded-xl border border-[#edf1f5] p-4 sm:flex-row sm:items-center"><div><p className="text-xs font-bold text-[#284861]">{user.name}</p><p className="mt-1 text-xs text-[#8498a8]">{user.email} · {user.role}</p></div><StatusPill status="Invited" /></div>)}{invitedCount === 0 && <p className="py-8 text-center text-xs text-[#8498a8]">No pending invitations in this preview.</p>}</div></section> : <section className="rounded-2xl border border-[#e3eaf0] bg-white p-6"><h3 className="text-sm font-bold text-[#1a3d59]">Audit log</h3><p className="mt-1 text-xs text-[#8498a8]">No real audit events are available in this prototype.</p><div className="mt-5 rounded-xl bg-[#f8fafc] p-5 text-center text-xs text-[#8498a8]">Audit history will be populated by the authenticated API in a later implementation slice.</div></section>}
            <footer className="mt-6 flex flex-col justify-between gap-2 text-[10px] text-[#9aabb8] sm:flex-row"><span>SDK Alkaline Water · Internal administration</span><span>Multi-location ready design · Primary Factory shown for preview</span></footer>
          </div>
        </main>
      </div>

      {showInvite && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102d46]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowInvite(false) }}><section role="dialog" aria-modal="true" aria-labelledby="invite-title" className="w-full max-w-[480px] rounded-2xl bg-white p-6 shadow-2xl sm:p-7"><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#07858d]">Account onboarding</p><h3 id="invite-title" className="mt-1 text-xl font-bold text-[#173b58]">Invite a team member</h3><p className="mt-1 text-xs leading-5 text-[#8195a5]">Choose the employee’s role. They will set their own password after verifying the invitation email.</p></div><button onClick={() => setShowInvite(false)} aria-label="Close dialog" className="rounded-lg p-2 text-[#8298a9] hover:bg-[#f1f5f8]"><Icon name="close" /></button></div><form onSubmit={submitInvite} className="mt-6 space-y-4"><label className="block"><span className="mb-1.5 block text-xs font-semibold text-[#38566e]">Full name</span><input autoFocus value={inviteName} onChange={(event) => setInviteName(event.target.value)} placeholder="Employee's full name" className="h-11 w-full rounded-lg border border-[#dce6ed] px-3 text-sm outline-none focus:border-[#2785c1]" /></label><label className="block"><span className="mb-1.5 block text-xs font-semibold text-[#38566e]">Email address</span><input type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="employee@example.com" className="h-11 w-full rounded-lg border border-[#dce6ed] px-3 text-sm outline-none focus:border-[#2785c1]" /><span className="mt-1.5 block text-[10px] text-[#91a1ae]">Any valid email address is accepted; no company-domain restriction.</span></label><label className="block"><span className="mb-1.5 block text-xs font-semibold text-[#38566e]">Assign role</span><select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as Role)} className="h-11 w-full rounded-lg border border-[#dce6ed] bg-white px-3 text-sm outline-none focus:border-[#2785c1]">{assignableRoles.map((role) => <option key={role} value={role}>{role}</option>)}</select><span className="mt-1.5 block text-[10px] leading-4 text-[#91a1ae]">{roleDescriptions[inviteRole]} An Admin can assign operational roles only. The production API must enforce this restriction.</span></label><div className="rounded-lg border border-[#e6edf2] bg-[#f8fafc] p-3 text-xs leading-5 text-[#6f8597]">Invitation method: single-use email activation link. No temporary password is emailed.</div>{inviteError && <p role="alert" className="text-xs font-medium text-rose-700">{inviteError}</p>}<div className="flex gap-3 pt-1"><button type="button" onClick={() => setShowInvite(false)} className="h-11 flex-1 rounded-lg border border-[#dce6ed] text-xs font-bold text-[#557187] hover:bg-[#f8fafc]">Cancel</button><button type="submit" className="h-11 flex-1 rounded-lg bg-[#0868bd] text-xs font-bold text-white hover:bg-[#07569b]">Add demo invitation</button></div></form></section></div>}
    </div>
  )
}
