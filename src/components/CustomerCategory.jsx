
import { useState } from 'react'
import '../Customers.css'

import { rememberDirectoryHandle, saveCustomerFile } from '../utils/customerFile'

function CustomerCategory({
  category,
  subtitle,
  customers = [],
  onAddCustomer,
  onNavigate,
}) {
  const [showForm, setShowForm] = useState(false)
 const [name, setName] = useState('')
const [city, setCity] = useState('')
const [payment, setPayment] = useState('')
const [bank, setBank] = useState('')
  const [directoryHandle, setDirectoryHandle] = useState(null)
  const [status, setStatus] = useState(null)

  const categoryCustomers = customers.filter(
    (customer) => customer.category === category,
  )

  const handleAddClick = async () => {
    if (showForm) {
      setShowForm(false)
      return
    }

    if (typeof window.showDirectoryPicker === 'function') {
      try {
        const handle = await window.showDirectoryPicker({
          id: `imperial-${category}-customers`,
          mode: 'readwrite',
        })

        setDirectoryHandle(handle)
        await rememberDirectoryHandle(category, handle)
      } catch (error) {
        if (error?.name !== 'AbortError') {
          setStatus({
            type: 'error',
            text: 'Could not open the folder picker.',
          })
        }
        return
      }
    }

    setStatus(null)
    setShowForm(true)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const trimmedName = name.trim()
    const trimmedCity = city.trim()

    if (!trimmedName || !trimmedCity) return

    const customer = onAddCustomer(
  trimmedName,
  trimmedCity,
  category,
  payment.trim(),
  bank.trim(),
)

setName('')
setCity('')
setPayment('')
setBank('')
setShowForm(false)

    try {
      const savedPath = await saveCustomerFile(customer, directoryHandle)

      setStatus({
        type: 'success',
        text: `${customer.name} saved to ${savedPath}`,
      })
    } catch (error) {
      console.error('Failed to save customer file', error)

      setStatus({
        type: 'error',
        text: `${customer.name} was added to the system, but PC file saving failed: ${error.message}`,
      })
    }
  }

  return (
    <>
      <span className="hero-subtitle">{subtitle}</span>

      <a
        href="/customers"
        className="customer-back-btn"
        onClick={(event) => onNavigate(event, '/customers')}
      >
        <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
        Customers
      </a>

      <div className="customer-manager">
        <div className="customer-manager-top">
          <span className="customer-count">
            {categoryCustomers.length}{' '}
            {categoryCustomers.length === 1 ? 'customer' : 'customers'}
          </span>

          <button
            type="button"
            className="customer-add-btn"
            onClick={handleAddClick}
          >
            <i className="fa-solid fa-user-plus" aria-hidden="true"></i>
            Add Customer
          </button>
        </div>

        {showForm && (
          <form className="customer-form" onSubmit={handleSubmit}>
            {directoryHandle && (
              <span className="customer-folder">
                Saving to folder: {directoryHandle.name}
              </span>
            )}

            <input
              type="text"
              className="customer-input"
              placeholder="Enter customer name"
              aria-label="Customer name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />

            <input
              type="text"
              className="customer-input"
              placeholder="Enter customer city"
              aria-label="Customer city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              required
            />
<input
  type="text"
  className="customer-input"
  placeholder="Payment (Cash, Cheque, Receipt, etc.)"
  aria-label="Payment"
  value={payment}
  onChange={(event) => setPayment(event.target.value)}
/>

<input
  type="text"
  className="customer-input"
  placeholder="Bank information"
  aria-label="Bank information"
  value={bank}
  onChange={(event) => setBank(event.target.value)}
/>
            <button
              type="submit"
              className="customer-submit-btn"
              disabled={!name.trim() || !city.trim()}
            >
              Add Customer
            </button>
          </form>
        )}

        {status && (
          <div className={`customer-status ${status.type}`} role="status">
            {status.text}
          </div>
        )}

        {categoryCustomers.length > 0 ? (
          <ul className="customer-list">
            {categoryCustomers.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  className="customer-item"
                  onClick={(event) =>
                    onNavigate(event, `/customer/${customer.id}`)
                  }
                >
                  <span className="customer-avatar">
                    {customer.name.charAt(0).toUpperCase()}
                  </span>

                  <span className="customer-name">
                    {customer.name}
                    <small className="customer-city">
                      {customer.city || 'City not added'}
                    </small>
                  </span>

                  <i
                    className="fa-solid fa-chevron-right"
                    aria-hidden="true"
                  ></i>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="customer-empty">No customers added yet.</div>
        )}
      </div>
    </>
  )
}

export default CustomerCategory
