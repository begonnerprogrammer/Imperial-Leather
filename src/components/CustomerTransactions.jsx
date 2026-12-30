
import { useState, useRef } from 'react'
import '../Customers.css'
import { updateCustomerFile } from '../utils/customerFile'

function formatBalance(value) {
  return (Number(value) || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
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

function calculateTransactionBalance(customer, transaction) {
  const transactions = customer.transactions || []

  const sortedTransactions = transactions
    .map((item, index) => ({ ...item, originalIndex: index }))
    .sort((a, b) => {
      const difference = a.date.localeCompare(b.date)
      return difference || a.originalIndex - b.originalIndex
    })

  let balance = Number(customer.openingBalance) || 0

  for (const item of sortedTransactions) {
    const amount = Number(item.amount) || 0

    balance += item.type === 'Credit Given' ? amount : -amount

    if (item.id === transaction.id) return balance
  }

  return balance
}

function today() {
  const date = new Date()
  const offset = date.getTimezoneOffset()

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

function CustomerTransactions({
  customer,
  onNavigate,
  onUpdateCustomer,
}) {
  const formRef = useRef(null)

  const [editingId, setEditingId] = useState(null)
  const [amount, setAmount] = useState('')
  const [transactionDate, setTransactionDate] = useState(today())
  const [transactionType, setTransactionType] = useState('Credit Given')
  const [billNo, setBillNo] = useState('')
  const [payment, setPayment] = useState('')
  const [bank, setBank] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(null)

  if (!customer) {
    return (
      <>
        <span className="hero-subtitle">TRANSACTIONS</span>
        <h1>CUSTOMER NOT FOUND</h1>

        <a
          href="/customers"
          className="customer-back-btn"
          onClick={(event) => onNavigate(event, '/customers')}
        >
          <i className="fa-solid fa-arrow-left"></i>
          Back to Customers
        </a>
      </>
    )
  }

  const transactions = customer.transactions || []
  const balance = calculateBalance(customer)

  const resetForm = () => {
    setEditingId(null)
    setAmount('')
    setTransactionDate(today())
    setTransactionType('Credit Given')
    setBillNo('')
    setPayment('')
    setBank('')
  }

  const handleEdit = (transaction) => {
    setEditingId(transaction.id)
    setAmount(String(transaction.amount))
    setTransactionDate(transaction.date)
    setTransactionType(transaction.type)
    setBillNo(transaction.billNo || '')
    setPayment(transaction.payment || '')
    setBank(transaction.bank || '')
    setStatus(null)

    formRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  const persistCustomer = async (updatedCustomer, message) => {
    onUpdateCustomer(updatedCustomer)
    setSaving(true)
    setStatus(null)

    try {
      const result = await updateCustomerFile(updatedCustomer)

      if (result.updated) {
        setStatus({
          type: 'success',
          text: `${message} JSON file ${result.downloaded ? 'downloaded' : 'updated'}: ${result.path}`,
        })
      } else {
        setStatus({
          type: 'error',
          text: 'Browser data was updated, but folder selection was cancelled.',
        })
      }
    } catch (error) {
      console.error('Transaction update failed:', error)

      setStatus({
        type: 'error',
        text: `Browser data was updated, but JSON file saving failed: ${error.message}`,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const numericAmount = Number(amount)

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      !transactionDate
    ) {
      return
    }

    const transaction = {
      id: editingId ||
        `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount: numericAmount,
      date: transactionDate,
      type: transactionType,
      billNo: billNo.trim(),
      payment: payment.trim(),
      bank: bank.trim(),
    }

    const updatedTransactions = editingId
      ? transactions.map((item) =>
          item.id === editingId ? transaction : item
        )
      : [...transactions, transaction]

    const updatedCustomer = {
      ...customer,
      transactions: updatedTransactions,
    }

    const message = editingId
      ? 'Transaction updated successfully.'
      : 'Transaction added successfully.'

    resetForm()

    await persistCustomer(updatedCustomer, message)
  }

  const handleDelete = async (transactionId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this transaction?'
    )

    if (!confirmed) return

    const updatedCustomer = {
      ...customer,
      transactions: transactions.filter(
        (transaction) => transaction.id !== transactionId
      ),
    }

    if (editingId === transactionId) {
      resetForm()
    }

    await persistCustomer(
      updatedCustomer,
      'Transaction deleted successfully.'
    )
  }

  const sortedTransactions = transactions
    .map((transaction, index) => ({
      ...transaction,
      originalIndex: index,
    }))
    .sort((a, b) => {
      const difference = a.date.localeCompare(b.date)

      return difference || a.originalIndex - b.originalIndex
    })
    .reverse()

  return (
    <>
      <span className="hero-subtitle">CUSTOMER TRANSACTIONS</span>

      {/* Customer heading and back button */}
      <div className="transaction-page-heading">
        <h1>{customer.name}</h1>

        <a
          href="/customers"
          className="customer-back-btn transaction-back-btn"
          onClick={(event) => onNavigate(event, '/customers')}
        >
          <i className="fa-solid fa-arrow-left"></i>
          Back to Customers
        </a>
      </div>

      <p>
        Complete transaction history for {customer.name}.
      </p>

      {/* Customer summary */}
      <div className="transaction-page-summary">
        <div className="transaction-summary-item">
          <span>Customer</span>
          <strong>{customer.name}</strong>
        </div>

        <div className="transaction-summary-item">
          <span>City</span>
          <strong>{customer.city || 'Not added'}</strong>
        </div>

        <div className="transaction-summary-item">
          <span>Total Transactions</span>
          <strong>{transactions.length}</strong>
        </div>

        <div className="transaction-summary-item">
          <span>Outstanding Balance</span>
          <strong>Rs. {formatBalance(balance)}</strong>
        </div>
      </div>

      {/* Transaction history */}
      <div className="transaction-history transaction-page-history">
        <h3>Transaction Details</h3>

        {transactions.length === 0 ? (
          <div className="customer-empty">
            No transactions added yet.
          </div>
        ) : (
          <div className="transaction-table">
            <div className="transaction-table-header">
              <span>Transaction Details</span>
              <span>Payment / Bank</span>
              <span>Amount</span>
              <span>Outstanding</span>
              <span>Actions</span>
            </div>

            {sortedTransactions.map((transaction) => (
              <div
                className="transaction-row"
                key={transaction.id}
              >
                <div className="transaction-row-date">
                  <strong>{transaction.type}</strong>
                  <span>{transaction.date}</span>
                  <small>
                    Bill: {transaction.billNo || 'Not added'}
                  </small>
                </div>

                <div className="transaction-row-bank">
                  <span>
                    <small>Payment:</small>{' '}
                    {transaction.payment || 'Not added'}
                  </span>

                  <span>
                    <small>Bank:</small>{' '}
                    {transaction.bank || 'Not added'}
                  </span>
                </div>

                <div
                  className={`transaction-row-amount ${
                    transaction.type === 'Credit Given'
                      ? 'transaction-credit'
                      : 'transaction-payment'
                  }`}
                >
                  {transaction.type === 'Credit Given' ? '+' : '-'}
                  Rs. {formatBalance(transaction.amount)}
                </div>

                <div className="transaction-row-balance">
                  Rs. {formatBalance(
                    calculateTransactionBalance(customer, transaction)
                  )}
                </div>

                <div className="transaction-actions">
                  <button
                    type="button"
                    className="transaction-edit-btn"
                    disabled={saving}
                    onClick={() => handleEdit(transaction)}
                    aria-label="Edit transaction"
                    title="Edit transaction"
                  >
                    <i className="fa-solid fa-pen"></i>
                  </button>

                  <button
                    type="button"
                    className="transaction-delete-btn"
                    disabled={saving}
                    onClick={() => handleDelete(transaction.id)}
                    aria-label="Delete transaction"
                    title="Delete transaction"
                  >
                    <i className="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status messages */}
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

      {/* Add transaction form - below transaction history */}
      <div
        className="customer-balance-panel transaction-edit-panel"
        ref={formRef}
      >
        <h3>
          {editingId ? 'Edit Transaction' : 'Add New Transaction'}
        </h3>

        <form className="transaction-form" onSubmit={handleSubmit}>
          <label className="transaction-label">Amount (Rs.)</label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            className="customer-input"
            placeholder="Enter amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />

          <label className="transaction-label">Transaction Date</label>

          <input
            type="date"
            className="customer-input"
            value={transactionDate}
            onChange={(event) => setTransactionDate(event.target.value)}
            required
          />

          <label className="transaction-label">Transaction Type</label>

          <select
            className="customer-input"
            value={transactionType}
            onChange={(event) => setTransactionType(event.target.value)}
          >
            <option value="Credit Given">Credit Given</option>
            <option value="Payment Received">Payment Received</option>
          </select>

          <label className="transaction-label">
            Bill Number (Optional)
          </label>

          <input
            type="text"
            className="customer-input"
            placeholder="Enter bill number"
            value={billNo}
            onChange={(event) => setBillNo(event.target.value)}
          />

          <label className="transaction-label">Payment</label>

          <input
            type="text"
            className="customer-input"
            placeholder="Enter payment method"
            value={payment}
            onChange={(event) => setPayment(event.target.value)}
          />

          <label className="transaction-label">Bank</label>

          <input
            type="text"
            className="customer-input"
            placeholder="Enter bank information"
            value={bank}
            onChange={(event) => setBank(event.target.value)}
          />

          <div className="balance-actions">
            <button
              type="submit"
              className="customer-submit-btn"
              disabled={saving || !amount || Number(amount) <= 0}
            >
              {editingId ? 'Update Transaction' : 'Add Transaction'}
            </button>

            {editingId && (
              <button
                type="button"
                className="customer-remove-btn"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>
    </>
  )
}

export default CustomerTransactions
