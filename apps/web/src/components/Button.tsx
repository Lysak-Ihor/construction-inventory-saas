import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { buttonClasses, type ButtonStyle } from './buttonStyles'
import { classNames } from './classNames'
import { Icon, type IconName, type IconSize } from './Icon'

interface Content {
  icon?: IconName
  iconSize?: IconSize
  iconClassName?: string
  /** Puts the icon after the text. */
  iconAtEnd?: boolean
  children: ReactNode
}

type ButtonProps = ButtonStyle & Content & ButtonHTMLAttributes<HTMLButtonElement>

export function Button({
  variant,
  size,
  gap,
  fullWidth,
  icon,
  iconSize,
  iconClassName,
  iconAtEnd,
  className,
  children,
  type = 'button',
  ...button
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classNames(
        buttonClasses({ variant, size, gap, fullWidth }, button.disabled),
        className,
      )}
      {...button}
    >
      {content({ icon, iconSize: iconSize ?? defaultIconSize(size), iconClassName, iconAtEnd, children })}
    </button>
  )
}

type ButtonLinkProps = ButtonStyle & Content & Pick<LinkProps, 'to' | 'preventScrollReset'>

/** A link that looks like a button. */
export function ButtonLink({
  variant,
  size,
  gap,
  fullWidth,
  to,
  preventScrollReset,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      to={to}
      preventScrollReset={preventScrollReset}
      className={buttonClasses({ variant, size, gap, fullWidth })}
    >
      {content({ ...rest, iconSize: rest.iconSize ?? defaultIconSize(size) })}
    </Link>
  )
}

function defaultIconSize(size: ButtonStyle['size'] = 'lg'): IconSize {
  return size === 'lg' || size === 'xl' || size === 'toolbar' ? 18 : 16
}

function content({ icon, iconSize, iconClassName, iconAtEnd, children }: Content) {
  if (!icon) return children
  const drawn = <Icon name={icon} size={iconSize} className={iconClassName} />
  return (
    <>
      {!iconAtEnd && drawn}
      <span>{children}</span>
      {iconAtEnd && drawn}
    </>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  /** Read out loud, since there is no text. */
  label: string
  bordered?: boolean
  /** Phone headers use the larger one. */
  large?: boolean
}

export function IconButton({
  icon,
  label,
  bordered = false,
  large = false,
  className,
  ...button
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={classNames(iconButtonClasses(bordered, large), className)}
      {...button}
    >
      <Icon name={icon} size={large ? 20 : 18} />
    </button>
  )
}

interface IconLinkProps {
  icon: IconName
  label: string
  to: string
}

/** The bordered back arrow of phone headers. */
export function IconLink({ icon, label, to }: IconLinkProps) {
  return (
    <Link to={to} aria-label={label} className={iconButtonClasses(true, true)}>
      <Icon name={icon} size={20} />
    </Link>
  )
}

function iconButtonClasses(bordered: boolean, large: boolean): string {
  return classNames(
    'inline-flex shrink-0 items-center justify-center rounded hover:bg-surface-subtle',
    large ? 'h-9 w-9' : 'h-8 w-8',
    bordered
      ? 'border border-outline-variant bg-surface text-on-surface'
      : 'text-on-surface-muted',
  )
}
