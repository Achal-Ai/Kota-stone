import { Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { WebsiteLayout, BareLayout } from '@/layouts/WebsiteLayout'
import { LoadingState } from '@/components/ui'
import { NotFoundPage } from '@/components/common/NotFoundPage'
import {
  HomePage,
  AboutPage,
  ProductsPage,
  ProductDetailPage,
  ServicesPage,
  GalleryPage,
  ContactPage,
  AdminApp,
  PageFallback,
  RouteError,
} from '@/app/route-elements'

export const router = createBrowserRouter([
  {
    element: <WebsiteLayout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Suspense fallback={<PageFallback />}><HomePage /></Suspense> },
      { path: '/about', element: <Suspense fallback={<PageFallback />}><AboutPage /></Suspense> },
      {
        path: '/products',
        element: <Suspense fallback={<PageFallback />}><ProductsPage /></Suspense>,
      },
      {
        path: '/products/:slug',
        element: <Suspense fallback={<PageFallback />}><ProductDetailPage /></Suspense>,
      },
      {
        path: '/services',
        element: <Suspense fallback={<PageFallback />}><ServicesPage /></Suspense>,
      },
      {
        path: '/gallery',
        element: <Suspense fallback={<PageFallback />}><GalleryPage /></Suspense>,
      },
      {
        path: '/contact',
        element: <Suspense fallback={<PageFallback />}><ContactPage /></Suspense>,
      },
      { path: '/home', element: <Navigate to="/" replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin/*',
    element: <BareLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Suspense fallback={<LoadingState />}><AdminApp /></Suspense> },
      { path: '*', element: <Suspense fallback={<LoadingState />}><AdminApp /></Suspense> },
    ],
  },
])
