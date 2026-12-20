// Maps browser paths to the pages available in the initial application.
import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="*" element={<NotFound />} />
      {/* Protected and role-based routes will be added here later. */}
    </Routes>
  )
}

export default App
