import { useState } from 'react'
import '../Customers.css'
import {
  updateCustomerFile,
  deleteCustomerFile,
} from '../utils/customerFile'

const categoryLabels = {
  loyal: 'Loyal Customer',
  routine: 'Routine Customer',
  cash: 'Cash Customer',
}

function formatBalance(value) {
  return (Number(value) || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function today() {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

function calculateBalance(customer) {
  return (Number(customer.openingBalance) || 0) +
    (customer.transactions || []).reduce((total, transaction) => {
      const amount = Number(transaction.amount) || 0
      return total + (
        transaction.type === 'Credit Given' ? amount : -amount
      )
    }, 0)
}

function CustomerDetail({
  customer,
  onNavigate,
  onUpdateCustomer,
  onDeleteCustomer,
}) {
  const [showEditCustomer, setShowEditCustomer] = useState(false)

  const [editName, setEditName] = useState(customer?.name || '')
  const [editCity, setEditCity] = useState(customer?.city || '')
  const [editPayment, setEditPayment] = useState(customer?.payment || '')
  const [editBank, setEditBank] = useState(customer?.bank || '')

  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  if (!customer) {
    return (
      <>
        <span className="hero-subtitle">CUSTOMER</span>
        <h1>NOT FOUND</h1>
        <p>We could not find this customer.</p>
        <a href="/customers" className="hero-btn"
          onClick={(event) => onNavigate(event, '/customers')}>
          BACK TO CUSTOMERS
        </a>
      </>
    )
  }

  const transactions = customer.transactions || []

 const latestTransaction = transactions.reduce(
  (latest, transaction) => {
    if (!latest || transaction.date >= latest.date) {
      return transaction
    }
    return latest
  },
  null
)

  const categoryLabel =
    categoryLabels[customer.category] || 'Customer'

  const categoryPath = `/${customer.category}`
  const balance = calculateBalance(customer)

  const addedOn = customer.createdAt
    ? new Date(customer.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '—'

  const persistCustomer = async (updatedCustomer, message) => {
    onUpdateCustomer(updatedCustomer)
    setSaving(true)
    setStatus(null)

    try {
      const result = await updateCustomerFile(updatedCustomer)

      if (result.updated) {
        setStatus({
          type: 'success',
          text: `${message} PC file updated: ${result.path}`,
        })
      } else {
        setStatus({
          type: 'error',
          text: `${message} Browser data updated, but PC file saving was cancelled.`,
        })
      }
    } catch (error) {
      setStatus({
        type: 'error',
        text: `${message} PC file saving failed: ${error.message}`,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCustomerUpdate = async (event) => {
    event.preventDefault()

    if (!editName.trim() || !editCity.trim()) return

    const updatedCustomer = {
      ...customer,
      name: editName.trim(),
      city: editCity.trim(),
      payment: editPayment.trim(),
      bank: editBank.trim(),
    }

    await persistCustomer(
      updatedCustomer,
      'Customer information saved.'
    )

    setShowEditCustomer(false)
  }

  const handleDeleteCustomer = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${customer.name} and all their transactions?`
    )

    if (!confirmed) return

    setSaving(true)
    setStatus(null)

    try {
      const result = await deleteCustomerFile(customer)

      if (!result.deleted) {
        setStatus({
          type: 'error',
          text: 'Deletion cancelled.',
        })
        return
      }

      onDeleteCustomer(customer.id, customer.category)
    } catch (error) {
      setStatus({
        type: 'error',
        text: `Customer deletion failed: ${error.message}`,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <span className="hero-subtitle">CUSTOMER DETAILS</span>

      <h1>{customer.name}</h1>

      <p>
        View and manage {customer.name}'s customer information,
        transactions and outstanding balance.
      </p>

      <div className="customer-detail-card">
        <div className="customer-detail-avatar">
          {customer.name.charAt(0).toUpperCase()}
        </div>

        <div className="customer-detail-info">

          <div className="customer-detail-row">
            <span className="customer-detail-label">Name</span>
            <span className="customer-detail-value">
              {customer.name}
            </span>
          </div>

          <div className="customer-detail-row">
            <span className="customer-detail-label">City</span>
            <span className="customer-detail-value">
              {customer.city || 'Not added'}
            </span>
          </div>

          <div className="customer-detail-row">
            <span className="customer-detail-label">Payment</span>
            <span className="customer-detail-value">
              {latestTransaction?.payment || 'Not added'}
            </span>
          </div>

          <div className="customer-detail-row">
            <span className="customer-detail-label">Bank</span>
            <span className="customer-detail-value">
              {latestTransaction?.bank || 'Not added'}
            </span>
          </div>

          <div className="customer-detail-row">
            <span className="customer-detail-label">Category</span>
            <span className="customer-detail-value">
              {categoryLabel}
            </span>
          </div>

          <div className="customer-detail-row">
            <span className="customer-detail-label">Added</span>
            <span className="customer-detail-value">
              {addedOn}
            </span>
          </div>

          <div className="customer-detail-row">
            <span className="customer-detail-label">
              Current Balance
            </span>
            <span className="customer-detail-value customer-balance-value">
              Rs. {formatBalance(balance)}
            </span>
          </div>

        </div>
      </div>

      <div className="customer-detail-actions">

        <button
          type="button"
          className="customer-balance-btn"
          onClick={(event) =>
            onNavigate(
              event,
              `/customer/${customer.id}/transactions`
            )
          }
        >
          <i className="fa-solid fa-wallet"></i>
          Transactions
        </button>

        <button
          type="button"
          className="customer-balance-btn"
          onClick={() => {
            setEditName(customer.name)
            setEditCity(customer.city || '')
            setEditPayment(customer.payment || '')
            setEditBank(customer.bank || '')
            setShowEditCustomer(!showEditCustomer)
          }}
        >
          <i className="fa-solid fa-pen"></i>
          Edit Customer
        </button>

        <a
          href={categoryPath}
          className="hero-btn"
          onClick={(event) => onNavigate(event, categoryPath)}
        >
          <i className="fa-solid fa-arrow-left"></i>
          BACK TO {categoryLabel.toUpperCase()}
        </a>

        <button
          type="button"
          className="customer-remove-btn"
          disabled={saving}
          onClick={handleDeleteCustomer}
        >
          <i className="fa-solid fa-trash"></i>
          Delete Customer
        </button>

      </div>

      {showEditCustomer && (
        <form
          className="customer-balance-panel"
          onSubmit={handleCustomerUpdate}
        >
          <h3>Edit Customer Information</h3>

          <input
            className="customer-input"
            placeholder="Customer name"
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            required
          />

          <input
            className="customer-input"
            placeholder="Customer city"
            value={editCity}
            onChange={(event) => setEditCity(event.target.value)}
            required
          />

          <input
            className="customer-input"
            placeholder="Payment"
            value={editPayment}
            onChange={(event) => setEditPayment(event.target.value)}
          />

          <input
            className="customer-input"
            placeholder="Bank information"
            value={editBank}
            onChange={(event) => setEditBank(event.target.value)}
          />

          <div className="balance-actions">
            <button
              type="submit"
              className="customer-submit-btn"
              disabled={saving || !editName.trim() || !editCity.trim()}
            >
              Save Changes
            </button>

            <button
              type="button"
              className="customer-remove-btn"
              onClick={() => setShowEditCustomer(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {status && (
        <div className={`customer-status ${status.type}`} role="status">
          {status.text}
        </div>
      )}

      {saving && (
        <div className="customer-status">
          Saving changes...
        </div>
      )}
    </>
  )
}

export default CustomerDetail
