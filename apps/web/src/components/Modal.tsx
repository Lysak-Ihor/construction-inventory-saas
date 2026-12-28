import { type ReactNode, useId, useLayoutEffect, useRef } from 'react'
import { Button, IconButton } from './Button'
import { classNames } from './classNames'
import { Form } from './Form'

interface ModalProps {
  title: string
  onClose: () => void
  /** For forms with several columns. */
  wide?: boolean
  /** Asks for a decision before anything else can happen. */
  alert?: boolean
  children: ReactNode
}

/** An open dialog. Render it only while it should be shown. */
export function Modal({ title, onClose, wide = false, alert = false, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  // A layout effect closes the dialog before it is removed, which gives the focus back.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    bodyRef.current
      ?.querySelector<HTMLElement>(':is(input, select, textarea, button):not(:disabled)')
      ?.focus()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      role={alert ? 'alertdialog' : undefined}
      aria-labelledby={titleId}
      onClose={() => {
        // Escape closes the dialog without asking React, so pass that on.
        if (!dialogRef.current?.open) onClose()
      }}
      className={classNames(
        'w-full scroll-pb-24 rounded-lg border border-outline-variant bg-surface text-on-surface',
        wide ? 'max-w-3xl' : 'max-w-sm md:max-w-md',
      )}
    >
      {/* The padding is not on the dialog itself, so the footer can stick to its very edge. */}
      <div className="p-gutter-md md:p-gutter-lg">
        <header className="mb-gutter-md flex items-center justify-between gap-gutter-sm">
          <h2 id={titleId} className="font-headline text-headline-sm text-on-surface">
            {title}
          </h2>
          <IconButton icon="close" label="Close dialog" onClick={onClose} />
        </header>
        <div ref={bodyRef}>{children}</div>
      </div>
    </dialog>
  )
}

/**
 * The buttons at the bottom of a dialog, always in view when the dialog is long. On phones they
 * share the full width.
 */
export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="sticky bottom-0 -mb-gutter-md bg-surface pb-gutter-md md:-mb-gutter-lg md:pb-gutter-lg">
      <div className="flex items-center justify-end gap-gutter-sm border-t border-outline-variant pt-gutter-sm max-md:*:flex-1">
        {children}
      </div>
    </footer>
  )
}

interface FormModalProps {
  title: string
  submitLabel: string
  onSubmit: () => void
  onClose: () => void
  wide?: boolean
  children: ReactNode
}

/** A dialog with a form, a Cancel button and a submit button. */
export function FormModal({
  title,
  submitLabel,
  onSubmit,
  onClose,
  wide,
  children,
}: FormModalProps) {
  return (
    <Modal title={title} onClose={onClose} wide={wide}>
      <Form onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
        {children}
        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{submitLabel}</Button>
        </ModalFooter>
      </Form>
    </Modal>
  )
}
