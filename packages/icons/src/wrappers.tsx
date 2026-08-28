import React, { CSSProperties, MouseEventHandler, SVGProps, isValidElement, cloneElement, ReactElement } from 'react'

const SMALL_ICON_SIZE = 16
const MEDIUM_ICON_SIZE = 20
const LARGE_ICON_SIZE = 24

type IconSize = 'large' | 'medium' | 'small' | 'auto'

export type IconProps = {
    size?: IconSize
    color?: CSSProperties['color']
    svgProps?: Pick<SVGProps<SVGSVGElement>, 'onClick'>
    className?: string
    id?: string
    onClick?: MouseEventHandler<HTMLSpanElement>
}

type IconWrapperProps = Omit<IconProps, 'svgProps'> & {
    icon: React.ReactNode
}

const getIconSize = (size: IconSize) => {
    switch (size) {
        case 'auto':
            return '1em'
        case 'medium':
            return MEDIUM_ICON_SIZE
        case 'small':
            return SMALL_ICON_SIZE
        default:
            return LARGE_ICON_SIZE
    }
}

export const IconWrapper: React.FC<IconWrapperProps> = ({
    icon,
    size = 'large',
    color = 'currentcolor',
    className,
    id,
    onClick,
}) => {
    const iconSize = getIconSize(size)
    const spanStyles: CSSProperties = {
        color,
        width: iconSize,
        height: iconSize,
        display: 'inline-flex',
        fontSize: 'inherit',
    }

    // Every generated icon component (components/*.tsx) hardcodes width="inherit" height="inherit"
    // on its <svg> -- a valid CSS value, but not a valid SVG presentation-attribute length, so
    // browsers log "attribute width: Expected length, 'inherit'" for every icon rendered.
    // Override with the real computed size here, once, rather than hand-editing every
    // auto-generated icon file (which would just be overwritten on the next codegen run).
    const sizedIcon = isValidElement(icon)
        ? cloneElement(icon as ReactElement<{ width?: string | number, height?: string | number }>, {
            width: iconSize,
            height: iconSize,
        })
        : icon

    return (
        <span
            role='img'
            aria-hidden={true}
            style={spanStyles}
            className={className}
            id={id}
            onClick={onClick}
        >
            {sizedIcon}
        </span>
    )
}
