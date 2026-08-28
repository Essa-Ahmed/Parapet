import React from 'react'

import { Alert as UIAlert } from '@parapet/ui'
import type { AlertProps as UIAlertProps } from '@parapet/ui'

type AlertProps = UIAlertProps & {
    children: React.ReactNode
}

export const Alert = ({ showIcon = true, description, children, ...restProps }: AlertProps): React.ReactElement => {
    return <UIAlert {...restProps} showIcon={showIcon} description={description || children}/>
}