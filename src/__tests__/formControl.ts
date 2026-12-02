import type { VueWrapper } from '@vue/test-utils'

// Match the label caption without including the options in a select or the unit hint.
export const formControl = (wrapper: Pick<VueWrapper, 'findAll'>, caption: string) => {
  const label = wrapper.findAll('label').find(({ element }) => {
    const text = element.querySelector('span')?.firstChild?.textContent
    return text?.trim() === caption || [...element.childNodes].some(node =>
      node.nodeType === Node.TEXT_NODE && node.textContent?.trim() === caption,
    )
  })
  if (!label) throw new Error(`Missing form label: ${caption}`)
  return label.get('input, select')
}
