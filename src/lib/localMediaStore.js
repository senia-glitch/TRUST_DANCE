const DB_NAME = 'trustdans-local-media'
const DB_VERSION = 1
const STORE_NAME = 'assets'

let databasePromise

function openDatabase() {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(new Error('IndexedDB is not available in this browser.'))
  }
  if (databasePromise) return databasePromise

  databasePromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Could not open local media storage.'))
    request.onblocked = () => reject(new Error('Local media storage is blocked by another tab.'))
  })

  return databasePromise
}

export async function saveLocalMedia(id, file) {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put({
      id,
      name: file.name,
      type: file.type,
      size: file.size,
      blob: file,
      savedAt: Date.now(),
    })
    transaction.oncomplete = () => resolve(id)
    transaction.onerror = () => reject(transaction.error || new Error('Could not save the local file.'))
    transaction.onabort = () => reject(transaction.error || new Error('Saving the local file was cancelled.'))
  })
}

export async function getLocalMediaBlob(id) {
  if (!id) return null
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id)
    request.onsuccess = () => resolve(request.result?.blob || null)
    request.onerror = () => reject(request.error || new Error('Could not read the local file.'))
  })
}

export async function createLocalMediaUrl(id) {
  const blob = await getLocalMediaBlob(id)
  return blob ? URL.createObjectURL(blob) : ''
}
