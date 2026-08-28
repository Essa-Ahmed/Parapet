import React from 'react'

import { Download } from '@parapet/icons'
import { Typography, Space } from '@parapet/ui'

export const UploadText: React.FC<{ children: string }>  = ({ children }) => {
    return (
        <Typography.Link size='medium'>
            <Space size={8} direction='horizontal'>
                <Download size='medium'/>
                {children}
            </Space>
        </Typography.Link>
    )
}