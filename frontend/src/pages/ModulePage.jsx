import { useLocation } from 'react-router-dom'

function ModulePage() {
  const location = useLocation()

  const pageName = location.pathname
    .split('/')
    .filter(Boolean)[0]

  const title = pageName
    ? pageName.charAt(0).toUpperCase() + pageName.slice(1)
    : 'Home'

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-slate-900">
        {title}
      </h1>

      <p className="text-slate-500 mt-2">
        The {title} module will be built here.
      </p>
    </div>
  )
}

export default ModulePage