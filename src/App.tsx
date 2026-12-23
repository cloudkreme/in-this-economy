import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import EducatorDashboardPage from './pages/EducatorDashboardPage'
import StudentGamePage from './pages/StudentGamePage'
import { useGameStore } from './store/useGameStore'

export default function App() {
  const initAuth = useGameStore((s) => s.initAuth)

  useEffect(() => {
    void initAuth()
  }, [initAuth])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StudentGamePage />} />
        <Route path="/educator" element={<EducatorDashboardPage />} />
      </Routes>
    </BrowserRouter>
  )
}
