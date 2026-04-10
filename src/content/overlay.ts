import styles from './styles.css?inline'

let shadowRoot: ShadowRoot | null = null
let overlayContainer: HTMLDivElement | null = null

export function getOverlayRoot(): ShadowRoot {
  if (shadowRoot) return shadowRoot

  overlayContainer = document.createElement('div')
  overlayContainer.id = 'momos-onboarder-root'
  document.body.appendChild(overlayContainer)

  shadowRoot = overlayContainer.attachShadow({ mode: 'open' })

  const styleSheet = document.createElement('style')
  styleSheet.textContent = styles
  shadowRoot.appendChild(styleSheet)

  return shadowRoot
}

export function createElement(tag: string, className: string): HTMLElement {
  const el = document.createElement(tag)
  el.className = className
  getOverlayRoot().appendChild(el)
  return el
}

export function removeElement(el: HTMLElement | null): void {
  if (el && el.parentNode) {
    el.parentNode.removeChild(el)
  }
}
