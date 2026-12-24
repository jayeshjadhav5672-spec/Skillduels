import { createBrowserRouter, RouterProvider } from 'react-router'
import { AppProviders } from './providers/AppProviders'
import { appRoutes } from './router/routes'

const router = createBrowserRouter(appRoutes)

export default function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
