import { createBrowserRouter, RouterProvider } from 'react-router'
import { RequireAuth } from './RequireAuth'
import { RouteError } from './RouteError'
import { Toaster } from '@/shared/ui/Toaster'

// Each screen is its own chunk; the game table never loads on the login screen.
const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { path: '/entrar', lazy: async () => ({ Component: (await import('@/features/auth/AuthPage')).AuthPage }) },
      {
        element: <RequireAuth />,
        children: [
          { index: true, lazy: async () => ({ Component: (await import('@/features/lobby/LobbyPage')).LobbyPage }) },
          { path: 'fichas', lazy: async () => ({ Component: (await import('@/features/cosmetics/SkinsPage')).SkinsPage }) },
          { path: 'tienda', lazy: async () => ({ Component: (await import('@/features/cosmetics/ShopPage')).ShopPage }) },
          { path: 'sala/:roomId', lazy: async () => ({ Component: (await import('@/features/rooms/RoomPage')).RoomPage }) },
          { path: 'partida/:gameId', lazy: async () => ({ Component: (await import('@/features/game/GamePage')).GamePage }) },
        ],
      },
    ],
  },
])

export function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  )
}
