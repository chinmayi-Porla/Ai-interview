import { createContext, useContext, useState } from 'react'

const AuthModalContext = createContext({})

export const useAuthModal = () => useContext(AuthModalContext)

export const AuthModalProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [redirectPath, setRedirectPath] = useState('/')

  const openModal = (path = '/') => {
    setRedirectPath(path)
    setIsOpen(true)
  }

  const closeModal = () => setIsOpen(false)

  return (
    <AuthModalContext.Provider value={{ isOpen, redirectPath, openModal, closeModal }}>
      {children}
    </AuthModalContext.Provider>
  )
}
