import { lazy } from 'react'
import { LoadingState, ErrorState } from '@/components/ui'

/* Route-based code splitting — every page is its own chunk. */
export const HomePage = lazy(() => import('@/features/home/pages/HomePage'))
export const AboutPage = lazy(() => import('@/features/about/pages/AboutPage'))
export const ProductsPage = lazy(() => import('@/features/products/pages/ProductsPage'))
export const ProductDetailPage = lazy(
  () => import('@/features/products/pages/ProductDetailPage'),
)
export const ServicesPage = lazy(() => import('@/features/services/pages/ServicesPage'))
export const GalleryPage = lazy(() => import('@/features/gallery/pages/GalleryPage'))
export const ContactPage = lazy(() => import('@/features/contact/pages/ContactPage'))
export const AdminApp = lazy(() => import('@/features/admin/AdminApp'))

export function PageFallback() {
  return (
    <div className="pt-[7.5rem]">
      <LoadingState />
    </div>
  )
}

export function RouteError() {
  return (
    <div className="container-page section-y">
      <ErrorState />
    </div>
  )
}
