import { useAddress } from './useAddress.js'

// The first part of the address is the page, for example `#learn`.
export function useCurrentPage(pages, firstPageId) {
  const [pageId] = useAddress()

  return (
    pages.find(({ id }) => id === pageId) ??
    pages.find(({ id }) => id === firstPageId)
  )
}
