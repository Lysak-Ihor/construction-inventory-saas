import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'

interface FormProps {
  /** Saves, or shows the errors. */
  onSubmit: () => void
  className?: string
  children: ReactNode
}

/** Every form of the app. After a failed attempt it takes the user to the first wrong field. */
export function Form({ onSubmit, className, children }: FormProps) {
  return (
    <form
      noValidate
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        // The errors have to be on the page before there is a wrong field to find.
        flushSync(onSubmit)
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      }}
    >
      {children}
    </form>
  )
}
