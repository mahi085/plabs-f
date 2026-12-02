import { createContext, useContext, useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { createSeed, staffRoles } from '../data/seed.js'
import { STORAGE_KEY, SESSION_KEY, deleteEntity } from '../services/demoStore.js'
import { ConfirmDialog } from '../components/common/UI.jsx'
import { nextId } from '../utils/format.js'

const Context = createContext(null)
function readData() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (
      value?.version === 1 &&
      [
        'patients',
        'tests',
        'reports',
        'bookings',
        'samples',
        'invoices',
        'labs',
        'plans',
        'notifications',
        'activity',
      ].every((k) => Array.isArray(value[k]))
    )
      return value
  } catch {
    /* An unavailable or invalid browser store starts a fresh demo. */
  }
  return createSeed()
}
function readSession() {
  try {
    const value = JSON.parse(
      localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || 'null',
    )
    if (['admin', 'super-admin'].includes(value?.role)) return value
  } catch {
    /* Invalid demo sessions return to the login screen. */
  }
  return null
}
export function AppProvider({ children }) {
  const [data, setData] = useState(readData)
  const [user, setUser] = useState(readSession)
  const [staffRole, setStaffRole] = useState(() => {
    try {
      const role = sessionStorage.getItem('plabs.staff-role.v1')
      return staffRoles.includes(role) ? role : 'Lab Admin'
    } catch {
      return 'Lab Admin'
    }
  })
  const [confirmation, setConfirmation] = useState(null)
  const dataRef = useRef(data)
  useEffect(() => {
    try {
      sessionStorage.setItem('plabs.staff-role.v1', staffRole)
    } catch {
      /* Role simulation still works in memory. */
    }
  }, [staffRole])
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      toast.error(
        'Browser storage is full or unavailable. Changes will last for this session only.',
        { id: 'storage' },
      )
    }
  }, [data])
  const mutate = (updater, message) => {
    try {
      const next = updater(dataRef.current)
      dataRef.current = next
      setData(next)
      if (message) toast.success(message)
      return true
    } catch (error) {
      toast.error(error.message)
      return false
    }
  }
  const log = (title, type = 'general') =>
    mutate((d) => ({
      ...d,
      activity: [
        {
          id: nextId('ACT', d.activity),
          title,
          detail: `${staffRole} · Demo action`,
          type: user?.role === 'super-admin' ? 'platform' : type,
          date: new Date().toISOString(),
          by: user?.name || 'Demo user',
        },
        ...d.activity,
      ].slice(0, 200),
    }))
  const save = (collection, record, message) => {
    const success = mutate(
      (d) => ({
        ...d,
        [collection]: d[collection].some((r) => r.id === record.id)
          ? d[collection].map((r) => (r.id === record.id ? record : r))
          : [record, ...d[collection]],
      }),
      message || 'Changes saved',
    )
    if (success)
      log(
        `${record.id} ${data[collection].some((r) => r.id === record.id) ? 'updated' : 'created'}`,
        collection,
      )
    return success
  }
  const confirm = (options) => new Promise((resolve) => setConfirmation({ ...options, resolve }))
  const remove = async (collection, record) => {
    const accepted = await confirm({
      title: 'Delete demo record?',
      message: `Delete ${record.name || record.id}? This removes the record from this browser’s demo data.`,
    })
    if (accepted && mutate((d) => deleteEntity(d, collection, record.id), 'Record deleted'))
      log(`${record.id} deleted`, collection)
  }
  const login = (email, password, remember) => {
    const role =
      email.toLowerCase() === 'superadmin@labdemo.com'
        ? 'super-admin'
        : email.toLowerCase() === 'admin@citylab.com'
          ? 'admin'
          : null
    if (!role || password !== 'Admin@123') return false
    const session = {
      role,
      email: email.toLowerCase(),
      name: role === 'admin' ? 'Dr. Arjun Mehta' : 'Platform Admin',
    }
    try {
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
      ;(remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session))
    } catch {
      toast('Demo session could not be persisted.')
    }
    setUser(session)
    setStaffRole('Lab Admin')
    return role
  }
  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      /* In-memory sign out still succeeds. */
    }
    setUser(null)
    setStaffRole('Lab Admin')
  }
  const reset = () => {
    const seed = createSeed()
    dataRef.current = seed
    setData(seed)
    toast.success('Demo data restored')
  }
  const closeConfirm = (value) => {
    confirmation?.resolve(value)
    setConfirmation(null)
  }
  return (
    <Context.Provider
      value={{
        data,
        user,
        login,
        logout,
        staffRole,
        setStaffRole,
        mutate,
        save,
        remove,
        confirm,
        log,
        reset,
      }}
    >
      {children}
      {confirmation && (
        <ConfirmDialog
          {...confirmation}
          onConfirm={() => closeConfirm(true)}
          onClose={() => closeConfirm(false)}
        />
      )}
    </Context.Provider>
  )
}
export const useApp = () => useContext(Context)

const permissions = {
  Receptionist: ['dashboard', 'patients', 'bookings', 'doctors', 'notifications'],
  Technician: ['dashboard', 'tests', 'samples', 'reports', 'notifications'],
  Pathologist: [
    'dashboard',
    'patients',
    'tests',
    'samples',
    'reports',
    'analytics',
    'notifications',
  ],
  Accountant: ['dashboard', 'billing', 'referrals', 'analytics', 'notifications'],
  'Collection Staff': ['dashboard', 'patients', 'samples', 'centres', 'notifications'],
}
export const canAccess = (role, module) =>
  role === 'Lab Admin' || permissions[role]?.includes(module)
