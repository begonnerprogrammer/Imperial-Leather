import { useState } from 'react'
import '../Customers.css'
import { updateCustomerFile } from '../utils/customerFile'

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

function CustomerDetail({ customer, onNavigate, onAdjustBalance }) {
  const [showBalance, setShowBalance] = useState(false)
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState(null)

  if (!customer) {
    return (
      <>
        <span className="hero-subtitle">CUSTOMER</span>
        <h1>NOT FOUND</h1>
        <p>
          We could not find this customer. Return to the customers section and
          choose another.
        </p>
        <a
          href="/customers"
          className="hero-btn"
          onClick={(event) => onNavigate(event, '/customers')}
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
          BACK TO CUSTOMERS
        </a>
      </>
    )
  }

  const categoryLabel = categoryLabels[customer.category] || 'Customer'
  const categoryPath = `/${customer.category}`
  const balance = Number(customer.balance) || 0
  const numericAmount = Number(amount)
  const canAdjust = Number.isFinite(numericAmount) && numericAmount > 0
  const addedOn = customer.createdAt
    ? new Date(customer.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '—'

  const handleBalanceChange = async (direction) => {
    onAdjustBalance(customer.id, direction * numericAmount)
    const newBalance = balance + direction * numericAmount
    const action = `${direction > 0 ? 'Added' : 'Removed'} ${formatBalance(numericAmount)}. New balance: ${formatBalance(newBalance)}`
    setAmount('')

    try {
      const result = await updateCustomerFile({ ...customer, balance: newBalance })
      if (result.updated) {
        const savedNote = result.downloaded
          ? `downloaded as ${result.path}`
          : `saved to ${result.path}`
        setStatus({ type: 'success', text: `${action} — ${savedNote}.` })
      } else if (result.reason === 'cancelled') {
        setStatus({ type: 'success', text: `${action} — folder selection cancelled.` })
      } else {
        setStatus({
          type: 'error',
          text: `${action} — the customer file could not be updated (permission denied).`,
        })
      }
    } catch (error) {
      console.error('Failed to update customer file', error)
      setStatus({
        type: 'error',
        text: `${action} — updating the customer file failed.`,
      })
    }
  }

  return (
    <>
      <span className="hero-subtitle">CUSTOMER DETAILS</span>
      <h1>{customer.name}</h1>
      <p>
        View the details for {customer.name}. Keep this profile up to date so
        every visit is personal and every order is handled with care.
      </p>

      <div className="customer-detail-card">
        <div className="customer-detail-avatar">
          {customer.name.charAt(0).toUpperCase()}
        </div>
        <div className="customer-detail-info">
          <div className="customer-detail-row">
            <span className="customer-detail-label">Name</span>
            <span className="customer-detail-value">{customer.name}</span>
          </div>
          <div className="customer-detail-row">
            <span className="customer-detail-label">Category</span>
            <span className="customer-detail-value">{categoryLabel}</span>
          </div>
          <div className="customer-detail-row">
            <span className="customer-detail-label">Added</span>
            <span className="customer-detail-value">{addedOn}</span>
          </div>
          <div className="customer-detail-row">
            <span className="customer-detail-label">Balance</span>
            <span className="customer-detail-value customer-balance-value">
              {formatBalance(balance)}
            </span>
          </div>
        </div>
      </div>

      <div className="customer-detail-actions">
        <button
          type="button"
          className="customer-balance-btn"
          aria-expanded={showBalance}
          onClick={() => setShowBalance((open) => !open)}
        >
          <i className="fa-solid fa-wallet" aria-hidden="true"></i>
          Balance
        </button>
        <a
          href={categoryPath}
          className="hero-btn"
          onClick={(event) => onNavigate(event, categoryPath)}
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
          BACK TO {categoryLabel.toUpperCase()}
        </a>
      </div>

      {showBalance && (
        <div className="customer-balance-panel">
          <span className="balance-current">
            Current balance: {formatBalance(balance)}
          </span>
          <div className="customer-form-row">
            <input
              type="number"
              min="0"
              step="0.01"
              className="customer-input"
              placeholder="Enter amount"
              aria-label="Balance amount"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div className="balance-actions">
            <button
              type="button"
              className="customer-submit-btn"
              disabled={!canAdjust}
              onClick={() => handleBalanceChange(1)}
            >
              <i className="fa-solid fa-plus" aria-hidden="true"></i>
              Add Balance
            </button>
            <button
              type="button"
              className="customer-remove-btn"
              disabled={!canAdjust}
              onClick={() => handleBalanceChange(-1)}
            >
              <i className="fa-solid fa-minus" aria-hidden="true"></i>
              Remove Balance
            </button>
          </div>
          {status && (
            <div className={`customer-status ${status.type}`} role="status">
              {status.text}
            </div>
          )}
        </div>
      )}
    </>
  )
}

export default CustomerDetail
