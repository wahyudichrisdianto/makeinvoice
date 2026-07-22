import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AppShell } from './AppShell'
import { Dashboard } from './Dashboard'
import { InvoiceEditor, NewInvoice } from './InvoiceEditor'
import { TemplateManager } from './TemplateManager'
import { WorkspaceProvider } from './WorkspaceContext'

function Root() {
  return <WorkspaceProvider><AppShell /></WorkspaceProvider>
}

function MissingRoute() {
  return <section className="screen"><p className="kicker">404</p><h1>Halaman ini belum ada.</h1></section>
}

const rootRoute = createRootRoute({ component: Root, notFoundComponent: MissingRoute })
const dashboardRoute = createRoute({ getParentRoute: () => rootRoute, path: '/app', component: Dashboard })
const newInvoiceRoute = createRoute({ getParentRoute: () => rootRoute, path: '/app/invoices/new', component: NewInvoice })
const invoiceRoute = createRoute({ getParentRoute: () => rootRoute, path: '/app/invoices/$invoiceId', component: InvoiceEditor })
const templatesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/app/templates', component: TemplateManager })
const routeTree = rootRoute.addChildren([dashboardRoute, newInvoiceRoute, invoiceRoute, templatesRoute])
const router = createRouter({ routeTree, defaultNotFoundComponent: MissingRoute })
const queryClient = new QueryClient()

type BoundaryState = { error: Error | null }

class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null }
  static getDerivedStateFromError(error: Error): BoundaryState { return { error } }
  componentDidCatch(_error: Error, _info: ErrorInfo) {}
  render() {
    if (this.state.error) return <section className="screen"><p className="kicker">Aplikasi perlu dimuat ulang</p><h1>Editor tidak dapat dimulai.</h1><p className="screen-heading__copy">{this.state.error.message}</p><button className="button button--primary" onClick={() => window.location.reload()}>Muat ulang</button></section>
    return this.props.children
  }
}

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
}

export function AppRouter() {
  return <QueryClientProvider client={queryClient}><AppErrorBoundary><RouterProvider router={router} /></AppErrorBoundary></QueryClientProvider>
}
