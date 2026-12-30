
const DB_NAME = 'imperial-leather'
const STORE_NAME = 'customerDirectories'

const categoryNames = {
  loyal: 'Loyal Customer',
  routine: 'Routine Customer',
  cash: 'Cash Customer',
}

function openDirectoryDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function rememberDirectoryHandle(category, handle) {
  const db = await openDirectoryDb()

  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(handle, category)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function getRememberedDirectoryHandle(category) {
  const db = await openDirectoryDb()

  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const request = tx.objectStore(STORE_NAME).get(category)

      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}


function buildCustomerFile(customer) {
  const transactions = customer.transactions || []

  let runningBalance = Number(customer.openingBalance) || 0

  const savedTransactions = transactions.map((transaction) => {
  const amount = Number(transaction.amount) || 0

  runningBalance +=
    transaction.type === 'Credit Given' ? amount : -amount

  return {
    id: transaction.id,
    amount,
    date: transaction.date,
    type: transaction.type,
    billNo: transaction.billNo || '',
    payment: transaction.payment || '',
    bank: transaction.bank || '',
    outstandingBalance: runningBalance,
  }
})

  return JSON.stringify(
    {
      id: customer.id,
      name: customer.name,
      city: customer.city || '',
      payment: customer.payment || '',
      bank: customer.bank || '',
      category: categoryNames[customer.category] || customer.category,
      addedOn: customer.createdAt,
      openingBalance: Number(customer.openingBalance) || 0,
      balance: runningBalance,
      outstandingBalance: runningBalance,
      transactions: savedTransactions,
      updatedAt: new Date().toISOString(),
    },
    null,
    2,
  )
}


function buildFileName(customer) {
  const safeName = customer.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `${safeName || 'customer'}.json`
}

function downloadFile(fileName, content) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = fileName

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function getWritableDirectory(category) {
  let handle = await getRememberedDirectoryHandle(category)

  if (!handle && typeof window.showDirectoryPicker === 'function') {
    handle = await window.showDirectoryPicker({
      id: `imperial-${category}-customers`,
      mode: 'readwrite',
    })

    await rememberDirectoryHandle(category, handle)
  }

  if (!handle) return null

  let permission = 'granted'

  if (typeof handle.queryPermission === 'function') {
    permission = await handle.queryPermission({
      mode: 'readwrite',
    })
  }

  if (permission !== 'granted') {
    if (typeof handle.requestPermission === 'function') {
      permission = await handle.requestPermission({
        mode: 'readwrite',
      })
    }
  }

  if (permission !== 'granted') {
    // Ask the user to select the folder again.
    const newHandle = await window.showDirectoryPicker({
      id: `imperial-${category}-customers`,
      mode: 'readwrite',
    })

    await rememberDirectoryHandle(category, newHandle)

    const newPermission = await newHandle.requestPermission({
      mode: 'readwrite',
    })

    if (newPermission !== 'granted') {
      throw new Error('Read/write permission was not granted.')
    }

    return newHandle
  }

  return handle
}

async function writeCustomerFile(customer, directoryHandle) {
  const fileName = buildFileName(customer)
  const fileHandle = await directoryHandle.getFileHandle(fileName, {
    create: true,
  })

  const writable = await fileHandle.createWritable()

  try {
    await writable.write(buildCustomerFile(customer))
  } finally {
    await writable.close()
  }

  return `${directoryHandle.name}/${fileName}`
}

export async function saveCustomerFile(customer, directoryHandle) {
  if (directoryHandle) {
    return writeCustomerFile(customer, directoryHandle)
  }

  const rememberedHandle = await getRememberedDirectoryHandle(
    customer.category,
  )

  const handle = rememberedHandle || null

  if (handle) {
    return writeCustomerFile(customer, handle)
  }

  const fileName = buildFileName(customer)
  downloadFile(fileName, buildCustomerFile(customer))

  return fileName
}

export async function updateCustomerFile(customer) {
  let handle

  try {
    handle = await getWritableDirectory(customer.category)
  } catch (error) {
    if (error?.name === 'AbortError') {
      return { updated: false, reason: 'cancelled' }
    }
    throw error
  }

  if (!handle) {
    const fileName = buildFileName(customer)
    downloadFile(fileName, buildCustomerFile(customer))

    return {
      updated: true,
      downloaded: true,
      path: fileName,
    }
  }

  const path = await writeCustomerFile(customer, handle)

  return {
    updated: true,
    downloaded: false,
    path,
  }
}


export async function deleteCustomerFile(customer) {
  let handle

  try {
    handle = await getWritableDirectory(customer.category)
  } catch (error) {
    if (error?.name === 'AbortError') {
      return { deleted: false, reason: 'cancelled' }
    }
    throw error
  }

  if (!handle) {
    throw new Error(
      'The customer folder is unavailable. Cannot safely delete the PC file.',
    )
  }

  const expectedFileName = buildFileName(customer).toLowerCase()
  const filesToDelete = []

  // Find all JSON files belonging to this customer.
  for await (const [fileName, fileHandle] of handle.entries()) {
    if (
      fileHandle.kind !== 'file' ||
      !fileName.toLowerCase().endsWith('.json')
    ) {
      continue
    }

    let belongsToCustomer = false

    if (fileName.toLowerCase() === expectedFileName) {
      belongsToCustomer = true
    } else {
      try {
        const file = await fileHandle.getFile()
        const content = await file.text()
        const data = JSON.parse(content)

        if (String(data.id) === String(customer.id)) {
          belongsToCustomer = true
        }
      } catch (error) {
        console.warn(`Could not inspect file: ${fileName}`, error)
      }
    }

    if (belongsToCustomer) {
      filesToDelete.push(fileName)
    }
  }

  // Delete all matching customer files.
  for (const fileName of filesToDelete) {
    await handle.removeEntry(fileName)
  }

  return {
    deleted: true,
    alreadyMissing: filesToDelete.length === 0,
    path: `${handle.name}/${expectedFileName}`,
    removedFiles: filesToDelete,
  }
}




/**
 * Checks the saved customer folders against the customers
 * currently stored in the application.
 *
 * Customers are removed from app data only when their
 * category folder was successfully checked and their
 * corresponding JSON file is missing.
 */

export async function syncCustomersWithFiles(customers) {
  const categories = ['loyal', 'routine', 'cash']
  const checkedCategories = new Set()
  const existingCustomers = new Set()
  const existingFileNames = new Set()

  for (const category of categories) {
    try {
      const handle = await getRememberedDirectoryHandle(category)

      if (!handle) continue

      // Never request permission automatically.
      if (typeof handle.queryPermission === 'function') {
        const permission = await handle.queryPermission({
          mode: 'read',
        })

        if (permission !== 'granted') continue
      }

      checkedCategories.add(category)

      for await (const [fileName, fileHandle] of handle.entries()) {
        if (
          fileHandle.kind !== 'file' ||
          !fileName.toLowerCase().endsWith('.json')
        ) {
          continue
        }

        existingFileNames.add(
          `${category}/${fileName.toLowerCase()}`
        )

        try {
          const file = await fileHandle.getFile()
          const content = await file.text()
          const data = JSON.parse(content)

          if (data.id) {
            existingCustomers.add(
              `${category}/${String(data.id)}`
            )
          }
        } catch (error) {
          // Preserve malformed files rather than deleting customer data.
          console.warn(
            `Could not read customer file: ${fileName}`,
            error,
          )
        }
      }
    } catch (error) {
      console.warn(
        `Could not synchronize ${category} customers`,
        error,
      )

      checkedCategories.delete(category)
    }
  }

  const syncedCustomers = customers.filter((customer) => {
    // Never delete customers from an unchecked category.
    if (!checkedCategories.has(customer.category)) {
      return true
    }

    const customerKey =
      `${customer.category}/${String(customer.id)}`

    const fileName = buildFileName(customer).toLowerCase()
    const fileKey = `${customer.category}/${fileName}`

    return (
      existingCustomers.has(customerKey) ||
      existingFileNames.has(fileKey)
    )
  })

  return {
    customers: syncedCustomers,
    checkedCategories: [...checkedCategories],
    removedCount: customers.length - syncedCustomers.length,
  }
}


