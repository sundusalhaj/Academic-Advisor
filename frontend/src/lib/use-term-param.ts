import { useSearchParams } from 'react-router'
import type { Term } from '../api/types'
import { parseTerm } from './terms'

export function useTermParam(): [Term, (term: Term) => void] {
  const [params, setParams] = useSearchParams()

  function setTerm(term: Term) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (term === 'summer') next.set('term', term)
        else next.delete('term')
        return next
      },
      { replace: true },
    )
  }

  return [parseTerm(params.get('term')), setTerm]
}
