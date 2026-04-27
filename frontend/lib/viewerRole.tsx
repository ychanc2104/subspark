'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'

export type ViewerRole = 'guest' | 'member' | 'creator'

interface ViewerRoleContextValue {
  role: ViewerRole
  setRole: (next: ViewerRole) => void
  showRoleSwitcher: boolean
  canUseAuthFeatures: boolean
  canPost: boolean
}

const STORAGE_KEY = 'aiqan:dev-role'

const ViewerRoleContext = createContext<ViewerRoleContextValue>({
  role: 'creator',
  setRole: () => {},
  showRoleSwitcher: false,
  canUseAuthFeatures: true,
  canPost: true,
})

function isViewerRole(value: string | null): value is ViewerRole {
  return value === 'guest' || value === 'member' || value === 'creator'
}

export function ViewerRoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<ViewerRole>('creator')
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const params = new URLSearchParams(window.location.search)
    const hasDevRoleParam = params.has('devRole')
    const roleFromQuery = params.get('devRole')
    const roleFromStorage = localStorage.getItem(STORAGE_KEY)
    setShowRoleSwitcher(hasDevRoleParam)

    if (!hasDevRoleParam) {
      setRoleState('creator')
      return
    }

    if (isViewerRole(roleFromQuery)) {
      setRoleState(roleFromQuery)
      localStorage.setItem(STORAGE_KEY, roleFromQuery)
      return
    }

    if (isViewerRole(roleFromStorage)) {
      setRoleState(roleFromStorage)
      return
    }

    setRoleState('creator')
  }, [])

  function setRole(next: ViewerRole) {
    setRoleState(next)
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, next)

      const params = new URLSearchParams(window.location.search)
      params.set('devRole', next)
      window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`)
    }
  }

  const value = useMemo<ViewerRoleContextValue>(() => ({
    role,
    setRole,
    showRoleSwitcher,
    canUseAuthFeatures: role !== 'guest',
    canPost: role === 'creator',
  }), [role, showRoleSwitcher])

  return (
    <ViewerRoleContext.Provider value={value}>
      {children}
    </ViewerRoleContext.Provider>
  )
}

export function useViewerRole() {
  return useContext(ViewerRoleContext)
}

export {}

