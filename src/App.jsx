import { useEffect, useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import "./Header.css";
import Home from './pages/Home'
import Customers from './pages/Customers'
import Loyal from './pages/Loyal'
import Routine from './pages/Routine'
import Cash from './pages/Cash'
import Orders from './pages/Orders'
import Bills from './pages/Bills'
import RateLists from './pages/RateLists'
import CustomerDetail from './components/CustomerDetail'

const CUSTOMERS_KEY = 'imperial-customers'

function loadCustomers() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CUSTOMERS_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Customers', path: '/customers' },
  { label: 'Orders', path: '/orders' },
  { label: 'Bills', path: '/bills' },
  { label: 'Rate Lists', path: '/rate-lists' },
]

const pages = {
  '/': Home,
  '/customers': Customers,
  '/loyal': Loyal,
  '/routine': Routine,
  '/cash': Cash,
  '/orders': Orders,
  '/bills': Bills,
  '/rate-lists': RateLists,
}

const customerSubPaths = ['/loyal', '/routine', '/cash']

function usePathname() {
  const [pathname, setPathname] = useState(window.location.pathname)

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  return [pathname, setPathname]
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [pathname, setPathname] = usePathname()
  const [customers, setCustomers] = useState(loadCustomers)
  const detailMatch = pathname.match(/^\/customer\/([^/]+)$/)
  const detailCustomer = detailMatch
    ? customers.find((customer) => customer.id === decodeURIComponent(detailMatch[1]))
    : null
  const Page = detailMatch ? CustomerDetail : pages[pathname] || Home

  useEffect(() => {
    window.localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers))
  }, [customers])

  const addCustomer = (name, category) => {
    const customer = {
      id: `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      category,
      createdAt: new Date().toISOString(),
      balance: 0,
    }
    setCustomers((current) => [...current, customer])
    return customer
  }

  const adjustBalance = (customerId, amount) => {
    setCustomers((current) =>
      current.map((customer) =>
        customer.id === customerId
          ? { ...customer, balance: (Number(customer.balance) || 0) + amount }
          : customer,
      ),
    )
  }

  const goTo = (event, path) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return
    }
    event.preventDefault()
    if (path !== pathname) {
      window.history.pushState({}, '', path)
      setPathname(path)
    }
    setMenuOpen(false)
  }

  return (
    <>
     <header className="imperial-header">
      <div className="header-container">

        {/* Brand Logo */}
      <a href="/" className="brand-logo" onClick={(event) => goTo(event, '/')}>
  <img
    src="../public/logo.jpeg"
    alt="Imperial Leather Logo"
    className="logo-image"
    style={{ width: "40px", height: "40px" }}
  />
</a>

        {/* Navigation */}
        <nav
          id="primary-navigation"
          className={menuOpen ? "navigation open" : "navigation"}
        >
          {navItems.map((item) => {
            const isCustomerSection =
              customerSubPaths.includes(pathname) || pathname.startsWith('/customer/')
            const isActive =
              pathname === item.path || (item.path === '/customers' && isCustomerSection)
            return (
              <a
                key={item.path}
                href={item.path}
                className={isActive ? 'active' : undefined}
                onClick={(event) => goTo(event, item.path)}
              >
                {item.label}
              </a>
            )
          })}
        </nav>

        {/* Mobile Menu */}
        <button
          className="menu-btn"
          aria-label="Menu"
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <i className="fa-solid fa-bars"></i>
        </button>

      </div>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <Page
            key={pathname}
            onNavigate={goTo}
            customers={customers}
            onAddCustomer={addCustomer}
            onAdjustBalance={adjustBalance}
            customer={detailCustomer}
          />
        </div>
      </section>
    </header>

    <footer className="imperial-footer">
      <p>All Right Reserved</p>
    </footer>

    </>
  )
}

export default App
