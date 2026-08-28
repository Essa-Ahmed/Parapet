import { generateReactHooks } from '@parapet/codegen/generate.hooks'

import { BillingIntegrationProblem as BillingIntegrationProblemGQL } from '@condo/domains/billing/gql'

import type {
    BillingIntegrationProblem,
    BillingIntegrationProblemCreateInput,
    BillingIntegrationProblemsUpdateInput,
    QueryAllBillingIntegrationProblemsArgs,
} from '@app/parapet/schema'

const {
    useObject,
    useObjects,
    useCreate,
    useUpdate,
    useSoftDelete,
} = generateReactHooks<BillingIntegrationProblem, BillingIntegrationProblemCreateInput, BillingIntegrationProblemsUpdateInput, QueryAllBillingIntegrationProblemsArgs>(BillingIntegrationProblemGQL)

export {
    useObject,
    useObjects,
    useCreate,
    useUpdate,
    useSoftDelete,
}
