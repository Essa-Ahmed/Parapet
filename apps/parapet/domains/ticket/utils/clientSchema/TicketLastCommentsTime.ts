import {
    Ticket,
    TicketCreateInput,
    TicketUpdateInput,
    QueryAllTicketsArgs,
} from '@app/parapet/schema'

import { generateReactHooks } from '@parapet/codegen/generate.hooks'

import { TicketLastCommentsTime as TicketLastCommentsTimeGql } from '@condo/domains/ticket/gql'

const {
    useObject,
    useObjects,
    useCount,
} = generateReactHooks<Ticket, TicketCreateInput, TicketUpdateInput, QueryAllTicketsArgs>(TicketLastCommentsTimeGql)

export {
    useObject,
    useObjects,
    useCount,
}