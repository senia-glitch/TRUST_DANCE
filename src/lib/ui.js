import { reactive } from 'vue'

export const uiState = reactive({ message: '', kind: 'success', visible: false })
let toastTimeout

export function notify(message, kind = 'success') {
  uiState.message = message
  uiState.kind = kind
  uiState.visible = true
  window.clearTimeout(toastTimeout)
  toastTimeout = window.setTimeout(() => {
    uiState.visible = false
  }, 3200)
}
