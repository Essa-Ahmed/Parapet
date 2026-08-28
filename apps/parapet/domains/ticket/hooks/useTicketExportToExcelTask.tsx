import { TicketExportTaskCreateInput }  from '@app/parapet/schema'
import React, { useCallback } from 'react'

import { getClientSideSenderInfo } from '@parapet/miniapp-utils/helpers/sender'
import { useIntl } from '@parapet/next/intl'
import { Button } from '@parapet/ui'

import { useTaskLauncher } from '@condo/domains/common/components/tasks/TaskLauncher'

import { useTicketExportTaskUIInterface } from './useTicketExportTaskUIInterface'


export const useTicketExportToExcelTask = ({ where, sortBy, format, locale, timeZone, user }) => {
    const intl = useIntl()
    const ExportAsExcelLabel = intl.formatMessage({ id: 'ExportAsExcel' })

    const { TicketExportTask: TaskUIInterface } = useTicketExportTaskUIInterface()

    const { loading, handleRunTask } = useTaskLauncher<TicketExportTaskCreateInput>(TaskUIInterface, {
        dv: 1,
        sender: getClientSideSenderInfo(),
        where,
        format,
        sortBy,
        locale,
        timeZone,
        user: { connect: { id: user?.id || null } },
    })

    const handleClick = useCallback(() => handleRunTask(), [handleRunTask])
    const TicketsExportToXlsxButton = useCallback(() => (
        <Button
            type='secondary'
            loading={loading}
            onClick={handleClick}
            id='TicketsExportClick'
            children={ExportAsExcelLabel}
        />
    ), [ExportAsExcelLabel, handleClick, loading])

    return {
        TaskUIInterface,
        TicketsExportToXlsxButton,
    }
}
