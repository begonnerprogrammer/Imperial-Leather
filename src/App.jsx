
import { useEffect, useState, useRef } from 'react'
import { syncCustomersWithFiles } from './utils/customerFile'
import './Header.css'
import CustomerTransactions from './components/CustomerTransactions'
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

    if (!Array.isArray(saved)) return []

   return saved.map((customer) => ({
  ...customer,
  city: customer.city || '',
  payment: customer.payment || '',
  bank: customer.bank || '',
      transactions: Array.isArray(customer.transactions)
        ? customer.transactions
        : [],
      openingBalance:
        customer.openingBalance !== undefined
          ? Number(customer.openingBalance) || 0
          : Number(customer.balance) || 0,
    }))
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

const transactionMatch = pathname.match(
  /^\/customer\/([^/]+)\/transactions$/
)

const detailMatch = pathname.match(
  /^\/customer\/([^/]+)$/
)

const customerId = transactionMatch
  ? transactionMatch[1]
  : detailMatch
    ? detailMatch[1]
    : null

const detailCustomer = customerId
  ? customers.find(
      (customer) =>
        customer.id === decodeURIComponent(customerId),
    )
  : null

const Page = transactionMatch
  ? CustomerTransactions
  : detailMatch
    ? CustomerDetail
    : pages[pathname] || Home

  // Save customer information in browser storage.
  useEffect(() => {
    window.localStorage.setItem(
      CUSTOMERS_KEY,
      JSON.stringify(customers),
    )
  }, [customers])

  // Synchronize customer records with PC JSON files.
  
  // Synchronize customer records with PC JSON files.
  useEffect(() => {
    let isActive = true
    let isSyncing = false

    const synchronizeCustomers = async () => {
      if (isSyncing || !isActive) return

      isSyncing = true

      try {
        // Always read the latest browser customer records.
        const currentCustomers = loadCustomers()

        const result = await syncCustomersWithFiles(
          currentCustomers
        )

        if (!isActive) return

        if (result.checkedCategories.length > 0) {
          if (result.removedCount > 0) {
            setCustomers(result.customers)

            console.log(
              'Customers removed after PC synchronization:',
              result.removedCount
            )
          }

          console.log('Customer synchronization completed:', {
            checkedCategories: result.checkedCategories,
            removedCustomers: result.removedCount,
          })
        }
      } catch (error) {
        console.error(
          'Customer synchronization failed:',
          error
        )
      } finally {
        isSyncing = false
      }
    }

    // Check immediately when the application opens.
    synchronizeCustomers()

    // Check again every 5 seconds.
    const syncInterval = setInterval(() => {
      synchronizeCustomers()
    }, 5000)

    // Check when returning to the browser.
    const handleFocus = () => {
      synchronizeCustomers()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        synchronizeCustomers()
      }
    }

    window.addEventListener('focus', handleFocus)

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    )

    return () => {
      isActive = false

      clearInterval(syncInterval)

      window.removeEventListener('focus', handleFocus)

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }
  }, [])


 const addCustomer = (
  name,
  city,
  category,
  payment = '',
  bank = '',
) => {
  const customer = {
    id: `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    city,
    category,
    payment,
    bank,
    createdAt: new Date().toISOString(),
    openingBalance: 0,
    balance: 0,
    transactions: [],
  }

  setCustomers((current) => [...current, customer])

  return customer
}

  const updateCustomer = (updatedCustomer) => {
    setCustomers((current) =>
      current.map((customer) =>
        customer.id === updatedCustomer.id
          ? updatedCustomer
          : customer,
      ),
    )

    return updatedCustomer
  }

  const deleteCustomer = (customerId, category) => {
    setCustomers((current) =>
      current.filter((customer) => customer.id !== customerId),
    )

    const categoryPath = `/${category}`

    window.history.pushState({}, '', categoryPath)
    setPathname(categoryPath)
  }

  const goTo = (event, path) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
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
          <a
            href="/"
            className="brand-logo"
            onClick={(event) => goTo(event, '/')}
          >
            <img
              src="/logo.jpeg"
              alt="Imperial Leather Logo"
              className="logo-image"
              style={{ width: '40px', height: '40px' }}
            />
          </a>

          <nav
            id="primary-navigation"
            className={menuOpen ? 'navigation open' : 'navigation'}
          >
            {navItems.map((item) => {
              const isCustomerSection =
                customerSubPaths.includes(pathname) ||
                pathname.startsWith('/customer/')

              const isActive =
                pathname === item.path ||
                (item.path === '/customers' && isCustomerSection)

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

        <section className="hero-section">
          <div className="hero-content">
          <Page
  key={pathname}
  onNavigate={goTo}
  customers={customers}
  onAddCustomer={addCustomer}
  onUpdateCustomer={updateCustomer}
  onDeleteCustomer={deleteCustomer}
  customer={detailCustomer}
  isTransactionPage={Boolean(transactionMatch)}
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
