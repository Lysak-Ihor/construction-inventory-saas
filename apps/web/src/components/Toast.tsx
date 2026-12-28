import { useEffect } from 'react'
import { useApp } from '../context/useApp'
import { IconButton } from './Button'
import { classNames } from './classNames'
import { Icon } from './Icon'

const SHOWN_MS = 5_000

/** Says what the last action did. Errors stay until they are closed. */
export function Toast() {
  const { notice, dispatch } = useApp()
  const isError = notice?.tone === 'error'

  useEffect(() => {
    if (!notice || isError) return
    const timer = window.setTimeout(() => dispatch({ type: 'notice/dismiss' }), SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [notice, isError, dispatch])

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex justify-center px-gutter-md md:bottom-gutter-lg"
    >
      {notice && (
        <div
          key={notice.id}
          className={classNames(
            'pointer-events-auto flex max-w-md items-center gap-gutter-sm rounded-md border bg-surface py-gutter-xs pr-gutter-xs pl-gutter-md shadow-lg',
            isError ? 'border-danger' : 'border-outline-variant',
          )}
        >
          <Icon
            name={isError ? 'error' : 'check_circle'}
            className={classNames('shrink-0', isError ? 'text-danger' : 'text-success')}
          />
          <p className="min-w-0 font-body text-body-md text-on-surface">{notice.text}</p>
          <IconButton
            icon="close"
            label="Dismiss"
            onClick={() => dispatch({ type: 'notice/dismiss' })}
          />
        </div>
      )}
    </div>
  )
}
