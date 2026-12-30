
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
  const openingBalance = Number(customer.openingBalance) || 0

  return openingBalance + (customer.transactions || []).reduce(
    (total, transaction) => {
      const amount = Number(transaction.amount) || 0

      return total + (
        transaction.type === 'Credit Given' ? amount : -amount
      )
    },
    0,
  )
}

function CustomerDetail({
  customer,
  onNavigate,
  onUpdateCustomer,
  onDeleteCustomer,
}) {
  const [showBalance, setShowBalance] = useState(false)
  const [showEditCustomer, setShowEditCustomer] = useState(false)

  
  const [editName, setEditName] = useState(customer?.name || '')
const [editCity, setEditCity] = useState(customer?.city || '')
const [editPayment, setEditPayment] = useState(customer?.payment || '')
const [editBank, setEditBank] = useState(customer?.bank || '')
  const [amount, setAmount] = useState('')
  const [transactionDate, setTransactionDate] = useState(today())
  const [transactionType, setTransactionType] = useState('Credit Given')
  const [billNo, setBillNo] = useState('')
  const [editingId, setEditingId] = useState(null)
const [transactionPayment, setTransactionPayment] = useState('')
const [transactionBank, setTransactionBank] = useState('')
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  if (!customer) {
    return (
      <>
        <span className="hero-subtitle">CUSTOMER</span>
        <h1>NOT FOUND</h1>
        <p>We could not find this customer.</p>
        <a
          href="/customers"
          className="hero-btn"
          onClick={(event) => onNavigate(event, '/customers')}
        >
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
  null,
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

  const persistCustomer = async (updatedCustomer, successMessage) => {
    onUpdateCustomer(updatedCustomer)
    setSaving(true)
    setStatus(null)

    try {
      const result = await updateCustomerFile(updatedCustomer)

      if (result.updated) {
        setStatus({
          type: 'success',
          text: `${successMessage} PC file ${result.downloaded ? 'downloaded' : 'updated'}: ${result.path}`,
        })
      } else {
        setStatus({
          type: 'error',
          text: `${successMessage} Browser data was updated, but the PC file was not updated because folder selection was cancelled.`,
        })
      }
    } catch (error) {
      console.error('Customer file update failed', error)

      setStatus({
        type: 'error',
        text: `${successMessage} Browser data was updated, but PC file saving failed: ${error.message}`,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCustomerUpdate = async (event) => {
    event.preventDefault()

    const trimmedName = editName.trim()
    const trimmedCity = editCity.trim()

    if (!trimmedName || !trimmedCity) return

   const updatedCustomer = {
  ...customer,
  name: trimmedName,
  city: trimmedCity,
  payment: editPayment.trim(),
  bank: editBank.trim(),
}

    await persistCustomer(updatedCustomer, 'Customer information saved.')
    setShowEditCustomer(false)
  }

  const resetTransactionForm = () => {
  setAmount('')
  setTransactionDate(today())
  setTransactionType('Credit Given')
  setBillNo('')
  setTransactionPayment('')
  setTransactionBank('')
  setEditingId(null)
}

  const handleTransactionSubmit = async (event) => {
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
  payment: transactionPayment.trim(),
  bank: transactionBank.trim(),
}

    const updatedTransactions = editingId
      ? transactions.map((item) =>
          item.id === editingId ? transaction : item,
        )
      : [...transactions, transaction]

    const updatedCustomer = {
      ...customer,
      transactions: updatedTransactions,
    }

    resetTransactionForm()

    await persistCustomer(
      updatedCustomer,
      editingId
        ? 'Transaction updated.'
        : 'Transaction added.',
    )
  }

 const handleEditTransaction = (transaction) => {
  setEditingId(transaction.id)
  setAmount(String(transaction.amount))
  setTransactionDate(transaction.date)
  setTransactionType(transaction.type)
  setBillNo(transaction.billNo || '')
  setTransactionPayment(transaction.payment || '')
  setTransactionBank(transaction.bank || '')
  setShowBalance(true)
  setStatus(null)
}

  const handleDeleteTransaction = async (transactionId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this transaction?',
    )

    if (!confirmed) return

    const updatedCustomer = {
      ...customer,
      transactions: transactions.filter(
        (transaction) => transaction.id !== transactionId,
      ),
    }

    if (editingId === transactionId) {
      resetTransactionForm()
    }

    await persistCustomer(
      updatedCustomer,
      'Transaction deleted.',
    )
  }

  const handleDeleteCustomer = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${customer.name} and all their transactions? This will also delete their JSON file from your PC.`,
    )

    if (!confirmed) return

    setSaving(true)
    setStatus(null)

    try {
      const result = await deleteCustomerFile(customer)

      if (!result.deleted) {
        setStatus({
          type: 'error',
          text: 'Deletion cancelled. Customer remains in your system.',
        })
        return
      }

      onDeleteCustomer(customer.id, customer.category)
    } catch (error) {
      console.error('Customer deletion failed', error)

      setStatus({
        type: 'error',
        text: `Customer was not deleted. PC file deletion failed: ${error.message}`,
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
          onClick={() => {
            setShowEditCustomer(false)
            setShowBalance(!showBalance)
          }}
        >
          <i className="fa-solid fa-wallet"></i>
          Transactions
        </button>

        <button
          type="button"
          className="customer-balance-btn"
          onClick={() => {
            setShowBalance(false)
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
  type="text"
  className="customer-input"
  placeholder="Payment (Cash, Cheque, Receipt, etc.)"
  value={editPayment}
  onChange={(event) => setEditPayment(event.target.value)}
/>

<input
  type="text"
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

      {showBalance && (
        <div className="customer-balance-panel">
          <h3>
            {editingId ? 'Edit Transaction' : 'Add Transaction'}
          </h3>

          <span className="balance-current">
            Current Outstanding Balance: Rs. {formatBalance(balance)}
          </span>

          <form
            className="transaction-form"
            onSubmit={handleTransactionSubmit}
          >
            <label className="transaction-label">
              Amount (Rs.)
            </label>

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

            <label className="transaction-label">
              Transaction Date
            </label>

            <input
              type="date"
              className="customer-input"
              value={transactionDate}
              onChange={(event) =>
                setTransactionDate(event.target.value)
              }
              required
            />

            <label className="transaction-label">
              Transaction Type
            </label>

            <select
              className="customer-input"
              value={transactionType}
              onChange={(event) =>
                setTransactionType(event.target.value)
              }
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
<label className="transaction-label">
  Payment
</label>

<input
  type="text"
  className="customer-input"
  placeholder="Enter payment method"
  value={transactionPayment}
  onChange={(event) =>
    setTransactionPayment(event.target.value)
  }
/>

<label className="transaction-label">
  Bank
</label>

<input
  type="text"
  className="customer-input"
  placeholder="Enter bank information"
  value={transactionBank}
  onChange={(event) =>
    setTransactionBank(event.target.value)
  }
/>
            <div className="balance-actions">
              <button
                type="submit"
                className="customer-submit-btn"
                disabled={saving || !amount || Number(amount) <= 0}
              >
                <i className="fa-solid fa-save"></i>
                {editingId ? 'Update Transaction' : 'Add Transaction'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="customer-remove-btn"
                  onClick={resetTransactionForm}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <div className="transaction-history">
            <h3>Transaction History</h3>

           
{[...transactions]
  .sort((a, b) => a.date.localeCompare(b.date))
  .map((transaction) => {
    const transactionBalance =
      (Number(customer.openingBalance) || 0) +
      transactions
        .filter((item) =>
          item.date < transaction.date ||
          (
            item.date === transaction.date &&
            transactions.indexOf(item) <= transactions.indexOf(transaction)
          )
        )
        .reduce((total, item) => {
          const amount = Number(item.amount) || 0

          return total + (
            item.type === 'Credit Given' ? amount : -amount
          )
        }, 0)

    return (
      <div
        className="transaction-card"
        key={transaction.id}
      >
        <div className="transaction-info">
          <strong>{transaction.type}</strong>

          <span>
            Date: {transaction.date}
          </span>

          {transaction.billNo && (
            <span>
              Bill No: {transaction.billNo}
            </span>
            
          )}
<span>
  Payment: {transaction.payment || 'Not added'}
</span>

<span>
  Bank: {transaction.bank || 'Not added'}
</span>
          <strong
            className={
              transaction.type === 'Credit Given'
                ? 'transaction-credit'
                : 'transaction-payment'
            }
          >
            {transaction.type === 'Credit Given' ? '+' : '-'}
            Rs. {formatBalance(transaction.amount)}
          </strong>

          <strong className="transaction-balance">
            Current Balance: Rs. {formatBalance(transactionBalance)}
          </strong>
        </div>

        <div className="transaction-actions">
          <button
            type="button"
            className="transaction-edit-btn"
            disabled={saving}
            onClick={() => handleEditTransaction(transaction)}
            aria-label="Edit transaction"
          >
            <i className="fa-solid fa-pen"></i>
          </button>

          <button
            type="button"
            className="transaction-delete-btn"
            disabled={saving}
            onClick={() => handleDeleteTransaction(transaction.id)}
            aria-label="Delete transaction"
          >
            <i className="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    )
  })}

          </div>
        </div>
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