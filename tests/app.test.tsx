import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { App } from '../src/App'

it('renders the app title', () => {
  expect(renderToStaticMarkup(<App />)).toContain('lance a lance')
})
