import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchFilters from './SearchFilters'

describe('SearchFilters', () => {
  it('searches with the filled-in filters', async () => {
    const onSearch = vi.fn()
    render(<SearchFilters onSearch={onSearch} />)

    await userEvent.type(screen.getByLabelText('Search events'), 'live')
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'concert')
    await userEvent.type(screen.getByLabelText('Max price'), '2000')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({
      name: 'live', category: 'concert', max_price: '2000',
    }))
  })

  it('clears all filters', async () => {
    const onSearch = vi.fn()
    render(<SearchFilters onSearch={onSearch} />)

    await userEvent.type(screen.getByLabelText('Search events'), 'live')
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(screen.getByLabelText('Search events')).toHaveValue('')
    expect(onSearch).toHaveBeenLastCalledWith({})
  })
})
