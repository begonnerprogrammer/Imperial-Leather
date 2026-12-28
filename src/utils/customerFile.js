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
  try {
    const db = await openDirectoryDb()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(handle, category)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch (error) {
    console.warn('Could not remember the selected folder', error)
  }
}

async function getRememberedDirectoryHandle(category) {
  try {
    const db = await openDirectoryDb()
    const handle = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const request = tx.objectStore(STORE_NAME).get(category)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
    db.close()
    return handle
  } catch (error) {
    console.warn('Could not read the saved folder handle', error)
    return null
  }
}

function buildCustomerFile(customer) {
  return JSON.stringify(
    {
      name: customer.name,
      category: categoryNames[customer.category] || customer.category,
      addedOn: customer.createdAt,
      balance: Number(customer.balance) || 0,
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
  URL.revokeObjectURL(url)
}

async function writeCustomerFile(customer, directoryHandle) {
  const fileName = buildFileName(customer)
  const fileHandle = await directoryHandle.getFileHandle(fileName, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(buildCustomerFile(customer))
  await writable.close()
  return `${directoryHandle.name}/${fileName}`
}

export async function saveCustomerFile(customer, directoryHandle) {
  if (directoryHandle) {
    return writeCustomerFile(customer, directoryHandle)
  }

  const fileName = buildFileName(customer)
  downloadFile(fileName, buildCustomerFile(customer))
  return fileName
}

export async function updateCustomerFile(customer) {
  let directoryHandle = await getRememberedDirectoryHandle(customer.category)

  if (!directoryHandle && typeof window.showDirectoryPicker === 'function') {
    try {
      directoryHandle = await window.showDirectoryPicker({
        id: `imperial-${customer.category}-customers`,
        mode: 'readwrite',
      })
      await rememberDirectoryHandle(customer.category, directoryHandle)
    } catch (error) {
      if (error?.name === 'AbortError') {
        return { updated: false, reason: 'cancelled' }
      }
      throw error
    }
  }

  if (!directoryHandle) {
    const fileName = buildFileName(customer)
    downloadFile(fileName, buildCustomerFile(customer))
    return { updated: true, path: fileName, downloaded: true }
  }

  let permission = 'granted'
  try {
    if (typeof directoryHandle.queryPermission === 'function') {
      permission = await directoryHandle.queryPermission({ mode: 'readwrite' })
      if (
        permission !== 'granted' &&
        typeof directoryHandle.requestPermission === 'function'
      ) {
        permission = await directoryHandle.requestPermission({ mode: 'readwrite' })
      }
    }
  } catch (error) {
    console.warn('Could not verify folder permission', error)
    permission = 'denied'
  }

  if (permission !== 'granted') {
    return { updated: false, reason: 'permission' }
  }

  const path = await writeCustomerFile(customer, directoryHandle)
  return { updated: true, path }
}
